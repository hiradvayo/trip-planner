import test from 'node:test';
import assert from 'node:assert/strict';
import * as t from '../src/trips.js';

const trip = () => t.newTrip({ destination: 'Rome', start: '2027-02-27', end: '2027-03-01' });

test('dates and calendar', () => {
  assert.equal(t.parseDate('2027-02-31'), null);
  assert.deepEqual(t.tripDays(trip()), ['2027-02-27', '2027-02-28', '2027-03-01']);
  const grid = t.monthGrid(2027, 2); // March 2027 starts on a Monday
  assert.equal(grid[0], '2027-03-01');
  assert.equal(grid.length, 31);
  assert.equal(t.dateRange('2027-02-27', '2027-03-01'), '27 Feb – 1 Mar 2027');
});

test('trip validation and status', () => {
  const ok = { destination: 'Rome', start: '2027-01-01', end: '' };
  assert.equal(t.tripError(ok), null);
  assert.match(t.tripError({ ...ok, destination: ' ' }), /destination/);
  assert.match(t.tripError({ ...ok, start: '' }), /dates/);
  assert.match(t.tripError({ ...ok, end: '2028-01-01' }), /at most/);
  assert.equal(t.tripStatus(trip(), '2027-02-26').label, 'Tomorrow');
  assert.equal(t.tripStatus(trip(), '2027-02-28').label, 'Day 2 of your trip');
  assert.ok(t.tripStatus(trip(), '2027-03-02').past);
});

test('activities are ordered and survive a date change', () => {
  const x = trip();
  x.activities = [{ day: '2027-03-01', time: '', name: 'walk' }, { day: '2027-03-01', time: '09:00', name: 'museum' }];
  assert.deepEqual(t.activitiesOn(x, '2027-03-01').map((a) => a.name), ['museum', 'walk']);
  assert.ok(t.tripDays({ ...x, end: '2027-02-27' }).includes('2027-03-01'));
});

test('time and money', () => {
  assert.equal(t.formatTimeInput('930'), '9:30');
  assert.equal(t.parseTime('9:30'), '09:30');
  assert.equal(t.parseTime('25:00'), null);
  assert.equal(t.parseMoney('45,5'), 4550);
  assert.equal(t.parseMoney('-1'), null);
  assert.equal(t.formatMoney(123450, '$'), '$1,234.50');
  assert.equal(t.formatMoney(-500, 'CHF'), '-CHF 5');
  const x = { ...trip(), budget: 1000, expenses: [{ cents: 10, type: 'food' }, { cents: 1020, type: 'stay' }] };
  assert.equal(t.budgetSummary(x).left, -30);
  assert.deepEqual(t.budgetSummary(x).byType.map((b) => b.id), ['stay', 'food']);
});

test('older saved trips still load', () => {
  const old = t.normalize({ id: '1', destination: 'Rome', expenses: [{ id: 'e', cents: 5 }] });
  assert.equal(old.currency, '$');
  assert.equal(old.expenses[0].type, 'other');
  assert.deepEqual(old.packing, []);
});

test('map links and shared text', () => {
  assert.match(t.mapUrl('Trevi Fountain', 'Rome', 'ios'), /^https:\/\/maps\.apple\.com\/\?q=Trevi%20Fountain%2C%20Rome$/);
  assert.match(t.mapUrl('A&B', 'Rome', 'android'), /google\.com.*A%26B/);
  const x = trip();
  x.activities = [{ day: '2027-02-28', time: '09:00', name: 'Museum', place: 'Centre' }];
  x.bookings = [{ id: 'b', code: 'SECRET1' }];
  assert.match(t.shareText(x), /Sun 28 Feb\n• 09:00 Museum \(Centre\)/);
  assert.doesNotMatch(t.shareText(x), /SECRET1/);
});

test('backup and restore', () => {
  const x = trip();
  assert.deepEqual(t.readBackup(t.makeBackup([x])), [x]);
  assert.throws(() => t.readBackup('hello'));
  assert.throws(() => t.readBackup('{"trips": []}'));
  assert.throws(() => t.readBackup(t.makeBackup([{ ...x, start: 'soon' }])));
  assert.throws(() => t.readBackup(t.makeBackup([{ ...x, packing: 5 }])));
  const other = { ...trip(), id: 'other' };
  const merged = t.mergeTrips([x, other], [{ ...x, destination: 'Milan' }]);
  assert.deepEqual(merged.map((m) => m.destination), ['Milan', 'Rome']);
});

