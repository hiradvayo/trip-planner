// Plain data rules for the app. No React here, so it can be tested with `npm test`.
import { openState } from './hours.js';
import { digits, getLanguage, toLatinDigits, tr } from './i18n.js';
import { fromShamsi, monthLength, toShamsi } from './jalali.js';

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
// In Persian the app shows the Shamsi calendar. Trips are still stored as ISO dates.
const SHAMSI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const FA_WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
const persian = () => getLanguage() === 'fa';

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
// Year, month (0-11) and day in the calendar the app is showing.
export function dateParts(iso) {
  if (persian()) {
    const { year, month, day } = toShamsi(iso);
    return { year, month: month - 1, day };
  }
  const date = parseDate(iso);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

export function shiftMonth({ year, month }, step) {
  const total = year * 12 + month + step;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

export const monthName = (month) => (persian() ? SHAMSI_MONTHS : MONTHS)[month];
export const weekday = (iso) => (persian() ? FA_WEEKDAYS : WEEKDAYS)[parseDate(iso).getUTCDay()];
export const shortDate = (iso) => {
  const { month, day } = dateParts(iso);
  const name = monthName(month);
  return `${digits(day)} ${persian() ? name : name.slice(0, 3)}`;
};
export const dateRange = (start, end) =>
  start === end
    ? `${shortDate(start)} ${digits(dateParts(start).year)}`
    : `${shortDate(start)} – ${shortDate(end)} ${digits(dateParts(end).year)}`;

// A booking "when" filled in from a pasted date is shown in the app's calendar; typed text is left alone.
export function whenLabel(text) {
  const match = /^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2}))?$/.exec(text || '');
  if (!match || !persian() || !parseDate(match[1])) return text;
  return `${shortDate(match[1])} ${digits(dateParts(match[1]).year)}${match[2] ? `، ${digits(match[2])}` : ''}`;
}

