export const SLOTS = [
  {
    value: 'fasting',
    label: 'Morning (fasting)',
    short: 'Morning',
    detail: 'Before your first meal',
  },
  {
    value: 'after_breakfast',
    label: 'After breakfast',
    short: 'After breakfast',
    detail: 'Your breakfast reading',
  },
  {
    value: 'after_lunch',
    label: 'After lunch',
    short: 'After lunch',
    detail: 'Your afternoon reading',
  },
  {
    value: 'after_dinner',
    label: 'After dinner',
    short: 'After dinner',
    detail: 'Your evening reading',
  },
];

export function todayInTimezone(timezone = 'Asia/Kolkata', now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateReading(input, today) {
  const errors = {};
  if (!isValidDate(input.date)) errors.date = 'Please choose a valid date.';
  else if (input.date > today) errors.date = 'Date cannot be in the future.';
  if (!SLOTS.some((slot) => slot.value === input.slot)) errors.slot = 'Please choose a time slot.';
  if (input.value === '' || input.value === null || input.value === undefined)
    errors.value = 'Please enter a glucose value.';
  else if (
    !['string', 'number'].includes(typeof input.value) ||
    !/^\d+$/.test(String(input.value)) ||
    !Number.isInteger(Number(input.value)) ||
    Number(input.value) < 40 ||
    Number(input.value) > 600
  )
    errors.value = 'Value must be a whole number between 40 and 600 mg/dl.';
  return errors;
}

export function reportRanges(date) {
  const [year, month] = date.split('-').map(Number);
  const previousStart = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);
  const previousEnd = new Date(Date.UTC(year, month - 1, 0)).toISOString().slice(0, 10);
  return {
    daily: { from: date, to: date },
    mtd: { from: `${date.slice(0, 7)}-01`, to: date },
    monthly: { from: previousStart, to: previousEnd },
  };
}

export function summarize(readings) {
  if (!readings.length) return { highest: null, lowest: null, average: null, count: 0 };
  const values = readings.map((reading) => Number(reading.value));
  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10,
    count: values.length,
  };
}
