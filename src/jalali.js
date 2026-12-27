// Shamsi (Persian) calendar <-> the ISO dates the app stores. Uses the 33-year leap rule,
// which tests/jalali.test.mjs checks day by day against the system's Persian calendar.
const DAY_MS = 86400000;
const UNIX_EPOCH_DAY = 2440588; // Julian day of 1970-01-01
const PERSIAN_EPOCH_DAY = 1948320; // Julian day of 1 Farvardin, year 1

const daysBeforeYear = (year) => 365 * (year - 1) + Math.floor((8 * year + 21) / 33);
const daysBeforeMonth = (month) => (month <= 7 ? 31 * (month - 1) : 30 * (month - 1) + 6);

export const isLeapYear = (year) => (25 * year + 11) % 33 < 8;
export const monthLength = (year, month) => (month <= 6 ? 31 : month < 12 || isLeapYear(year) ? 30 : 29);

// month is 1-12
export function toShamsi(iso) {
  const days = Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY_MS) + UNIX_EPOCH_DAY - PERSIAN_EPOCH_DAY;
  const year = 1 + Math.floor((33 * days + 3) / 12053);
  const dayOfYear = days - daysBeforeYear(year);
  const month = dayOfYear < 216 ? Math.floor(dayOfYear / 31) + 1 : Math.floor((dayOfYear - 6) / 30) + 1;
  return { year, month, day: dayOfYear - daysBeforeMonth(month) + 1 };
}

// Returns the ISO date, or null for a day that does not exist.
export function fromShamsi(year, month, day) {
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= monthLength(year, month))) return null;
  const julian = PERSIAN_EPOCH_DAY + daysBeforeYear(year) + daysBeforeMonth(month) + day - 1;
  return new Date((julian - UNIX_EPOCH_DAY) * DAY_MS).toISOString().slice(0, 10);
}