test('reminders', () => {
  const x = { ...trip(), remind: true, activities: [{ day: '2027-02-28', time: '00:30', name: 'Night train' }] };
  const plan = t.reminderPlan([x], new Date(2027, 0, 1));
  assert.deepEqual(plan.map((r) => [r.date.getDate(), r.date.getHours(), r.date.getMinutes()]), [[26, 18, 0], [27, 23, 30]]);
  assert.equal(t.reminderPlan([x], new Date(2027, 5, 1)).length, 0);
  assert.equal(t.reminderPlan([{ ...x, remind: false }], new Date(2027, 0, 1)).length, 0);
});

test('travel day plan', () => {
  const x = trip();
  const day = '2027-02-28';
  x.activities = ['09:00', '12:00', '15:30', ''].map((time, i) => ({ id: `${i}`, day, time, name: `a${i}` }));
  const names = (list) => list.map((a) => a.name);
  const noon = t.dayPlan(x, day, '12:30');
  assert.equal(noon.next.name, 'a2');
  assert.equal(noon.wait, 'In 3 h');
  assert.equal(noon.current.name, 'a1');
  assert.deepEqual([names(noon.earlier), names(noon.later), names(noon.anytime)], [['a0'], [], ['a3']]);
  assert.equal(t.dayPlan(x, day, '12:00').wait, 'Now');
  assert.equal(t.dayPlan(x, day, '23:00').next, null);
  const preview = t.dayPlan(x, day, null);
  assert.deepEqual([preview.next.name, preview.wait, names(preview.later)], ['a0', null, ['a1', 'a2']]);
  assert.equal(t.waitLabel(25), 'In 25 min');
  assert.equal(t.waitLabel(130), 'In 2 h 10 min');
});

test('bookings for a day', () => {
  const x = trip();
  x.bookings = [{ id: 'f', type: 'flight', day: '2027-02-27' }, { id: 'h', type: 'hotel', day: '2027-02-27' }, { id: 'o', type: 'other' }];
  assert.deepEqual(t.bookingsFor(x, '2027-02-28').map((b) => b.id), ['h', 'o']);
});

test('splitting costs', () => {
  const x = trip();
  x.people = ['Me', 'Ana', 'Ben'];
  x.expenses = [
    { id: '1', cents: 1000, paidBy: 'Me', sharedBy: ['Me', 'Ana', 'Ben'] },
    { id: '2', cents: 300, paidBy: 'Ana', sharedBy: ['Ben'] },
    { id: '3', cents: 999 },
  ];
  assert.deepEqual(t.balances(x), { Me: 666, Ana: -33, Ben: -633 });
  assert.deepEqual(t.settlements(x), [{ from: 'Ben', to: 'Me', cents: 633 }, { from: 'Ana', to: 'Me', cents: 33 }]);
  assert.ok(t.personInUse(x, 'Ben'));
});

test('trip check', () => {
  const x = trip();
  assert.deepEqual(t.checkTrip(x, '2027-01-01'), []);
  x.activities = [{ day: '2027-02-27', time: '10:00', name: 'A' }, { day: '2027-02-27', time: '10:15', name: 'B' }];
  x.packing = [{ done: false }];
  const found = t.checkTrip(x, '2027-02-26').join('\n');
  for (const part of ['less than 30', 'nothing planned', 'place to stay', 'still to pack']) assert.match(found, new RegExp(part));
  assert.deepEqual(t.checkTrip(x, '2027-04-01'), []);
});

test('passport and currency', () => {
  const x = trip();
  assert.equal(t.passportWarning(x), null);
  assert.match(t.passportWarning({ ...x, passport: '2027-02-28' }), /before the trip ends/);
  assert.match(t.passportWarning({ ...x, passport: '2027-05-01' }), /6 months/);
  assert.equal(t.passportWarning({ ...x, passport: '2030-01-01' }), null);
  assert.equal(t.convert('10', '1,5'), 1500);
  assert.equal(t.convert('10', ''), null);
});

