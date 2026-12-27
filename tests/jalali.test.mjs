import test from 'node:test';
import assert from 'node:assert/strict';
import { fromShamsi, isLeapYear, monthLength, toShamsi } from '../src/jalali.js';

test('every day from 1990 to 2070 matches the system Persian calendar', () => {
  const system = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  let checked = 0;
  for (let time = Date.UTC(1990, 0, 1); time <= Date.UTC(2070, 11, 31); time += 86400000) {
    const iso = new Date(time).toISOString().slice(0, 10);
    const parts = Object.fromEntries(system.formatToParts(time).map((p) => [p.type, p.value]));
    const mine = toShamsi(iso);
    assert.deepEqual(mine, { year: +parts.year, month: +parts.month, day: +parts.day }, iso);
    assert.equal(fromShamsi(mine.year, mine.month, mine.day), iso);
    checked++;
  }
  assert.ok(checked > 29000);
});

test('new year and leap years', () => {
  assert.equal(fromShamsi(1405, 1, 1), '2026-03-21');
  assert.deepEqual(toShamsi('2026-12-27'), { year: 1405, month: 10, day: 6 });
  assert.ok(isLeapYear(1403) && !isLeapYear(1404));
  assert.equal(monthLength(1404, 12), 29);
  assert.equal(fromShamsi(1404, 12, 30), null);
  assert.equal(fromShamsi(1405, 13, 1), null);
});