// A date typed by hand, Gregorian or Shamsi (the year tells which), as an ISO date.
export function readDate(text) {
  const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(toLatinDigits(text || '').trim());
  if (!match) return null;
  const [year, month, day] = [+match[1], +match[2], +match[3]];
  if (year < 1700) return year >= 1200 ? fromShamsi(year, month, day) : null;
  const iso = `${match[1]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return parseDate(iso) ? iso : null;
}

// Cells for a month grid starting on firstDay (1 = Monday, 6 = Saturday); null is an empty cell.
export function monthGrid(year, month, firstDay = 1) {
  const first = persian() ? fromShamsi(year, month + 1, 1) : toIso(new Date(Date.UTC(year, month, 1)));
  const count = persian() ? monthLength(year, month + 1) : new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const offset = (parseDate(first).getUTCDay() - firstDay + 7) % 7;
  const days = Array.from({ length: count }, (_, i) => toIso(new Date(+parseDate(first) + i * DAY_MS)));
  return [...Array(offset).fill(null), ...days];
}

export function tripError({ destination, start, end }) {
  if (!destination.trim()) return tr('Enter a destination.');
  if (!start) return tr('Pick your dates.');
  if (daysBetween(start, end || start) < 0) return tr('The end date is before the start date.');
  if (daysBetween(start, end || start) >= MAX_DAYS) return tr('A trip can be at most {days} days.', { days: digits(MAX_DAYS) });
  return null;
}

export function tripStatus(trip, now = today()) {
  if (trip.end < now) return { past: true, label: tr('Completed') };
  if (trip.start <= now) return { past: false, label: tr('Day {n} of your trip', { n: digits(daysBetween(trip.start, now) + 1) }) };
  const wait = daysBetween(now, trip.start);
  return { past: false, label: wait === 1 ? tr('Tomorrow') : tr('In {n} days', { n: digits(wait) }) };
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
  const typed = toLatinDigits(text).replace(/\D/g, '').slice(0, 4);
  return typed.length > 2 ? `${typed.slice(0, -2)}:${typed.slice(-2)}` : typed;
}

// Returns '' for no time, 'HH:MM' for a valid one, null for a bad one.
export function parseTime(text) {
  if (!text.trim()) return '';
  const match = /^(\d{1,2}):(\d{2})$/.exec(toLatinDigits(text).trim());
  if (!match || +match[1] > 23 || +match[2] > 59) return null;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

// Money is stored in whole cents so that sums stay exact.
export function parseMoney(text) {
  const clean = toLatinDigits(text).trim().replace(',', '.');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export function formatMoney(cents, currency = '') {
  const [whole, part] = (Math.abs(cents) / 100).toFixed(2).split('.');
  const number = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (part === '00' ? '' : `.${part}`);
  const sign = cents < 0 ? '-' : '';
  if (AFTER_AMOUNT.includes(currency)) return `${sign}${digits(number)} ${tr(currency)}`;
  return `${sign}${currency}${currency.length > 1 ? ' ' : ''}${digits(number)}`;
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

// The hotel that directions start from: the one chosen in Explore, otherwise a hotel booking.
export function hotelOf(trip) {
  if (trip.base?.for === trip.destination) return { name: trip.base.name, point: `${trip.base.lat},${trip.base.lon}` };
  const hotels = trip.bookings.filter((b) => b.type === 'hotel');
  const booked = hotels.find((b) => b.address?.trim()) || hotels.find((b) => b.title?.trim());
  if (!booked) return null;
  const address = booked.address?.trim();
  return { name: booked.title, point: address || `${booked.title}, ${trip.destination}`, query: address || booked.title };
}

// The day's planned places in time order. The hotel itself is not a stop.
export const dayStops = (trip, day) => activitiesOn(trip, day).filter((a) => a.type !== 'stay' && a.place?.trim());

export const MAX_STOPS = 10; // Google Maps links take 9 places in between and one at the end
export const PHONE_BROWSER_STOPS = 4; // and only 3 in between in a phone's web browser

// Google Maps directions from the hotel through the places, in order.
export function routeUrl(from, places, destination, travelmode) {
  const points = places.slice(0, MAX_STOPS).map((place) => `${place}, ${destination}`);
  const params = ['api=1', `origin=${encodeURIComponent(from)}`, `destination=${encodeURIComponent(points[points.length - 1])}`];
  if (points.length > 1) params.push(`waypoints=${encodeURIComponent(points.slice(0, -1).join('|'))}`);
  if (travelmode) params.push(`travelmode=${travelmode}`);
  return `https://www.google.com/maps/dir/?${params.join('&')}`;
}

// The city chosen in Explore, when the destination is a whole country or region.
export const cityOf = (trip) => (trip.city?.for === trip.destination ? trip.city : null);

// Where a place is, saved after looking it up. Renaming the place or the destination drops it.
export const geoKey = (place, destination) => `${place.trim()}|${destination}`;
export const geoOf = (activity, destination) => (activity.geo?.for === geoKey(activity.place || '', destination) ? activity.geo : null);

// The hotel's position, if it is known.
export function hotelSpot(trip) {
  if (trip.base?.for === trip.destination) return { lat: trip.base.lat, lon: trip.base.lon };
  const booked = hotelOf(trip);
  return booked && trip.hotelGeo?.for === booked.point ? { lat: trip.hotelGeo.lat, lon: trip.hotelGeo.lon } : null;
}

// Stores what locate() found.
export const withGeo = (trip, { center, hotelGeo, geos }) => ({
  ...trip,
  ...(center && { center }),
  ...(hotelGeo && { hotelGeo }),
  activities: trip.activities.map((a) => (geos[a.id] ? { ...a, geo: geos[a.id] } : a)),
});

