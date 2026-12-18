import { readConfig } from './config/env.js';
import { createPool } from './db/pool.js';
import { createApp } from './app.js';
const config = readConfig();
const db = createPool(config.databaseUrl);
await db.query('SELECT 1');
const server = createApp({ db, config }).listen(config.port, () =>
  console.log(`Sweety API listening on http://localhost:${config.port}`),
);
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    server.close(async () => {
      await db.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
}
