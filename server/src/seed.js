import bcrypt from 'bcrypt';
import { createPool } from './db/pool.js';
import { readConfig } from './config/env.js';
import { todayInTimezone, reportRanges, SLOTS } from '../../shared/domain.js';
const config = readConfig();
const db = createPool(config.databaseUrl);
const client = await db.connect();
try {
  await client.query('BEGIN');
  const { rows } = await client.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id',
    ['Alex Morgan', 'demo@sweety.app', await bcrypt.hash('SweetyDemo123!', 12)],
  );
  const userId =
    rows[0]?.id ||
    (await client.query('SELECT id FROM users WHERE email = $1', ['demo@sweety.app'])).rows[0].id;
  const today = todayInTimezone(config.timezone);
  const start = reportRanges(today).monthly.from;
  let index = 0;
  const values = [];
  const placeholders = [];
  for (
    let day = new Date(`${start}T00:00:00Z`);
    day.toISOString().slice(0, 10) <= today;
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    const date = day.toISOString().slice(0, 10);
    // Leave two slots open today to make the demo easy to explore.
    const slots = date === today ? SLOTS.slice(0, 2) : SLOTS;
    for (const [slotIndex, slot] of slots.entries()) {
      const value = Math.round(
        103 + slotIndex * 17 + Math.sin(index * 1.4) * 13 + Math.cos(index / 4) * 6,
      );
      const offset = values.length;
      values.push(userId, date, slot.value, value);
      placeholders.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`);
      index++;
    }
  }
  // One parameterized insert avoids a network round trip for every demo reading.
  await client.query(
    `INSERT INTO readings (user_id, date, slot, value) VALUES ${placeholders.join(', ')}
     ON CONFLICT (user_id, date, slot) DO NOTHING`,
    values,
  );
  await client.query('COMMIT');
  console.log('Demo ready: demo@sweety.app / SweetyDemo123!');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await db.end();
}