// A warning when the map's opening hours say a planned visit would find the door shut.
export function closedNote(trip, activity) {
  const geo = geoOf(activity, trip.destination);
  if (!geo?.hours || activity.type === 'stay' || activity.type === 'travel') return null;
  const { state, open } = openState(geo.hours, activity.day, activity.time);
  if (state === 'closed-day') return tr('The map says it is closed on {day}.', { day: `${weekday(activity.day)} ${shortDate(activity.day)}` });
  if (state !== 'closed-time') return null;
  const clock = (mins) => digits(`${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
  return tr('The map says it is closed at {time} (open {hours}).', {
    time: digits(activity.time), hours: open.map(([from, to]) => `${clock(from)}–${clock(to)}`).join(', '),
  });
}

// Directions from wherever you are now to a place.
export const directionsTo = (point) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(point)}`;

// Plain text to send to friends. Booking codes stay out on purpose: they can give access to a booking.
export function shareText(trip) {
  const lines = [`${trip.destination} · ${dateRange(trip.start, trip.end)}`];
  for (const day of tripDays(trip)) {
    const items = activitiesOn(trip, day);
    if (!items.length) continue;
    lines.push('', `${weekday(day)} ${shortDate(day)}`);
    for (const a of items) lines.push(`• ${a.time ? `${digits(a.time)} ` : ''}${a.name}${a.place ? ` (${a.place})` : ''}`);
  }
  return lines.join('\n');
}

export const makeBackup = (trips) => JSON.stringify({ app: 'trip-planner', version: 1, trips }, null, 2);

// Returns the trips in a backup file, or throws if it is not one.
export function readBackup(text) {
  const data = JSON.parse(text);
  const isDate = (d) => typeof d === 'string' && parseDate(d) !== null;
  const isText = (v) => typeof v === 'string';
  const spotOk = (s) => s === undefined ||
    (isText(s?.for) && Number.isFinite(s.lat) && Number.isFinite(s.lon) && (s.hours === undefined || isText(s.hours)));
  const valid = (t) =>
    t && typeof t.id === 'string' && typeof t.destination === 'string' && t.destination &&
    isDate(t.start) && isDate(t.end) && !tripError(t) &&
    (t.people === undefined || (Array.isArray(t.people) && t.people.every((p) => typeof p === 'string'))) &&
    (t.journal === undefined || (Array.isArray(t.journal) && t.journal.every((j) => isDate(j?.id) && typeof j.note === 'string' &&
      Array.isArray(j.photos) && j.photos.every((p) => /^[a-z0-9]+\.[a-z]+$/.test(p))))) &&
    ['activities', 'expenses', 'packing', 'bookings'].every(
      (key) => t[key] === undefined || (Array.isArray(t[key]) && t[key].every((x) => x && typeof x.id === 'string'))) &&
    (t.activities || []).every((a) => isDate(a.day) && isText(a.name) && /^$|^\d\d:\d\d$/.test(a.time ?? '') &&
      ['menu', 'menuLink'].every((key) => a[key] === undefined || isText(a[key])) &&
      spotOk(a.geo) &&
      (a.info === undefined || (isText(a.info?.title) && isText(a.info?.text) && ['en', 'fa'].includes(a.info?.lang))) &&
      (a.menuPhotos === undefined || (Array.isArray(a.menuPhotos) && a.menuPhotos.every((p) => /^[a-z0-9]+\.[a-z]+$/.test(p))))) &&
    (t.expenses || []).every((e) => Number.isInteger(e.cents) && isText(e.name)) &&
    (t.packing || []).every((i) => isText(i.name)) &&
    (t.bookings || []).every((b) => isText(b.title)) &&
    (t.budget === undefined || Number.isInteger(t.budget)) &&
    spotOk(t.center) && spotOk(t.hotelGeo) && spotOk(t.city) && (t.city === undefined || isText(t.city.name)) &&
    (t.weather === undefined || (isText(t.weather?.for) && isDate(t.weather.at) && t.weather.days !== null && typeof t.weather.days === 'object' &&
      Object.values(t.weather.days).every((d) => [d?.code, d?.max, d?.min, d?.rain].every(Number.isFinite)))) &&
    (t.base === undefined || (isText(t.base?.name) && isText(t.base.for) && Number.isFinite(t.base.lat) && Number.isFinite(t.base.lon))) &&
    ['currency', 'cover', 'passport', 'rate', 'myName'].every((key) => t[key] === undefined || isText(t[key]));
  if (data?.app !== 'trip-planner' || !Array.isArray(data.trips) || !data.trips.every(valid)) {
    throw new Error('Not a Trip Planner backup');
  }
  return data.trips.map(normalize);
}

// Renames a person everywhere in the cost splitting.
export function renamePerson(trip, from, to) {
  const swap = (name) => (name === from ? to : name);
  return {
    ...trip,
    people: trip.people.map(swap),
    expenses: trip.expenses.map((e) => ({
      ...e,
      ...(e.paidBy !== undefined && { paidBy: swap(e.paidBy) }),
      ...(e.sharedBy && { sharedBy: e.sharedBy.map(swap) }),
    })),
  };
}

// The copy of a trip that is safe to send to a friend. "Me" becomes the sender's name.
export function sharedCopy(trip, myName, { codes = false } = {}) {
  const { journal, passport, rate, remind, myName: _, ...rest } = trip;
  const copy = {
    ...rest,
    shared: true,
    activities: trip.activities.map(({ menuPhotos, ...a }) => a),
    bookings: codes ? trip.bookings : trip.bookings.map(({ code, ...b }) => b),
  };
  return myName && trip.people.includes('Me') ? renamePerson(copy, 'Me', myName) : copy;
}

export const tripFileName = (trip) => `trip-${trip.destination.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'plan'}.json`;

// A friend's copy brings their plan, but keeps what was never sent: journal, passport, photos and codes.
function takeShared(mine, theirs) {
  const { shared, ...incoming } = theirs;
  if (!mine) return incoming;
  const kept = (list, id) => list.find((x) => x.id === id);
  const next = {
    ...incoming,
    journal: mine.journal,
    remind: mine.remind,
    ...(mine.passport !== undefined && { passport: mine.passport }),
    ...(mine.rate !== undefined && { rate: mine.rate }),
    ...(mine.myName !== undefined && { myName: mine.myName }),
    activities: incoming.activities.map((a) => {
      const old = kept(mine.activities, a.id);
      return old?.menuPhotos ? { ...a, menuPhotos: old.menuPhotos } : a;
    }),
    bookings: incoming.bookings.map((b) => {
      const old = kept(mine.bookings, b.id);
      return b.code === undefined && old?.code !== undefined ? { ...b, code: old.code } : b;
    }),
  };
  const me = mine.myName;
  return me && next.people.includes(me) && !next.people.includes('Me') ? renamePerson(next, me, 'Me') : next;
}

// Trips in the file replace the same trip; the others are kept.
export const mergeTrips = (current, incoming) =>
  incoming.reduce((list, trip) => upsert(list, trip.shared ? takeShared(list.find((x) => x.id === trip.id), trip) : trip), current);

// Which reminders to schedule, soonest first. Phones only keep a limited number.
export function reminderPlan(trips, now = new Date(), limit = 60) {
  const at = (day, hour, minute) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8), hour, minute);
  const list = [];
  for (const trip of trips.filter((t) => t.remind)) {
    list.push({ date: at(trip.start, -6, 0), title: tr('{destination} is tomorrow', { destination: trip.destination }), body: tr('Check your packing list and bookings.') });
    for (const a of trip.activities.filter((x) => x.time)) {
      const [hour, minute] = a.time.split(':').map(Number);
      list.push({ date: at(a.day, hour - 1, minute), title: tr('In 1 hour: {name}', { name: a.name }), body: a.place || trip.destination });
    }
  }
  return list.filter((r) => r.date > now).sort((a, b) => a.date - b.date).slice(0, limit);
}

