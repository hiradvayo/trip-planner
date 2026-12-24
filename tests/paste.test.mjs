import test from 'node:test';
import assert from 'node:assert/strict';
import { findCode, findDate, findTime, parseBooking } from '../src/paste.js';

test('dates and times', () => {
  for (const text of ['on 2027-06-15', '15 June 2027', 'Tue, Jun 15, 2027', '15th Jun 2027', '15/06/2027', '06/15/2027']) {
    assert.equal(findDate(text), '2027-06-15', text);
  }
  assert.equal(findDate('03/04/2027'), null);
  assert.equal(findDate('31 Feb 2027'), null);
  assert.equal(findTime('Departs 8:40 PM'), '20:40');
  assert.equal(findTime('12:05 am'), '00:05');
  assert.equal(findTime('no time'), '');
});

test('codes', () => {
  assert.equal(findCode('Booking reference: XK7P2Q'), 'XK7P2Q');
  assert.equal(findCode('Your confirmation number is 4821-99310'), '4821-99310');
  assert.equal(findCode('Thank you for your booking with us'), '');
});

test('a whole confirmation', () => {
  const flight = parseBooking('Your trip to Rome\nFlight AZ 204\n15 Jun 2027 at 08:40\nPNR: QWE123', ['2027-06-15']);
  assert.deepEqual(flight, { type: 'flight', title: 'Flight AZ204', code: 'QWE123', address: '', when: '2027-06-15 08:40', day: '2027-06-15' });
  const hotel = parseBooking('Hotel Artemide\nCheck-in: June 15, 2027\nAddress: Via Nazionale 22\nConfirmation: HX99821');
  assert.deepEqual([hotel.type, hotel.title, hotel.address, hotel.code, hotel.day], ['hotel', 'Hotel Artemide', 'Via Nazionale 22', 'HX99821', '']);
});

test('ordinary words are not flight numbers', () => {
  assert.equal(parseBooking('Your flight on 15 June 2027').title, 'Your flight on 15 June 2027');
  assert.equal(parseBooking('Flight to Rome\nFlight AZ204').title, 'Flight AZ204');
});
