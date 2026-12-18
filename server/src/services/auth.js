import bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'node:crypto';
import { HttpError } from '../middleware/errors.js';
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');
export const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });

export function createAuthService(db) {
  async function createSession(user) {
    const token = randomBytes(32).toString('hex');
    await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
      hashToken(token),
      user.id,
      new Date(Date.now() + SESSION_DURATION),
    ]);
    // Remove expired sessions opportunistically so local installs need no scheduler.
    await db.query('DELETE FROM sessions WHERE expires_at < NOW()');
    return { user: publicUser(user), token };
  }
  return {
    async register({ name, email, password }) {
      const fields = {};
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 80)
        fields.name = 'Enter a name between 1 and 80 characters.';
      if (
        typeof email !== 'string' ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      )
        fields.email = 'Enter a valid email address.';
      if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72)
        fields.password = 'Use at least 8 characters and no more than 72 bytes.';
      if (Object.keys(fields).length) throw new HttpError(422, Object.values(fields)[0], fields);
      const passwordHash = await bcrypt.hash(password, 12);
      try {
        const { rows } = await db.query(
          'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
          [name.trim(), email.trim().toLowerCase(), passwordHash],
        );
        return await createSession(rows[0]);
      } catch (error) {
        if (error.code === '23505')
          throw new HttpError(409, 'An account with this email already exists.');
        throw error;
      }
    },
    async login({ email, password }) {
      if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        Buffer.byteLength(password) > 72
      )
        throw new HttpError(401, 'Email or password is incorrect.');
      const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [
        email.trim().toLowerCase(),
      ]);
      // A valid cost-12 dummy hash keeps unknown-email checks comparable in cost.
      const hash =
        rows[0]?.password_hash || '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';
      const valid = await bcrypt.compare(password, hash);
      if (!rows[0] || !valid) throw new HttpError(401, 'Email or password is incorrect.');
      return createSession(rows[0]);
    },
    async userForSession(token) {
      if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
      const { rows } = await db.query(
        'SELECT u.id, u.name, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > NOW()',
        [hashToken(token)],
      );
      return rows[0] || null;
    },
    async logout(token) {
      if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
    },
  };
}
