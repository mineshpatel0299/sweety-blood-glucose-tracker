import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'node:url';
import { createAuthService } from './services/auth.js';
import { createReadingService } from './services/readings.js';
import { createApiRouter } from './routes/api.js';
import { errorHandler, HttpError } from './middleware/errors.js';

export function createApp({ db, config, serveClient = config.production }) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      req.get('origin') &&
      !(config.allowedOrigins || [config.origin]).includes(req.get('origin'))
    )
      throw new HttpError(403, 'This request origin is not allowed.');
    next();
  });
  app.use(
    '/api',
    createApiRouter({
      auth: createAuthService(db),
      readings: createReadingService(db, config.timezone),
      config,
    }),
  );
  app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found.' }));
  if (serveClient) {
    const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
    app.use(express.static(dist));
    app.get('/{*path}', (req, res) => res.sendFile(`${dist}index.html`));
  }
  app.use(errorHandler);
  return app;
}
