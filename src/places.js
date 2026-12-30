// Places to visit, from OpenStreetMap. It has no star ratings, so "well known" is judged from how
// much has been written about a place: an encyclopedia entry, names in many languages, and so on.
import { digits, tr } from './i18n.js';

export const PLACE_TYPES = [
  { id: 'restaurant', label: 'Restaurants', icon: 'restaurant', activity: 'food', filters: ['["amenity"="restaurant"]'], near: 2000, far: 8000 },
  { id: 'cafe', label: 'Cafés', icon: 'cafe', activity: 'food', filters: ['["amenity"="cafe"]'], near: 2000, far: 8000 },
  { id: 'hotel', label: 'Hotels', icon: 'bed', activity: 'stay', filters: ['["tourism"="hotel"]', '["tourism"="hostel"]', '["tourism"="guest_house"]'], near: 2000, far: 6000 },
  { id: 'museum', label: 'Museums', icon: 'business', activity: 'sight', filters: ['["tourism"="museum"]'], near: 10000, far: 20000 },
  { id: 'sight', label: 'Sights', icon: 'camera', activity: 'sight', filters: ['["tourism"="attraction"]', '["historic"]["wikidata"]'], near: 4000, far: 15000 },
  { id: 'park', label: 'Parks', icon: 'leaf', activity: 'sight', filters: ['["leisure"="park"]'], near: 4000, far: 12000 },
  { id: 'shopping', label: 'Shopping', icon: 'bag-handle', activity: 'other', filters: ['["shop"="mall"]', '["amenity"="marketplace"]'], near: 8000, far: 12000 },
];

const TIMEOUT_MS = 30000;
// Wikipedia and OpenStreetMap limit apps that do not say what they are. Browsers send their own name.
const HEADERS = typeof document === 'undefined' ? { 'User-Agent': 'TripPlanner/1.0' } : {};