const minutes = (time) => +time.slice(0, 2) * 60 + +time.slice(3);

export function waitLabel(mins) {
  if (mins <= 0) return tr('Now');
  const h = digits(Math.floor(mins / 60));
  const m = digits(mins % 60);
  if (mins < 60) return tr('In {m} min', { m });
  return mins % 60 ? tr('In {h} h {m} min', { h, m }) : tr('In {h} h', { h });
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
    if (day < trip.start || day > trip.end) found.push(tr('{day}: plans fall outside your trip dates.', { day: label }));
    else if (planned && !items.length) found.push(tr('{day}: nothing planned yet.', { day: label }));
    if (items.length > 6) found.push(tr('{day}: {count} plans is a very full day.', { day: label, count: digits(items.length) }));
    for (const a of items) {
      const shut = closedNote(trip, a);
      if (shut) found.push(`${a.name}: ${shut}`);
    }
    const timed = items.filter((a) => a.time);
    for (let i = 1; i < timed.length; i++) {
      if (minutes(timed[i].time) - minutes(timed[i - 1].time) < 30) {
        found.push(tr('{day}: "{first}" and "{second}" are less than 30 minutes apart.', { day: label, first: timed[i - 1].name, second: timed[i].name }));
      }
    }
  }
  if (trip.end > trip.start && planned && !trip.bookings.some((b) => b.type === 'hotel')) found.push(tr('No place to stay saved in Bookings.'));
  if (passportWarning(trip)) found.push(passportWarning(trip));
  if (trip.budget > 0 && budgetSummary(trip).left < 0) found.push(tr('You are over budget.'));
  const unpacked = trip.packing.filter((i) => !i.done).length;
  if (unpacked && daysBetween(now, trip.start) >= 0 && daysBetween(now, trip.start) <= 2) {
    found.push(unpacked === 1 ? tr('1 item is still to pack.') : tr('{count} items are still to pack.', { count: digits(unpacked) }));
  }
  return found;
}

