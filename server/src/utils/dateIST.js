import ApiError from './apiError.js';

export const SCHOOL_TIMEZONE = 'Asia/Kolkata';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SCHOOL_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

/**
 * Converts a Date or date string into an IST calendar key ('YYYY-MM-DD').
 * Pure 'YYYY-MM-DD' inputs are validated and kept verbatim to avoid UTC shift.
 */
export function toISTDateKey(input = new Date()) {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (DATE_KEY_REGEX.test(trimmed)) {
      const check = new Date(`${trimmed}T00:00:00.000Z`);
      if (Number.isNaN(check.getTime()) || check.toISOString().slice(0, 10) !== trimmed) {
        throw ApiError.badRequest(`Invalid calendar date: '${input}'`);
      }
      return trimmed;
    }
  }

  const parsed = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw ApiError.badRequest(`Invalid date value: '${input}'`);
  }

  return istFormatter.format(parsed);
}

/**
 * Converts a Date or date string to a canonical UTC-midnight Date representing
 * the calendar day in Asia/Kolkata (e.g. 2026-12-03T00:00:00.000Z).
 */
export function toISTDate(input = new Date()) {
  const key = toISTDateKey(input);
  return new Date(`${key}T00:00:00.000Z`);
}

/**
 * Returns today's calendar key ('YYYY-MM-DD') in Asia/Kolkata.
 */
export function getTodayISTKey() {
  return istFormatter.format(new Date());
}

/**
 * Returns today's canonical IST date-only Date object.
 */
export function getTodayISTDate() {
  return new Date(`${getTodayISTKey()}T00:00:00.000Z`);
}

/**
 * Returns true if the given date falls strictly after today in Asia/Kolkata.
 */
export function isFutureISTDate(input) {
  const key = toISTDateKey(input);
  return key > getTodayISTKey();
}

/**
 * Returns day-of-week index (0 = Sunday .. 6 = Saturday) for the IST calendar date.
 */
export function getISTWeekday(input) {
  const dateObj = toISTDate(input);
  return dateObj.getUTCDay();
}

/**
 * Returns inclusive { startDate, endDate, daysInMonth } UTC-midnight IST bounds for month (1-12) & year.
 */
export function getISTMonthRange(year, month) {
  const paddedMonth = String(month).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const paddedLast = String(lastDay).padStart(2, '0');

  return {
    startDate: new Date(`${year}-${paddedMonth}-01T00:00:00.000Z`),
    endDate: new Date(`${year}-${paddedMonth}-${paddedLast}T00:00:00.000Z`),
    daysInMonth: lastDay
  };
}

/**
 * Enumerates canonical date keys ['YYYY-MM-DD', ...] between startDate and endDate inclusive.
 */
export function listISTDateKeysBetween(startInput, endInput) {
  const start = toISTDate(startInput);
  const end = toISTDate(endInput);
  if (end < start) {
    throw ApiError.badRequest('End date must be on or after start date.');
  }

  const keys = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    keys.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return keys;
}
