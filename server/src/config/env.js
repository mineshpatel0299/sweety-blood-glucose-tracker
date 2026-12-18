export function readConfig(env = process.env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env.');
  const timezone = env.APP_TIMEZONE || 'Asia/Kolkata';
  new Intl.DateTimeFormat('en', { timeZone: timezone });
  const origin = env.APP_ORIGIN || 'http://localhost:5173';
  const parsed = new URL(origin);
  if (parsed.origin !== origin)
    throw new Error('APP_ORIGIN must be an origin without a trailing slash.');
  return {
    databaseUrl: env.DATABASE_URL,
    port: Number(env.PORT || 4000),
    production: env.NODE_ENV === 'production',
    origin,
    timezone,
    trustProxy: env.TRUST_PROXY === 'true',
  };
}