test('journal recap and safe backups', () => {
  const x = trip();
  x.journal = [{ id: '2027-02-28', note: 'Best gelato', photos: ['abc123.jpg'] }];
  assert.match(t.recapText(x), /Sun 28 Feb\nBest gelato/);
  assert.deepEqual([...t.usedPhotos([x])], ['abc123.jpg']);
  assert.equal(t.readBackup(t.makeBackup([x])).length, 1);
  assert.throws(() => t.readBackup(t.makeBackup([{ ...x, journal: [{ id: '2027-02-28', note: '', photos: ['../x.jpg'] }] }])));
});

test('calendar states are always true or false (Android crashes otherwise)', () => {
  for (const [start, end] of [['', ''], ['2027-01-02', ''], ['2027-01-02', '2027-01-05']]) {
    const state = t.dayState('2027-01-03', start, end);
    assert.equal(typeof state.edge, 'boolean');
    assert.equal(typeof state.inside, 'boolean');
  }
});

test('nothing disappears when trip dates change', () => {
  const x = trip();
  x.bookings = [{ id: 'f', type: 'flight', day: '2027-05-01' }];
  x.journal = [{ id: '2027-05-01', note: 'kept', photos: [] }, { id: '2027-06-01', note: '', photos: [] }];
  assert.equal(t.bookingsFor(x, '2027-02-27').length, 1);
  assert.equal(t.journalDays(x).at(-1), '2027-05-01');
});

test('damaged backups are refused', () => {
  for (const bad of [
    { expenses: [{ id: 'e', name: 'x', cents: 'ten' }] },
    { packing: [{ id: 'p' }] },
    { activities: [{ id: 'a', day: '2027-02-27', name: 'x', time: 9 }] },
    { bookings: [{ id: 'b' }] },
    { currency: 5 },
  ]) {
    assert.throws(() => t.readBackup(t.makeBackup([{ ...trip(), ...bad }])), JSON.stringify(bad));
  }
});

test('toman and rial, with their large amounts', () => {
  assert.ok(['Toman', 'Rial'].every((c) => t.CURRENCIES.includes(c)));
  assert.equal(t.formatMoney(150000000000, 'Toman'), '1,500,000,000 Toman');
  assert.equal(t.formatMoney(-500, 'Rial'), '-5 Rial');
  assert.equal(t.parseMoney('25000000000'), 2500000000000);
  assert.equal(t.parseMoney('1000000000000'), null);
});

test('expenses added before the friends can be split afterwards', () => {
  const x = trip();
  x.people = ['Me', 'Ana'];
  x.expenses = [{ id: '1', cents: 900 }, { id: '2', cents: 100, noSplit: true }];
  assert.equal(t.unsplitExpenses(x).length, 1);
  const done = t.splitAll(x, 'Me');
  assert.equal(t.unsplitExpenses(done).length, 0);
  assert.deepEqual(t.settlements(done), [{ from: 'Ana', to: 'Me', cents: 450 }]);
  assert.deepEqual(t.personTotals(done), [
    { name: 'Me', paid: 900, share: 450, balance: 450 },
    { name: 'Ana', paid: 0, share: 450, balance: -450 },
  ]);
});

test('restaurant menus', () => {
  const x = trip();
  x.activities = [{ id: 'a', day: '2027-02-27', name: 'Dinner', type: 'food', menuPhotos: ['abc1.jpg'] }];
  assert.ok(t.usedPhotos([x]).has('abc1.jpg'), 'menu photos must survive the cleanup');
  assert.ok(t.hasMenu(x.activities[0]));
  assert.equal(t.webLink('cafe.com/menu'), 'https://cafe.com/menu');
  assert.equal(t.webLink('https://a.ir/m'), 'https://a.ir/m');
  assert.equal(t.webLink('javascript:alert(1)'), null);
  assert.equal(t.webLink('ask the waiter'), null);
  assert.equal(t.readBackup(t.makeBackup([x])).length, 1);
  assert.throws(() => t.readBackup(t.makeBackup([{ ...x, activities: [{ ...x.activities[0], menuPhotos: ['../x.jpg'] }] }])));
});

