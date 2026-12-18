import pg from 'pg';
// Keep SQL DATE values as calendar dates, without implicit timezone conversion.
pg.types.setTypeParser(1082, (value) => value);
export function createPool(connectionString) {
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000 });
  pool.on('error', (error) => console.error('Unexpected idle database error:', error.message));
  return pool;
}
