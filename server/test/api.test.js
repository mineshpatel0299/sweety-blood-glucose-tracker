import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { readFile } from 'node:fs/promises';
import { createPool } from '../src/db/pool.js';
import { createApp } from '../src/app.js';

// These tests use real PostgreSQL. The explicit opt-in prevents accidental
// destructive resets of a developer's application database.
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)('PostgreSQL API integration', () => {
  let db, app, alice, bob;
  const password = 'correct horse battery';
  beforeAll(async () => {
    if (url === process.env.DATABASE_URL || !new URL(url).pathname.endsWith('_test'))
      throw new Error('TEST_DATABASE_URL must use a separate database whose name ends in _test.');
    db = createPool(url);
    await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
    await db.query(await readFile(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
    app = createApp({
      db,
      config: { timezone: 'Asia/Kolkata', origin: 'http://localhost:5173', production: false },
    });
    alice = request.agent(app);
    bob = request.agent(app);
    await alice
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'Alice@example.com', password })
      .expect(201);
    await bob
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@example.com', password })
      .expect(201);
  }, 15000);
  afterAll(async () => {
    await db?.end();
  });
  it('requires authentication', async () => {
    await request(app).get('/api/readings').expect(401);
  });
  it('stores bcrypt hashes and normalizes email', async () => {
    const { rows } = await db.query("SELECT * FROM users WHERE email = 'alice@example.com'");
    expect(rows[0].password_hash).toMatch(/^\$2[ab]\$12\$/);
    expect(rows[0].password_hash).not.toBe(password);
  });
  it('rejects duplicates and invalid credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'ALICE@example.com', password })
      .expect(409);
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong' })
      .expect(401);
  });
  it('supports login with an HTTP-only cookie', async () => {
    const result = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password })
      .expect(200);
    expect(result.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(result.headers['set-cookie'][0]).toContain('SameSite=Strict');
    expect(result.body.user.password_hash).toBeUndefined();
  });
  it('shows server validation errors', async () => {
    for (const input of [
      { date: '2026-10-15', slot: 'fasting', value: '' },
      { date: '2026-10-15', slot: 'fasting', value: 601 },
      { date: '2099-01-01', slot: 'fasting', value: 100 },
      { date: '2026-02-30', slot: 'fasting', value: 100 },
    ])
      await alice.post('/api/readings').send(input).expect(422);
  });
  it('handles concurrent duplicate submissions with the database constraint', async () => {
    const payload = { date: '2026-10-15', slot: 'fasting', value: 100 };
    const results = await Promise.all([
      alice.post('/api/readings').send(payload),
      alice.post('/api/readings').send(payload),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
  });
  it('isolates users on reads, updates, deletes, and reports', async () => {
    const own = await alice.get('/api/readings').expect(200);
    const id = own.body.readings[0].id;
    const result = await bob.get('/api/readings').expect(200);
    expect(result.body.readings).toEqual([]);
    await bob
      .put(`/api/readings/${id}`)
      .send({ date: '2026-10-15', slot: 'fasting', value: 120 })
      .expect(404);
    await bob.delete(`/api/readings/${id}`).expect(404);
    const reports = await bob.get('/api/reports?date=2026-10-15').expect(200);
    expect(reports.body.daily.count).toBe(0);
  });
  it('allows four slots and rejects a fifth reading', async () => {
    for (const slot of ['after_breakfast', 'after_lunch', 'after_dinner'])
      await alice.post('/api/readings').send({ date: '2026-10-15', slot, value: 130 }).expect(201);
    await alice
      .post('/api/readings')
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 140 })
      .expect(409);
    const report = await alice.get('/api/reports?date=2026-10-15');
    expect(report.body.daily.count).toBe(4);
    expect(report.body.daily.average).toBe(122.5);
  });
  it('computes exact report ranges and excludes later dates', async () => {
    await alice
      .post('/api/readings')
      .send({ date: '2026-09-30', slot: 'fasting', value: 90 })
      .expect(201);
    await alice
      .post('/api/readings')
      .send({ date: '2026-10-01', slot: 'fasting', value: 110 })
      .expect(201);
    await alice
      .post('/api/readings')
      .send({ date: '2026-10-16', slot: 'fasting', value: 600 })
      .expect(201);
    const { body } = await alice.get('/api/reports?date=2026-10-15').expect(200);
    expect(body.monthly).toMatchObject({
      highest: 90,
      lowest: 90,
      average: 90,
      count: 1,
      from: '2026-09-01',
      to: '2026-09-30',
    });
    expect(body.mtd).toMatchObject({ highest: 130, lowest: 100, average: 120, count: 5 });
    expect(body.daily.readings.map((reading) => reading.slot)).toEqual([
      'fasting',
      'after_breakfast',
      'after_lunch',
      'after_dinner',
    ]);
  });
  it('paginates and rejects invalid pagination', async () => {
    const { body } = await alice.get('/api/readings?page=2&limit=2').expect(200);
    expect(body.readings).toHaveLength(2);
    expect(body.pagination.total).toBe(7);
    await alice.get('/api/readings?page=-1').expect(422);
    await alice.get('/api/readings?limit=101').expect(422);
  });
  it('edits and deletes readings', async () => {
    const { body } = await alice.get('/api/readings?date=2026-10-16');
    const id = body.readings[0].id;
    const edited = await alice
      .put(`/api/readings/${id}`)
      .send({ date: '2026-10-16', slot: 'after_lunch', value: 123 })
      .expect(200);
    expect(edited.body.reading.value).toBe(123);
    await alice.delete(`/api/readings/${id}`).expect(204);
    await alice.delete(`/api/readings/${id}`).expect(404);
  });
  it('rejects cross-origin mutations', async () => {
    await alice.post('/api/readings').set('Origin', 'https://evil.example').send({}).expect(403);
  });
  it('revokes sessions on logout', async () => {
    await bob.post('/api/auth/logout').expect(204);
    await bob.get('/api/auth/me').expect(401);
  });
});
