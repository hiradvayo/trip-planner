import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../src/places.js';

const center = { lat: 29.6, lon: 52.53 };
const node = (id, tags, lat = 29.601, lon = 52.531) => ({ type: 'node', id, lat, lon, tags });

test('well known places come first, chains and duplicates do not crowd them out', () => {
  const data = { elements: [
    node(1, { name: 'Small place' }),
    node(2, { name: 'Chain', brand: 'Chain', website: 'x' }),
    { type: 'way', id: 3, center: { lat: 29.61, lon: 52.54 }, tags: { name: 'ارگ', 'name:en': 'The Citadel', wikipedia: 'en:x', wikidata: 'Q1' } },
    node(4, { name: 'ارگ', 'name:en': 'The Citadel' }),
    node(5, { amenity: 'cafe' }),
    node(6, { name: 'Plaque', historic: 'memorial', wikidata: 'Q2' }),
  ] };
  const list = p.readPlaces(data, center, 'en');
  assert.deepEqual(list.map((x) => x.name), ['The Citadel', 'Small place', 'Chain']);
  assert.equal(list[0].localName, 'ارگ');
  assert.equal(list[0].id, 'way/3');
  assert.equal(p.readPlaces(data, center, 'fa')[0].name, 'ارگ');
  assert.deepEqual(p.readPlaces(null, center, 'en'), []);
});

test('queries, distances and privacy', () => {
  const query = p.placesQuery(p.PLACE_TYPES.find((type) => type.id === 'sight'), center);
  assert.match(query, /nwr\["tourism"="attraction"\]\["name"\]\["wikidata"\]\(around:15000,29\.6,52\.53\)/);
  assert.match(query, /\(around:4000,29\.6,52\.53\);\);out tags center 250;$/);
  assert.ok(Math.abs(p.distanceKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }) - 111.2) < 0.2);
  assert.equal(p.distanceLabel(0.234), '230 m');
  assert.equal(p.distanceLabel(2.345), '2.3 km');
  assert.equal(p.roughly(29.6060218), 29.606);
  assert.equal(p.townOf({ village: 'Abyaneh', county: 'x' }), 'Abyaneh');
  assert.match(p.reviewsUrl({ name: 'A&B' }, 'Rome'), /google\.com.*A%26B%2C%20Rome/);
});

test('names and cuisines read cleanly', () => {
  const [place] = p.readPlaces({ elements: [node(1, { name: 'pan divino', 'name:en': 'Pan Divino', cuisine: 'italian;fine_dining' })] }, center, 'en');
  assert.equal(place.localName, '');
  assert.equal(place.cuisine, 'Italian, Fine dining');
});

test('hotels show their star class, and chains are not pushed down', () => {
  const hotel = (id, name, tags) => node(id, { name, tourism: 'hotel', ...tags });
  const list = p.readPlaces({ elements: [
    hotel(1, 'Plain', {}),
    hotel(2, 'Chain', { brand: 'Chain', stars: '4S', website: 'x' }),
    hotel(3, 'Odd', { stars: '9' }),
    node(4, { name: 'Cafe', stars: '3' }),
  ] }, center, 'en');
  assert.equal(list[0].name, 'Chain');
  assert.deepEqual(Object.fromEntries(list.map((x) => [x.name, x.stars])), { Chain: 4, Plain: 0, Odd: 0, Cafe: 0 });
});

test('a country asks for a city instead of searching its empty middle', () => {
  const egypt = p.spot({ addresstype: 'country', osm_type: 'relation', osm_id: 1473947, address: { country: 'Egypt' } }, 26.25, 29.27);
  assert.equal(egypt.wide, true);
  assert.equal(egypt.area, 3601473947);
  assert.equal(p.spot({ addresstype: 'city', address: {} }, 1, 1).wide, false);
  assert.equal(p.spot({ addresstype: 'province', address: {} }, 1, 1).wide, false); // Tokyo

  const data = { elements: [
    { tags: { name: 'الأقصر', en: 'Luxor', fa: 'اقصر', fame: '80' } },
    { tags: { name: 'القاهرة', en: 'Cairo', fame: '300' } },
    { tags: { name: 'Luxor', en: 'Luxor', fame: '10' } },
  ] };
  assert.deepEqual(p.readCities(data, 'en').map((c) => c.name), ['Cairo', 'Luxor']);
  assert.deepEqual(p.readCities(data, 'fa')[1], { name: 'اقصر', search: 'Luxor' });
  assert.deepEqual(p.readCities(null, 'en'), []);
});