test('place descriptions', async () => {
  const wiki = await import('../src/wiki.js');
  const found = wiki.readResults({ query: { pages: [
    { index: 2, title: 'Second', extract: 'b' }, { index: 1, title: 'Colosseum', extract: ' a ' }, { index: 3, title: 'Empty', extract: '' },
  ] } }, 'en');
  assert.deepEqual(found.map((f) => [f.title, f.text]), [['Colosseum', 'a'], ['Second', 'b']]);
  assert.deepEqual(wiki.readResults({}, 'en'), []);
  assert.match(wiki.searchUrl('A&B Rome', 'en'), /gsrsearch=A%26B%20Rome/);
  assert.equal(wiki.articleUrl({ title: 'Roman Forum', lang: 'evil.com/' }), 'https://en.wikipedia.org/wiki/Roman_Forum');
  const x = trip();
  x.activities = [{ id: 'a', day: '2027-02-27', name: 'x', info: { title: 't', text: 'x', lang: 'evil.com/' } }];
  assert.throws(() => t.readBackup(t.makeBackup([x])));
});

test('every text has a Persian translation with the same blanks', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const { FA } = await import('../src/fa.js');
  const guide = await import('../src/guide.js');
  const root = new URL('../', import.meta.url);
  const files = ['App.js', ...readdirSync(new URL('src', root), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `src/${f}`)];
  const keys = new Set([
    ...[...t.ACTIVITY_TYPES, ...t.EXPENSE_TYPES, ...t.BOOKING_TYPES, ...(await import('../src/places.js')).PLACE_TYPES].map((o) => o.label),
    ...t.SUGGESTIONS, ...(await import('../src/weather.js')).WEATHER_ITEMS, ...guide.COUNTRIES.map(([name]) => name),
    'Thunderstorms', 'Snow', 'Rain', 'Fog', 'Cloudy', 'Partly sunny', 'Sunny', ...Object.keys(guide.PHRASES),
    'Itinerary', 'Explore', 'Budget', 'Packing', 'Bookings', 'Journal', 'Toman', 'Rial', 'police', 'ambulance', 'ambulance and fire', 'or',
  ]);
  for (const file of files) {
    for (const m of readFileSync(new URL(file, root), 'utf8').matchAll(/\btr\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g)) {
      keys.add((m[1] ?? m[2]).replace(/\\(.)/g, '$1'));
    }
  }
  const blanks = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  assert.deepEqual([...keys].filter((k) => !FA[k]), []);
  assert.deepEqual([...keys].filter((k) => blanks(k) !== blanks(FA[k])), []);
  for (const list of Object.values(guide.PHRASES)) assert.equal(list.length, guide.PHRASES.English.length);
});

test('Persian dates, numbers and typing', async () => {
  const { setLanguage, tr } = await import('../src/i18n.js');
  setLanguage('fa');
  try {
    assert.equal(t.shortDate('2027-01-08'), '۱۸ دی');
    assert.equal(t.formatMoney(185000000000, 'Toman'), '۱,۸۵۰,۰۰۰,۰۰۰ تومان');
    assert.equal(t.parseMoney('۱۲۳۴٫۵'), 123450);
    assert.equal(t.parseMoney('۱٬۵۰۰'), 150000);
    assert.equal(t.formatTimeInput('۱۴۳۰'), '14:30');
    assert.equal(t.tripStatus(trip(), '2027-02-26').label, 'فردا');
    assert.equal(tr('Open {name}', { name: 'Rome' }), 'باز کردن \u2068Rome\u2069');
    assert.equal(t.dateRange('2027-03-19', '2027-03-23'), '۲۸ اسفند – ۳ فروردین ۱۴۰۶');
    const dey = t.monthGrid(1405, 9, 6); // Dey 1405 starts on Tuesday 22 December 2026
    assert.equal(dey[3], '2026-12-22');
    assert.equal(dey.filter(Boolean).length, 30);
    assert.deepEqual(t.shiftMonth({ year: 1405, month: 11 }, 1), { year: 1406, month: 0 });
    assert.equal(t.whenLabel('2027-01-08 14:00'), '۱۸ دی ۱۴۰۵، ۱۴:۰۰');
    assert.equal(t.whenLabel('tomorrow morning'), 'tomorrow morning');
  } finally {
    setLanguage('en');
  }
  assert.equal(t.shortDate('2027-01-08'), '8 Jan');
});