// OpenStreetMap's search service allows one request a second.
let nextSearch = 0;
async function ask(url, options = {}) {
  if (url.includes('nominatim')) {
    const wait = nextSearch - Date.now();
    nextSearch = Math.max(Date.now(), nextSearch) + 1100;
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...options, headers: { ...HEADERS, ...options.headers }, signal: controller.signal });
    if (!response.ok) throw new Error(`The map service answered ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export const townOf = (address = {}) =>
  address.city || address.town || address.village || address.municipality || address.county || address.state || '';

// A country or region is too big to search around its middle (Egypt's is open desert).
const WIDE = ['continent', 'country', 'state', 'region', 'state_district', 'archipelago'];

export const spot = (result, lat, lon) => ({
  lat, lon, town: townOf(result.address), country: result.address?.country || '',
  kind: result.addresstype || '', wide: WIDE.includes(result.addresstype),
  // the map's number for searching inside the area's borders
  area: result.osm_type === 'relation' ? 3600000000 + result.osm_id : null,
});
const NOMINATIM = 'https://nominatim.openstreetmap.org';

// Where a destination name is, or null if it is not found.
export async function findTown(name, lang) {
  const [found] = await ask(`${NOMINATIM}/search?q=${encodeURIComponent(name)}&format=jsonv2&limit=1&addressdetails=1&accept-language=${lang}`);
  return found ? spot(found, +found.lat, +found.lon) : null;
}

// The best known first: a place with much written about it has many details on the map.
export function readCities(data, lang, limit = 12) {
  const seen = new Set();
  return [...(data?.elements || [])]
    .sort((a, b) => Number(b.tags.fame) - Number(a.tags.fame))
    .map(({ tags }) => ({ name: (lang === 'fa' ? tags.fa : tags.en) || tags.name, search: tags.en || tags.name }))
    .filter((city) => city.name && !seen.has(city.name) && seen.add(city.name))
    .slice(0, limit);
}

// Cities to choose from inside a country or region.
export async function findCities(town, lang) {
  if (!town.area) return [];
  const kinds = town.kind === 'country' ? '["place"="city"]' : '["place"~"^(city|town)$"]';
  const query = `[out:json][timeout:40];node(area:${town.area})${kinds}["name"];convert city name=t["name"],en=t["name:en"],fa=t["name:fa"],fame=count_tags();out;`;
  const data = await ask('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });
  return readCities(data, lang);
}

// Where a named place in the destination is, with its opening hours when the map has them.
export async function findSpot(place, destination, center, lang) {
  const search = `${NOMINATIM}/search?format=jsonv2&limit=1&extratags=1&accept-language=${lang}`;
  let [found] = await ask(`${search}&q=${encodeURIComponent(`${place}, ${destination}`)}`);
  if (!found && center && !center.wide) {
    const box = [center.lon - 0.5, center.lat + 0.35, center.lon + 0.5, center.lat - 0.35].join(',');
    [found] = await ask(`${search}&bounded=1&viewbox=${box}&q=${encodeURIComponent(place)}`);
  }
  if (!found) return null;
  const at = { lat: +found.lat, lon: +found.lon, hours: found.extratags?.opening_hours || '' };
  // a namesake far away is the wrong place, unless the trip covers a whole country
  return center && !center.wide && distanceKm(center, at) > 60 ? null : at;
}

// About 100 metres is enough to suggest places, so the exact position is never sent.
export const roughly = (value) => Math.round(value * 1000) / 1000;

// The town and country around a position.
export async function findHere({ lat, lon }, lang) {
  const at = { lat: roughly(lat), lon: roughly(lon) };
  const found = await ask(`${NOMINATIM}/reverse?lat=${at.lat}&lon=${at.lon}&format=jsonv2&zoom=10&accept-language=${lang}`);
  return spot(found, at.lat, at.lon);
}

// Two searches: well known places from further away, then whatever is close by.
export function placesQuery(type, { lat, lon }) {
  const around = (radius) => `(around:${radius},${lat},${lon})`;
  const set = (extra, radius) => type.filters.map((f) => `nwr${f}["name"]${extra}${around(radius)};`).join('');
  return `[out:json][timeout:25];(${set('["wikidata"]', type.far)});out tags center 60;(${set('', type.near)});out tags center 250;`;
}

const isLodging = (tags) => ['hotel', 'hostel', 'guest_house'].includes(tags.tourism);

// The official class of a hotel (1 to 5), which is not a guest rating. 0 when the map does not say.
export function starClass(tags) {
  const stars = isLodging(tags) ? parseInt(tags.stars, 10) : 0;
  return stars >= 1 && stars <= 5 ? stars : 0;
}

export function fameScore(tags) {
  const names = Object.keys(tags).filter((key) => key.startsWith('name:')).length;
  return Math.min(names, 30) / 3
    + (tags.wikipedia ? 3 : 0)
    + (tags.wikidata ? 2 : 0)
    + (tags.website || tags['contact:website'] ? 1 : 0)
    + (tags.opening_hours ? 1 : 0)
    + starClass(tags) / 2
    - (tags.brand && !isLodging(tags) ? 3 : 0); // food chains are not what a visitor is looking for, hotel chains are fine
}

export function distanceKm(a, b) {
  const rad = (degrees) => (degrees * Math.PI) / 180;
  const half = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(half));
}

export const distanceLabel = (km) =>
  km < 1 ? tr('{m} m', { m: digits(Math.round(km * 100) * 10) }) : tr('{km} km', { km: digits(km.toFixed(1)) });

export function readPlaces(data, center, lang, limit = 25) {
  const byName = new Map();
  for (const element of data?.elements || []) {
    const tags = element.tags || {};
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;
    if (!tags.name || lat === undefined || tags.historic === 'memorial') continue;
    const name = tags[`name:${lang}`] || (lang === 'en' && tags['name:latin']) || tags.name;
    const place = {
      id: `${element.type}/${element.id}`,
      name,
      localName: name.toLowerCase() === tags.name.toLowerCase() ? '' : tags.name,
      lat,
      lon,
      km: distanceKm(center, { lat, lon }),
      score: fameScore(tags),
      cuisine: (tags.cuisine || '').split(';').map((c) => c.replace(/_/g, ' ')).filter(Boolean).slice(0, 3)
        .map((c) => c[0].toUpperCase() + c.slice(1)).join(', '),
      hours: tags.opening_hours || '',
      stars: starClass(tags),
      address: [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' '),
      website: tags.website || tags['contact:website'] || '',
    };
    const known = byName.get(name);
    if (!known || place.score > known.score) byName.set(name, place);
  }
  return [...byName.values()].sort((a, b) => b.score - a.score || a.km - b.km).slice(0, limit);
}

export async function findPlaces(type, center, lang) {
  const data = await ask('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(placesQuery(type, center))}`,
  });
  return readPlaces(data, center, lang);
}

// Opens the place on Google Maps, where guests' ratings and comments are.
export const reviewsUrl = (place, town) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([place.localName || place.name, town].filter(Boolean).join(', '))}`;
