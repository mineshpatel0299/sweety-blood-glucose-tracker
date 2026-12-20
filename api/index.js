import { attachDatabasePool } from '@vercel/functions';
import { createApp } from '../server/src/app.js';
import { readConfig } from '../server/src/config/env.js';
import { createPool } from '../server/src/db/pool.js';

const config = readConfig();
// Reuse connections across concurrent requests on a warm function instance.
const db = createPool(config.databaseUrl, {
  max: 5,
  idleTimeoutMillis: 5000,
  connectionTimeoutMillis: 15000,
});
attachDatabasePool(db);

// Vercel serves dist/ directly; this function handles only API requests.
export default createApp({ db, config, serveClient: false });