test('place text is tidied', async () => {
  const wiki = await import('../src/wiki.js');
  const found = wiki.readResults({ query: { pages: [
    { index: 1, title: 'Colosseum', extract: 'The Colosseum (Italian: Colosseo [x]; y) is old (r. 69 AD).' },
    { index: 2, title: 'Colosseum (disambiguation)', extract: 'z' },
  ] } }, 'en');
  assert.deepEqual(found.map((f) => f.text), ['The Colosseum is old (r. 69 AD).']);
});

test('Persian text comes from the matching article', async () => {
  const wiki = await import('../src/wiki.js');
  const english = [{ title: 'Colosseum', text: 'a', lang: 'en' }, { title: 'No twin', text: 'b', lang: 'en' }];
  const links = { query: { pages: [{ title: 'Colosseum', langlinks: [{ lang: 'fa', title: 'کولوسئوم' }] }, { title: 'No twin' }] } };
  const persian = { query: { pages: [{ title: 'کولوسئوم', extract: 'متن' }] } };
  assert.deepEqual(wiki.swapForPersian(english, links, persian).map((i) => [i.title, i.lang]), [['کولوسئوم', 'fa'], ['No twin', 'en']]);
});

test('typed Shamsi dates', async () => {
  const { findDate } = await import('../src/paste.js');
  assert.equal(t.readDate('1409/3/10'), '2030-05-31');
  assert.equal(t.readDate('۱۴۰۹-۰۳-۱۰'), '2030-05-31');
  assert.equal(t.readDate('2030-05-31'), '2030-05-31');
  assert.equal(t.readDate('1404/12/30'), null);
  assert.equal(t.readDate('31/05/2030'), null);
  assert.match(t.passportWarning({ ...trip(), passport: '1405/12/01' }), /before the trip ends/);
  assert.equal(findDate('تاریخ 1405/10/18 ساعت 14:00'), '2027-01-08');
  assert.equal(findDate('18 دی 1405'), '2027-01-08');
  assert.equal(t.whenLabel('2027-01-08 14:00'), '2027-01-08 14:00');
});

test('the chosen hotel survives a backup, and a broken one is refused', () => {
  const stay = { ...trip(), base: { name: 'Hotel', for: 'x', lat: 51.5, lon: -0.1 } };
  assert.deepEqual(t.readBackup(t.makeBackup([stay]))[0].base, stay.base);
  assert.throws(() => t.readBackup(t.makeBackup([{ ...stay, base: { name: 'Hotel', for: 'x', lat: 'north' } }])));
});

test('directions start at the chosen hotel, then a booked one', () => {
  const x = { ...trip(), destination: 'London', bookings: [] };
  assert.equal(t.hotelOf(x), null);
  x.bookings = [{ id: 'f', type: 'flight', title: 'Flight' }, { id: 'h', type: 'hotel', title: 'Grand' }];
  assert.deepEqual(t.hotelOf(x), { name: 'Grand', point: 'Grand, London', query: 'Grand' });
  x.bookings[1].address = '1 Example Road';
  assert.equal(t.hotelOf(x).point, '1 Example Road');
  x.base = { name: 'Ritz', for: 'London', lat: 51.5, lon: -0.14 };
  assert.deepEqual(t.hotelOf(x), { name: 'Ritz', point: '51.5,-0.14' });
  x.base.for = 'Paris';
  assert.equal(t.hotelOf(x).name, 'Grand');
});

