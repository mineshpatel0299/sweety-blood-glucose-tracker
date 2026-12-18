import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { SESSION_DURATION } from '../services/auth.js';
import { HttpError } from '../middleware/errors.js';

export function createApiRouter({ auth, readings, config }) {
  const router = Router();
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.production,
    path: '/',
  };
  const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in 15 minutes.' },
  });
  router.get('/health', (req, res) => res.json({ status: 'ok', timezone: config.timezone }));
  for (const action of ['register', 'login']) {
    router.post(`/auth/${action}`, authLimit, async (req, res) => {
      const { user, token } = await auth[action](req.body || {});
      res
        .cookie('sweety_session', token, { ...cookieOptions, maxAge: SESSION_DURATION })
        .status(action === 'register' ? 201 : 200)
        .json({ user });
    });
  }
  router.post('/auth/logout', async (req, res) => {
    await auth.logout(req.cookies.sweety_session);
    res.clearCookie('sweety_session', cookieOptions).status(204).end();
  });
  router.use(async (req, res, next) => {
    req.user = await auth.userForSession(req.cookies.sweety_session);
    if (!req.user) throw new HttpError(401, 'Please log in to continue.');
    next();
  });
  router.get('/auth/me', (req, res) => res.json({ user: req.user, timezone: config.timezone }));
  router.get('/readings', async (req, res) =>
    res.json(await readings.list(req.user.id, req.query)),
  );
  router.post('/readings', async (req, res) =>
    res.status(201).json({ reading: await readings.create(req.user.id, req.body || {}) }),
  );
  router.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647)
      throw new HttpError(404, 'Reading not found.');
    next();
  });
  router.put('/readings/:id', async (req, res) =>
    res.json({ reading: await readings.update(req.user.id, req.params.id, req.body || {}) }),
  );
  router.delete('/readings/:id', async (req, res) => {
    await readings.remove(req.user.id, req.params.id);
    res.status(204).end();
  });
  router.get('/reports', async (req, res) =>
    res.json(await readings.reports(req.user.id, req.query.date)),
  );
  return router;
}
