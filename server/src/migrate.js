import { readFile } from 'node:fs/promises';
import { createPool } from './db/pool.js';
import { readConfig } from './config/env.js';
const pool = createPool(readConfig().databaseUrl);
try {
  await pool.query(await readFile(new URL('./db/schema.sql', import.meta.url), 'utf8'));
  console.log('Database schema is ready.');
} finally {
  await pool.end();
}
