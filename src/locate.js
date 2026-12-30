// Finds where a day's places are (and their opening hours), once each. Saved with the trip,
// so the planner and map work offline afterwards.
import { findSpot, findTown } from './places.js';
import { geoKey, geoOf, hotelOf } from './trips.js';

// Returns what was found; `withGeo` in trips.js stores it.
export async function locate(trip, activities, lang, onProgress = () => {}) {
  const todo = activities.filter((a) => !geoOf(a, trip.destination));
  const booked = hotelOf(trip);
  const chosen = trip.base?.for === trip.destination ? trip.base : null;
  const needHotel = booked && !chosen && trip.hotelGeo?.for !== booked.point;
  const result = { geos: {}, missing: [] };
  if (!todo.length && !needHotel) return result;

  // (a centre saved by an older version does not say whether it is a whole country, so it is looked up again)
  let center = trip.center?.for === trip.destination && typeof trip.center.wide === 'boolean' ? trip.center : null;
  if (!center) {
    const town = await findTown(trip.destination, lang);
    if (town) center = result.center = { for: trip.destination, lat: town.lat, lon: town.lon, wide: town.wide };
  }
  for (const [index, a] of todo.entries()) {
    onProgress(index + 1, todo.length);
    const spot = await findSpot(a.place, trip.destination, center, lang);
    if (spot) result.geos[a.id] = { for: geoKey(a.place, trip.destination), ...spot };
    else result.missing.push(a.place);
  }
  if (needHotel) {
    const spot = await findSpot(booked.query, trip.destination, center, lang);
    if (spot) result.hotelGeo = { for: booked.point, lat: spot.lat, lon: spot.lon };
  }
  return result;
}
