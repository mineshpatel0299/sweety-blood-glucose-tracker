export function readConfig(env = process.env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env.');
  const timezone = env.APP_TIMEZONE || 'Asia/Kolkata';
  new Intl.DateTimeFormat('en', { timeZone: timezone });
  const vercel = env.VERCEL === '1';
  const deploymentHost = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  const origin =
    env.APP_ORIGIN ||
    (vercel && deploymentHost ? `https://${deploymentHost}` : 'http://localhost:5173');
  const parsed = new URL(origin);
  if (parsed.origin !== origin)
    throw new Error('APP_ORIGIN must be an origin without a trailing slash.');
  // Trust only explicit configuration and domains supplied by the hosting
  // platform. Never infer a trusted origin from a request's Host header.
  const allowedOrigins = new Set([origin]);
  if (vercel) {
    for (const host of [env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_URL, env.VERCEL_BRANCH_URL]) {
      if (host) allowedOrigins.add(new URL(`https://${host}`).origin);
    }
  }
  return {
    databaseUrl: env.DATABASE_URL,
    port: Number(env.PORT || 4000),
    production: env.NODE_ENV === 'production' || vercel,
    origin,
    allowedOrigins: [...allowedOrigins],
    timezone,
    trustProxy: env.TRUST_PROXY === 'true' || vercel,
  };
}
