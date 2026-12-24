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
