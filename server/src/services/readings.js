import {
  SLOTS,
  validateReading,
  reportRanges,
  summarize,
  isValidDate,
  todayInTimezone,
} from '../../../shared/domain.js';
import { HttpError } from '../middleware/errors.js';

export function createReadingService(db, timezone) {
  const today = () => todayInTimezone(timezone);
  const validateDate = (date) => {
    if (!isValidDate(date)) throw new HttpError(422, 'Please choose a valid date.');
    if (date > today()) throw new HttpError(422, 'Date cannot be in the future.');
  };
  function validate(input) {
    const errors = validateReading(input, today());
    if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);
  }
  function conflict(error, slot) {
    if (error.code === '23505')
      throw new HttpError(
        409,
        `You already have an ${SLOTS.find((item) => item.value === slot)?.label} reading for this date.`,
      );
    throw error;
  }
  return {
    async list(userId, query) {
      const page = query.page === undefined ? 1 : Number(query.page);
      const limit = query.limit === undefined ? 20 : Number(query.limit);
      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > 1000000 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      )
        throw new HttpError(
          422,
          'Page must be a positive integer and limit must be between 1 and 100.',
        );
      if (query.date) validateDate(query.date);
      const values = [userId];
      let filter = 'user_id = $1';
      if (query.date) {
        values.push(query.date);
        filter += ' AND date = $2';
      }
      const count = await db.query(
        `SELECT COUNT(*) AS total FROM readings WHERE ${filter}`,
        values,
      );
      const result = await db.query(
        `SELECT id, date, slot, value FROM readings WHERE ${filter} ORDER BY date DESC, id ASC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, (page - 1) * limit],
      );
      return {
        readings: result.rows,
        pagination: { page, limit, total: Number(count.rows[0].total) },
      };
    },
    async create(userId, input) {
      validate(input);
      try {
        const result = await db.query(
          'INSERT INTO readings (user_id, date, slot, value) VALUES ($1, $2, $3, $4) RETURNING id, date, slot, value',
          [userId, input.date, input.slot, Number(input.value)],
        );
        return result.rows[0];
      } catch (error) {
        conflict(error, input.slot);
      }
    },
    async update(userId, id, input) {
      validate(input);
      try {
        const result = await db.query(
          'UPDATE readings SET date = $1, slot = $2, value = $3, updated_at = NOW() WHERE id = $4 AND user_id = $5 RETURNING id, date, slot, value',
          [input.date, input.slot, Number(input.value), id, userId],
        );
        if (!result.rows[0]) throw new HttpError(404, 'Reading not found.');
        return result.rows[0];
      } catch (error) {
        conflict(error, input.slot);
      }
    },
    async remove(userId, id) {
      const result = await db.query(
        'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId],
      );
      if (!result.rows[0]) throw new HttpError(404, 'Reading not found.');
    },
    async reports(userId, date) {
      validateDate(date);
      const ranges = reportRanges(date);
      const { rows } = await db.query(
        'SELECT id, date, slot, value FROM readings WHERE user_id = $1 AND date >= $2 AND date <= $3 ORDER BY date ASC, id ASC',
        [userId, ranges.monthly.from, date],
      );
      const result = {};
      for (const [type, range] of Object.entries(ranges)) {
        const readings = rows
          .filter((row) => row.date >= range.from && row.date <= range.to)
          .sort(
            (a, b) =>
              a.date.localeCompare(b.date) ||
              SLOTS.findIndex((slot) => slot.value === a.slot) -
                SLOTS.findIndex((slot) => slot.value === b.slot),
          );
        result[type] = { ...range, ...summarize(readings), readings };
      }
      return result;
    },
  };
}
