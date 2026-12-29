import test from 'node:test';
import assert from 'node:assert/strict';
import { openRanges, openState } from '../src/hours.js';
import { planDay, simulate, toTime, travel } from '../src/planner.js';

const MONDAY = '2027-01-04';
const TUESDAY = '2027-01-05';

test('common opening hours are understood', () => {
  assert.deepEqual(openRanges('Tu-Su 10:00-18:00; Mo off', MONDAY), []);
  assert.deepEqual(openRanges('Tu-Su 10:00-18:00; Mo off', TUESDAY), [[600, 1080]]);
  assert.deepEqual(openRanges('Mo-Fr 09:00-12:00,14:00-18:00', TUESDAY), [[540, 720], [840, 1080]]);
  assert.deepEqual(openRanges('Sa-Su 10:00-17:00', TUESDAY), []);
  assert.deepEqual(openRanges('24/7', MONDAY), [[0, 1440]]);
  assert.deepEqual(openRanges('Mo-Su,PH 18:00-02:00', MONDAY), [[1080, 1560]]);
  assert.deepEqual(openRanges('Mo-Su 09:30-19:30; Jan 01 off; PH off', '2027-01-01'), []);
  assert.deepEqual(openRanges('Mo-Su 09:30-19:30; Dec 24,31 09:30-14:00', '2026-12-31'), [[570, 840]]);
  assert.deepEqual(openRanges('10:00+', MONDAY), [[600, 1440]]);
});

test('anything unclear is unknown, never a warning', () => {
  for (const text of ['', 'Apr-Sep 10:00-18:00', 'Mo-Fr 09:00-18:00, Sa 10:00-14:00', 'sunrise-sunset', 'Mo-Fr "by appointment"', 'week 1-10 Mo 10:00-12:00']) {
    assert.equal(openState(text, MONDAY, '12:00').state, 'unknown', text);
  }
  assert.equal(openState('Mo-Su 10:00-18:00', MONDAY, '09:00').state, 'closed-time');
  assert.equal(openState('Mo-Su 10:00-18:00', MONDAY, '10:00').state, 'open');
  assert.equal(openState('Mo off', MONDAY, '').state, 'closed-day');
});

const hotel = { lat: 51.5, lon: -0.14 };
const at = (id, east, extra = {}) => ({ id, lat: 51.5, lon: -0.14 + east, type: 'sight', time: '', ...extra });
const names = (plan) => plan.stops.map((s) => s.item.id).join('');
const options = { origin: hotel, dayStart: 9 * 60, date: TUESDAY };

test('a zig-zag day is put in walking order', () => {
  const items = [at('c', 0.03), at('a', 0.01), at('d', 0.04), at('b', 0.02)];
  const { current, best, reordered } = planDay(items, options);
  assert.ok(reordered);
  assert.ok(['abcd', 'dcba'].includes(names(best)), names(best));
  assert.ok(best.travelling < current.travelling);
  assert.equal(toTime(best.stops[0].start % 5), '00:00');
});

test('booked times stay, meals land at meal times, a good day is left alone', () => {
  const dinner = at('x', 0.001, { type: 'food', time: '19:30', fixed: true });
  const { best } = planDay([at('a', 0.01), at('l', 0.011, { type: 'food' }), at('b', 0.012), dinner], options);
  const byId = Object.fromEntries(best.stops.map((s) => [s.item.id, s.start]));
  assert.equal(byId.x, 19 * 60 + 30);
  assert.ok(byId.l >= 12 * 60 && byId.l <= 14 * 60, toTime(byId.l));
  assert.equal(planDay([at('a', 0.01), at('b', 0.02)], options).reordered, false);
});

test('opening hours change the order and a tight booking is reported', () => {
  const items = [at('late', 0.01, { hours: 'Mo-Su 14:00-18:00' }), at('early', 0.012, { hours: 'Mo-Su 09:00-11:00' })];
  const { best } = planDay(items, options);
  assert.equal(names(best), 'earlylate');
  assert.ok(best.stops.every((s) => !s.closed));
  const tight = simulate([at('a', 0.01, { time: '10:00', fixed: true }), at('b', 0.2, { time: '10:15', fixed: true })], options);
  assert.ok(tight.late > 0);
  assert.equal(simulate([at('m', 0.01, { hours: 'Mo off' })], { ...options, date: MONDAY }).stops[0].closed, true);
});

test('long hops are a ride, and long days still finish quickly', () => {
  assert.equal(travel(hotel, at('a', 0.01)).mode, 'walk');
  assert.equal(travel(hotel, at('b', 0.2)).mode, 'ride');
  const many = Array.from({ length: 14 }, (_, i) => at(`p${i}`, ((i * 7) % 14) / 200));
  const started = Date.now();
  const { current, best } = planDay(many, options);
  assert.ok(best.cost <= current.cost);
  assert.ok(Date.now() - started < 3000);
});