test('a day route visits the planned places in time order', () => {
  const day = '2027-02-27';
  const x = { ...trip(), activities: [
    { id: '1', day, time: '15:00', name: 'b', place: 'Tate', type: 'sight' },
    { id: '2', day, time: '09:00', name: 'a', place: 'Big Ben', type: 'sight' },
    { id: '3', day, time: '', name: 'no place', place: '', type: 'food' },
    { id: '4', day, time: '08:00', name: 'sleep', place: 'Hotel', type: 'stay' },
  ] };
  const stops = t.dayStops(x, day).map((a) => a.place);
  assert.deepEqual(stops, ['Big Ben', 'Tate']);
  const url = new URL(t.routeUrl('51.5,-0.14', stops, 'London', 'walking'));
  assert.equal(url.searchParams.get('origin'), '51.5,-0.14');
  assert.equal(url.searchParams.get('destination'), 'Tate, London');
  assert.equal(url.searchParams.get('waypoints'), 'Big Ben, London');
  assert.equal(url.searchParams.get('travelmode'), 'walking');
  const one = new URL(t.routeUrl('A', ['B & C'], 'London'));
  assert.equal(one.searchParams.get('destination'), 'B & C, London');
  assert.equal(one.searchParams.has('waypoints'), false);
  const many = new URL(t.routeUrl('A', Array.from({ length: 14 }, (_, n) => `P${n}`), 'X'));
  assert.equal(many.searchParams.get('waypoints').split('|').length, 9);
  assert.equal(many.searchParams.get('destination'), 'P9, X');
});

test('the way back starts from wherever you are', () => {
  const url = new URL(t.directionsTo('51.5,-0.14'));
  assert.equal(url.searchParams.get('destination'), '51.5,-0.14');
  assert.equal(url.searchParams.has('origin'), false);
});

test('looked up positions are saved, survive a backup, and drop when the place changes', () => {
  const day = '2027-02-27';
  const x = { ...trip(), destination: 'London', bookings: [], activities: [{ id: 'a', day, name: 'x', place: 'Tate', type: 'sight' }] };
  const geo = { for: t.geoKey('Tate', 'London'), lat: 51.5, lon: -0.1, hours: '24/7' };
  const saved = t.withGeo(x, { geos: { a: geo }, center: { for: 'London', lat: 51.5, lon: -0.12 }, missing: [] });
  assert.deepEqual(t.geoOf(saved.activities[0], 'London'), geo);
  assert.equal(t.geoOf({ ...saved.activities[0], place: 'Big Ben' }, 'London'), null);
  assert.equal(t.geoOf(saved.activities[0], 'Paris'), null);
  assert.deepEqual(t.readBackup(t.makeBackup([saved]))[0].activities[0].geo, geo);
  assert.throws(() => t.readBackup(t.makeBackup([{ ...saved, hotelGeo: { for: 'h', lat: 'x', lon: 0 } }])));
  assert.equal(t.hotelSpot(saved), null);
  const booked = { ...saved, bookings: [{ id: 'h', type: 'hotel', title: 'Grand' }], hotelGeo: { for: 'Grand, London', lat: 1, lon: 2 } };
  assert.deepEqual(t.hotelSpot(booked), { lat: 1, lon: 2 });
});

test('closed places are pointed out, unknown hours are not', () => {
  const day = '2027-01-04'; // a Monday
  const make = (hours, time = '') => ({ id: 'a', day, time, name: 'Museum', place: 'M', type: 'sight', geo: { for: 'M|x', lat: 1, lon: 1, hours } });
  const x = { ...trip(), destination: 'x', start: day, end: day, activities: [make('Mo off')] };
  assert.match(t.closedNote(x, x.activities[0]), /closed on Mon 4 Jan/);
  assert.match(t.closedNote(x, make('Mo-Su 10:00-18:00', '09:00')), /closed at 09:00 \(open 10:00–18:00\)/);
  assert.equal(t.closedNote(x, make('Mo-Su 10:00-18:00', '11:00')), null);
  assert.equal(t.closedNote(x, make('by appointment')), null);
  assert.ok(t.checkTrip(x, '2027-01-01').some((line) => line.startsWith('Museum:')));
});

