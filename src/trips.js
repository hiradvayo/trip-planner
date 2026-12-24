// Plain data rules for the app. No React here, so it can be tested with `npm test`.
export const MAX_DAYS = 60;
export const CURRENCIES = ['$', '€', '£', 'CHF', '¥'];
export const COVERS = ['#0F766E', '#1D4ED8', '#7C3AED', '#BE185D', '#C2410C', '#334155'];
export const ACTIVITY_TYPES = [
  { id: 'sight', label: 'Sight', icon: 'camera' },
  { id: 'food', label: 'Food', icon: 'restaurant' },
  { id: 'travel', label: 'Travel', icon: 'airplane' },
  { id: 'stay', label: 'Stay', icon: 'bed' },
  { id: 'other', label: 'Other', icon: 'ellipsis-horizontal' },
];
export const EXPENSE_TYPES = [
  { id: 'stay', label: 'Stay', icon: 'bed' },
  { id: 'travel', label: 'Transport', icon: 'airplane' },
  { id: 'food', label: 'Food', icon: 'restaurant' },
  { id: 'fun', label: 'Activities', icon: 'ticket' },
  { id: 'other', label: 'Other', icon: 'pricetag' },
];
export const SUGGESTIONS = ['Passport', 'Phone charger', 'Toothbrush', 'Medication', 'Headphones', 'Sunscreen', 'Power adapter', 'Jacket'];

const DAY_MS = 86400000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const toIso = (date) => date.toISOString().slice(0, 10);

export function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  return toIso(date) === text ? date : null;
}

// The phone's local date, not the UTC one.
export function today(now = new Date()) {
  return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export const daysBetween = (from, to) => Math.round((parseDate(to) - parseDate(from)) / DAY_MS);
export const monthName = (month) => MONTHS[month];
export const weekday = (iso) => WEEKDAYS[parseDate(iso).getUTCDay()];
export const shortDate = (iso) => `${parseDate(iso).getUTCDate()} ${MONTHS[+iso.slice(5, 7) - 1].slice(0, 3)}`;
export const dateRange = (start, end) =>
  start === end ? `${shortDate(start)} ${start.slice(0, 4)}` : `${shortDate(start)} – ${shortDate(end)} ${end.slice(0, 4)}`;

// Cells for a Monday-first month grid; null is an empty cell.
export function monthGrid(year, month) {
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, i) => toIso(new Date(Date.UTC(year, month, i + 1))));
  return [...Array(offset).fill(null), ...days];
}

export function tripError({ destination, start, end }) {
  if (!destination.trim()) return 'Enter a destination.';
  if (!start) return 'Pick your dates.';
  if (daysBetween(start, end || start) < 0) return 'The end date is before the start date.';
  if (daysBetween(start, end || start) >= MAX_DAYS) return `A trip can be at most ${MAX_DAYS} days.`;
  return null;
}

export function tripStatus(trip, now = today()) {
  if (trip.end < now) return { past: true, label: 'Completed' };
  if (trip.start <= now) return { past: false, label: `Day ${daysBetween(trip.start, now) + 1} of your trip` };
  const wait = daysBetween(now, trip.start);
  return { past: false, label: wait === 1 ? 'Tomorrow' : `In ${wait} days` };
}

export function tripDays(trip) {
  const days = [];
  for (let i = 0; i <= daysBetween(trip.start, trip.end); i++) {
    days.push(toIso(new Date(+parseDate(trip.start) + i * DAY_MS)));
  }
  // Keep activities visible even if the trip dates were changed afterwards.
  const extra = trip.activities.map((a) => a.day).filter((day) => !days.includes(day));
  return [...days, ...new Set(extra)].sort();
}

export const activitiesOn = (trip, day) =>
  trip.activities
    .filter((a) => a.day === day)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

// Adds the colon while typing, so a number keyboard is enough.
export function formatTimeInput(text) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, -2)}:${digits.slice(-2)}` : digits;
}

// Returns '' for no time, 'HH:MM' for a valid one, null for a bad one.
export function parseTime(text) {
  if (!text.trim()) return '';
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match || +match[1] > 23 || +match[2] > 59) return null;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

// Money is stored in whole cents so that sums stay exact.
export function parseMoney(text) {
  const clean = text.trim().replace(',', '.');
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export function formatMoney(cents, currency = '') {
  const [whole, part] = (Math.abs(cents) / 100).toFixed(2).split('.');
  const number = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (part === '00' ? '' : `.${part}`);
  return `${cents < 0 ? '-' : ''}${currency}${currency.length > 1 ? ' ' : ''}${number}`;
}

export function budgetSummary(trip) {
  const spent = trip.expenses.reduce((sum, e) => sum + e.cents, 0);
  const byType = EXPENSE_TYPES.map((type) => ({
    ...type,
    cents: trip.expenses.filter((e) => e.type === type.id).reduce((sum, e) => sum + e.cents, 0),
  })).filter((type) => type.cents > 0);
  return { budget: trip.budget, spent, left: trip.budget - spent, byType };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Fills in anything an older saved trip does not have yet.
export const normalize = (trip) => ({
  currency: '$',
  cover: COVERS[0],
  budget: 0,
  activities: [],
  packing: [],
  ...trip,
  expenses: (trip.expenses || []).map((e) => ({ type: 'other', ...e })),
});

export const newTrip = (fields) => normalize({ id: newId(), ...fields });

// Adds the item, or replaces the one with the same id.
export const upsert = (list, item) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
