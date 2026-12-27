// Plain data rules for the app. No React here, so it can be tested with `npm test`.
export const MAX_DAYS = 60;
export const CURRENCIES = ['$', '€', '£', 'CHF', '¥', 'Toman', 'Rial'];
// These are written after the number.
const AFTER_AMOUNT = ['Toman', 'Rial'];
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
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export function formatMoney(cents, currency = '') {
  const [whole, part] = (Math.abs(cents) / 100).toFixed(2).split('.');
  const number = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (part === '00' ? '' : `.${part}`);
  const sign = cents < 0 ? '-' : '';
  if (AFTER_AMOUNT.includes(currency)) return `${sign}${number} ${currency}`;
  return `${sign}${currency}${currency.length > 1 ? ' ' : ''}${number}`;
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
  bookings: [],
  people: [],
  journal: [],
  remind: false,
  ...trip,
  expenses: (trip.expenses || []).map((e) => ({ type: 'other', ...e })),
});

export const newTrip = (fields) => normalize({ id: newId(), ...fields });

// Adds the item, or replaces the one with the same id.
export const upsert = (list, item) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

export const BOOKING_TYPES = [
  { id: 'flight', label: 'Flight', icon: 'airplane' },
  { id: 'hotel', label: 'Hotel', icon: 'bed' },
  { id: 'transport', label: 'Transport', icon: 'train' },
  { id: 'ticket', label: 'Ticket', icon: 'ticket' },
  { id: 'other', label: 'Other', icon: 'document-text' },
];

export const mapUrl = (place, destination, os) => {
  const query = encodeURIComponent(`${place}, ${destination}`);
  return os === 'ios' ? `https://maps.apple.com/?q=${query}` : `https://www.google.com/maps/search/?api=1&query=${query}`;
};

// Plain text to send to friends. Booking codes stay out on purpose: they can give access to a booking.
export function shareText(trip) {
  const lines = [`${trip.destination} · ${dateRange(trip.start, trip.end)}`];
  for (const day of tripDays(trip)) {
    const items = activitiesOn(trip, day);
    if (!items.length) continue;
    lines.push('', `${weekday(day)} ${shortDate(day)}`);
    for (const a of items) lines.push(`• ${a.time ? `${a.time} ` : ''}${a.name}${a.place ? ` (${a.place})` : ''}`);
  }
  return lines.join('\n');
}

export const makeBackup = (trips) => JSON.stringify({ app: 'trip-planner', version: 1, trips }, null, 2);

// Returns the trips in a backup file, or throws if it is not one.
export function readBackup(text) {
  const data = JSON.parse(text);
  const isDate = (d) => typeof d === 'string' && parseDate(d) !== null;
  const isText = (v) => typeof v === 'string';
  const valid = (t) =>
    t && typeof t.id === 'string' && typeof t.destination === 'string' && t.destination &&
    isDate(t.start) && isDate(t.end) && !tripError(t) &&
    (t.people === undefined || (Array.isArray(t.people) && t.people.every((p) => typeof p === 'string'))) &&
    (t.journal === undefined || (Array.isArray(t.journal) && t.journal.every((j) => isDate(j?.id) && typeof j.note === 'string' &&
      Array.isArray(j.photos) && j.photos.every((p) => /^[a-z0-9]+\.[a-z]+$/.test(p))))) &&
    ['activities', 'expenses', 'packing', 'bookings'].every(
      (key) => t[key] === undefined || (Array.isArray(t[key]) && t[key].every((x) => x && typeof x.id === 'string'))) &&
    (t.activities || []).every((a) => isDate(a.day) && isText(a.name) && /^$|^\d\d:\d\d$/.test(a.time ?? '')) &&
    (t.expenses || []).every((e) => Number.isInteger(e.cents) && isText(e.name)) &&
    (t.packing || []).every((i) => isText(i.name)) &&
    (t.bookings || []).every((b) => isText(b.title)) &&
    (t.budget === undefined || Number.isInteger(t.budget)) &&
    ['currency', 'cover', 'passport', 'rate'].every((key) => t[key] === undefined || isText(t[key]));
  if (data?.app !== 'trip-planner' || !Array.isArray(data.trips) || !data.trips.every(valid)) {
    throw new Error('Not a Trip Planner backup');
  }
  return data.trips.map(normalize);
}

// Trips in the backup replace the same trip; the others are kept.
export const mergeTrips = (current, incoming) => incoming.reduce(upsert, current);

// Which reminders to schedule, soonest first. Phones only keep a limited number.
export function reminderPlan(trips, now = new Date(), limit = 60) {
  const at = (day, hour, minute) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8), hour, minute);
  const list = [];
  for (const trip of trips.filter((t) => t.remind)) {
    list.push({ date: at(trip.start, -6, 0), title: `${trip.destination} is tomorrow`, body: 'Check your packing list and bookings.' });
    for (const a of trip.activities.filter((x) => x.time)) {
      const [hour, minute] = a.time.split(':').map(Number);
      list.push({ date: at(a.day, hour - 1, minute), title: `In 1 hour: ${a.name}`, body: a.place || trip.destination });
    }
  }
  return list.filter((r) => r.date > now).sort((a, b) => a.date - b.date).slice(0, limit);
}

const minutes = (time) => +time.slice(0, 2) * 60 + +time.slice(3);

export function waitLabel(mins) {
  if (mins <= 0) return 'Now';
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return `In ${hours ? `${hours} h${rest ? ' ' : ''}` : ''}${rest ? `${rest} min` : ''}`;
}

