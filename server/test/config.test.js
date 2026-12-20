import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { readConfig } from '../src/config/env.js';
import { createApp } from '../src/app.js';

const databaseUrl = 'postgresql://test:test@localhost/sweety_test';
const deploymentEnv = {
  DATABASE_URL: databaseUrl,
  VERCEL: '1',
  VERCEL_PROJECT_PRODUCTION_URL: 'sweety.vercel.app',
  VERCEL_URL: 'sweety-build-123.vercel.app',
  VERCEL_BRANCH_URL: 'sweety-git-main.vercel.app',
};

describe('deployment configuration', () => {
  it('keeps local development restricted to its configured origin', () => {
    const config = readConfig({ DATABASE_URL: databaseUrl });
    expect(config.origin).toBe('http://localhost:5173');
    expect(config.allowedOrigins).toEqual(['http://localhost:5173']);
    expect(config.production).toBe(false);
    expect(config.trustProxy).toBe(false);
  });

  it('uses the production domain and secure cookies on Vercel', () => {
    const config = readConfig(deploymentEnv);
    expect(config.origin).toBe('https://sweety.vercel.app');
    expect(config.production).toBe(true);
    expect(config.trustProxy).toBe(true);
    expect(config.allowedOrigins).toContain('https://sweety-build-123.vercel.app');
    expect(config.allowedOrigins).toContain('https://sweety-git-main.vercel.app');
    expect(config.allowedOrigins).not.toContain('http://localhost:5173');
  });

  it('preserves an explicitly configured custom domain', () => {
    const config = readConfig({ ...deploymentEnv, APP_ORIGIN: 'https://journal.example.com' });
    expect(config.origin).toBe('https://journal.example.com');
    expect(config.allowedOrigins).toContain('https://journal.example.com');
  });

  it('does not trust hosting domain variables outside Vercel', () => {
    const config = readConfig({ ...deploymentEnv, VERCEL: undefined });
    expect(config.allowedOrigins).toEqual(['http://localhost:5173']);
  });

  it('rejects an origin with a path or trailing slash', () => {
    expect(() =>
      readConfig({ DATABASE_URL: databaseUrl, APP_ORIGIN: 'https://example.com/' }),
    ).toThrow('APP_ORIGIN');
  });
});

describe('serverless API origin protection', () => {
  function setup() {
    const db = { query: vi.fn() };
    const app = createApp({ db, config: readConfig(deploymentEnv), serveClient: false });
    return { app, db };
  }

  it.each([
    'https://sweety.vercel.app',
    'https://sweety-build-123.vercel.app',
    'https://sweety-git-main.vercel.app',
  ])('accepts its configured hosting origin %s', async (origin) => {
    const { app, db } = setup();
    await request(app).post('/api/auth/logout').set('Origin', origin).expect(204);
    expect(db.query).not.toHaveBeenCalled();
  });

  it.each([
    'https://unrelated.vercel.app',
    'https://sweety.vercel.app.evil.example',
    'http://localhost:5173',
  ])('rejects an untrusted origin %s', async (origin) => {
    const { app, db } = setup();
    await request(app).post('/api/auth/logout').set('Origin', origin).expect(403);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('does not try to serve the frontend from the API function', async () => {
    const { app } = setup();
    await request(app).get('/').expect(404);
    const { body } = await request(app).get('/api/health').expect(200);
    expect(body.status).toBe('ok');
  });
});