// Many countries want a passport to stay valid for months after you leave.
export function passportWarning(trip) {
  const expiry = readDate(trip.passport);
  if (!expiry) return null;
  if (expiry < trip.end) return tr('Your passport expires before the trip ends.');
  if (daysBetween(trip.end, expiry) < 183) return tr('Your passport expires within 6 months of the trip. Check the entry rules.');
  return null;
}

export function convert(amount, rate) {
  const a = parseMoney(amount);
  const r = Number(String(rate).trim().replace(',', '.'));
  return a === null || !(r > 0) ? null : Math.round(a * r);
}

export const journalDays = (trip) =>
  [...new Set([...tripDays(trip), ...trip.journal.filter((j) => j.note || j.photos.length).map((j) => j.id)])].sort();

export const usedPhotos = (trips) => new Set(trips.flatMap((t) => [
  ...t.journal.flatMap((j) => j.photos),
  ...t.activities.flatMap((a) => a.menuPhotos || []),
]));

export const hasMenu = (a) => Boolean(a.menu || a.menuLink || a.menuPhotos?.length);

// Only web addresses are ever opened; "cafe.com/menu" gets https:// in front.
export function webLink(text) {
  const link = (text || '').trim();
  if (!link || /\s/.test(link)) return null;
  if (/^https?:\/\//i.test(link)) return link;
  return /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(link) ? `https://${link}` : null;
}

export function recapText(trip) {
  const spent = budgetSummary(trip).spent;
  const lines = [`${trip.destination} · ${dateRange(trip.start, trip.end)}`,
    tr('{days} days · {plans} plans', { days: digits(daysBetween(trip.start, trip.end) + 1), plans: digits(trip.activities.length) })
      + (spent ? ` · ${tr('{amount} spent', { amount: formatMoney(spent, trip.currency) })}` : '')];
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

// Expenses with no payer yet, usually added before the friends were. "Don't split" ones are left alone.
export const unsplitExpenses = (trip) => trip.expenses.filter((e) => !e.paidBy && !e.noSplit);

export const splitAll = (trip, payer) => ({
  ...trip,
  expenses: trip.expenses.map((e) => (!e.paidBy && !e.noSplit ? { ...e, paidBy: payer, sharedBy: [...trip.people] } : e)),
});

// What each person paid, what their part comes to, and the difference.
export function personTotals(trip) {
  const net = balances(trip);
  return trip.people.map((name) => {
    const paid = trip.expenses
      .filter((e) => e.paidBy === name && (e.sharedBy || []).some((p) => trip.people.includes(p)))
      .reduce((sum, e) => sum + e.cents, 0);
    return { name, paid, share: paid - net[name], balance: net[name] };
  });
}