test('the forecast is read, saved and turned into packing ideas', async () => {
  const w = await import('../src/weather.js');
  const days = w.readWeather({ daily: {
    time: ['2027-02-27', '2027-02-28', '2027-03-01'], weather_code: [61, 0, 0],
    temperature_2m_max: [8.4, 27, null], temperature_2m_min: [3.2, 15, null], precipitation_probability_max: [80, 0, 0],
  } });
  assert.deepEqual(days['2027-02-27'], { code: 61, max: 8, min: 3, rain: 80 });
  assert.equal(days['2027-03-01'], undefined);
  const x = { ...trip(), destination: 'x', start: '2027-02-27', end: '2027-02-28', weather: { for: 'x', at: '2027-02-20', days } };
  assert.deepEqual(w.weatherTips(x), ['Umbrella', 'Rain jacket', 'Warm coat', 'Gloves', 'Hat', 'Sunscreen']);
  assert.deepEqual(w.weatherTips({ ...x, destination: 'y' }), []);
  assert.equal(w.weatherOf(x, '2027-02-28').max, 27);
  assert.deepEqual(t.readBackup(t.makeBackup([x]))[0].weather, x.weather);
  assert.equal(w.weatherKind(71).label, 'Snow');
  assert.match(w.weatherUrl({ lat: 51.50744, lon: -0.12776 }), /latitude=51\.51&longitude=-0\.13/);
});

test('a shared trip keeps private things at home and comes back together', () => {
  const sender = t.newTrip({ destination: 'Rome', start: '2027-02-27', end: '2027-03-02', passport: '2030-01-01', remind: true,
    people: ['Me', 'Sara'], journal: [{ id: '2027-02-27', note: 'private', photos: [] }],
    activities: [{ id: 'a', day: '2027-02-27', name: 'x', menuPhotos: ['abc.jpg'] }],
    bookings: [{ id: 'h', type: 'hotel', title: 'H', code: 'SECRET' }],
    expenses: [{ id: 'e', name: 'Hotel', cents: 1000, paidBy: 'Me', sharedBy: ['Me', 'Sara'] }] });
  const file = t.makeBackup([t.sharedCopy(sender, 'Kim')]);
  assert.ok(!/SECRET|private|2030-01-01|abc\.jpg/.test(file));
  assert.ok(t.makeBackup([t.sharedCopy(sender, 'Kim', { codes: true })]).includes('SECRET'));

  // the friend has not seen this trip before, then says they are Sara
  const [friend] = t.mergeTrips([], t.readBackup(file));
  assert.deepEqual(friend.people, ['Kim', 'Sara']);
  assert.equal(friend.shared, undefined);
  const mine = { ...t.renamePerson(friend, 'Sara', 'Me'), myName: 'Sara' };
  assert.deepEqual(t.settlements(mine), [{ from: 'Me', to: 'Kim', cents: 500 }]);

  // the friend sends an update back: the sender keeps the journal, codes and photos, and is "Me" again
  const changed = { ...mine, activities: [...mine.activities, { id: 'b', day: '2027-02-28', name: 'new' }] };
  const back = t.readBackup(t.makeBackup([t.sharedCopy(changed, 'Sara')]));
  const [updated] = t.mergeTrips([{ ...sender, myName: 'Kim' }], back);
  assert.equal(updated.activities.length, 2);
  assert.deepEqual(updated.people, ['Me', 'Sara']);
  assert.equal(updated.journal[0].note, 'private');
  assert.equal(updated.bookings[0].code, 'SECRET');
  assert.equal(updated.passport, '2030-01-01');
  assert.deepEqual(updated.activities[0].menuPhotos, ['abc.jpg']);
  assert.equal(t.tripFileName({ destination: ' São Paulo! ' }), 'trip-são-paulo.json');
  assert.equal(t.tripFileName({ destination: 'شیراز' }), 'trip-شیراز.json');
});

test('the chosen city belongs to its destination and survives a backup', () => {
  const x = { ...trip(), destination: 'Egypt', city: { for: 'Egypt', name: 'Luxor', lat: 25.7, lon: 32.6 } };
  assert.equal(t.cityOf(x).name, 'Luxor');
  assert.equal(t.cityOf({ ...x, destination: 'Italy' }), null);
  assert.equal(t.readBackup(t.makeBackup([x]))[0].city.name, 'Luxor');
  assert.throws(() => t.readBackup(t.makeBackup([{ ...x, city: { for: 'Egypt', lat: 1, lon: 1 } }])));
});