// What matters on one day. `clock` is 'HH:MM' for the real today, or null for a preview.
export function dayPlan(trip, day, clock) {
  const all = activitiesOn(trip, day);
  const timed = all.filter((a) => a.time);
  const next = timed.find((a) => !clock || a.time >= clock) || null;
  const started = clock ? timed.filter((a) => a.time < clock) : [];
  const current = started[started.length - 1] || null;
  return {
    next,
    wait: next && clock ? waitLabel(minutes(next.time) - minutes(clock)) : null,
    current,
    earlier: started.slice(0, -1),
    later: timed.filter((a) => a !== next && !started.includes(a)),
    anytime: all.filter((a) => !a.time),
  };
}

// Bookings to have at hand: that day's, hotels, and any without a date.
export const bookingsFor = (trip, day) =>
  trip.bookings.filter((b) => !b.day || b.day === day || b.type === 'hotel' || !tripDays(trip).includes(b.day));

// Who owes whom. Only expenses with a payer are split; whole cents, so nothing gets lost.
export function balances(trip) {
  const total = Object.fromEntries(trip.people.map((p) => [p, 0]));
  for (const e of trip.expenses) {
    if (!(e.paidBy in total)) continue;
    const among = (e.sharedBy || []).filter((p) => p in total);
    if (!among.length) continue;
    total[e.paidBy] += e.cents;
    const share = Math.floor(e.cents / among.length);
    let extra = e.cents - share * among.length;
    for (const p of among) total[p] -= share + (extra-- > 0 ? 1 : 0);
  }
  return total;
}

export function settlements(trip) {
  const all = Object.entries(balances(trip));
  const owes = all.filter(([, v]) => v < 0).map(([name, v]) => ({ name, cents: -v })).sort((a, b) => b.cents - a.cents);
  const owed = all.filter(([, v]) => v > 0).map(([name, cents]) => ({ name, cents })).sort((a, b) => b.cents - a.cents);
  const result = [];
  let i = 0;
  let j = 0;
  while (i < owes.length && j < owed.length) {
    const cents = Math.min(owes[i].cents, owed[j].cents);
    result.push({ from: owes[i].name, to: owed[j].name, cents });
    owes[i].cents -= cents;
    owed[j].cents -= cents;
    if (!owes[i].cents) i++;
    if (!owed[j].cents) j++;
  }
  return result;
}

export const personInUse = (trip, name) =>
  trip.expenses.some((e) => e.paidBy === name || (e.sharedBy || []).includes(name));

// Things worth a second look before or during a trip.
export function checkTrip(trip, now = today()) {
  if (trip.end < now) return [];
  const found = [];
  const days = tripDays(trip);
  const planned = trip.activities.length > 0;
  for (const day of days) {
    if (day < now) continue;
    const items = activitiesOn(trip, day);
    const label = `${weekday(day)} ${shortDate(day)}`;
    if (day < trip.start || day > trip.end) found.push(`${label}: plans fall outside your trip dates.`);
    else if (planned && !items.length) found.push(`${label}: nothing planned yet.`);
    if (items.length > 6) found.push(`${label}: ${items.length} plans is a very full day.`);
    const timed = items.filter((a) => a.time);
    for (let i = 1; i < timed.length; i++) {
      if (minutes(timed[i].time) - minutes(timed[i - 1].time) < 30) {
        found.push(`${label}: "${timed[i - 1].name}" and "${timed[i].name}" are less than 30 minutes apart.`);
      }
    }
  }
  if (trip.end > trip.start && planned && !trip.bookings.some((b) => b.type === 'hotel')) found.push('No place to stay saved in Bookings.');
  if (passportWarning(trip)) found.push(passportWarning(trip));
  if (trip.budget > 0 && budgetSummary(trip).left < 0) found.push('You are over budget.');
  const unpacked = trip.packing.filter((i) => !i.done).length;
  if (unpacked && daysBetween(now, trip.start) >= 0 && daysBetween(now, trip.start) <= 2) {
    found.push(`${unpacked} ${unpacked === 1 ? 'item is' : 'items are'} still to pack.`);
  }
  return found;
}

// Many countries want a passport to stay valid for months after you leave.
export function passportWarning(trip) {
  if (!trip.passport || !parseDate(trip.passport)) return null;
  if (trip.passport < trip.end) return 'Your passport expires before the trip ends.';
  if (daysBetween(trip.end, trip.passport) < 183) return 'Your passport expires within 6 months of the trip. Check the entry rules.';
  return null;
}

export function convert(amount, rate) {
  const a = parseMoney(amount);
  const r = Number(String(rate).trim().replace(',', '.'));
  return a === null || !(r > 0) ? null : Math.round(a * r);
}

export const journalDays = (trip) =>
  [...new Set([...tripDays(trip), ...trip.journal.filter((j) => j.note || j.photos.length).map((j) => j.id)])].sort();

export const usedPhotos = (trips) => new Set(trips.flatMap((t) => t.journal.flatMap((j) => j.photos)));

export function recapText(trip) {
  const spent = budgetSummary(trip).spent;
  const lines = [`${trip.destination} · ${dateRange(trip.start, trip.end)}`,
    `${daysBetween(trip.start, trip.end) + 1} days · ${trip.activities.length} plans${spent ? ` · ${formatMoney(spent, trip.currency)} spent` : ''}`];
  for (const entry of [...trip.journal].sort((a, b) => a.id.localeCompare(b.id))) {
    if (entry.note) lines.push('', `${weekday(entry.id)} ${shortDate(entry.id)}`, entry.note);
  }
  return lines.join('\n');
}

// Android crashes if a "selected" state is anything but true or false.
export const dayState = (day, start, end) => ({
  edge: day === start || day === end,
  inside: Boolean(start && end && day > start && day < end),
});
