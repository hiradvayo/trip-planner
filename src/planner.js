// Puts a day's places in an order with little travelling, keeping booked times. Plain arithmetic,
// no internet and no AI. Travel times are estimates from straight-line distances.
import { openRanges } from './hours.js';
import { distanceKm } from './places.js';

// How long a visit usually takes, in minutes.
export const VISIT = { sight: 90, food: 60, travel: 30, stay: 30, other: 60 };
const MEALS = [[12 * 60, 14 * 60], [18 * 60 + 30, 21 * 60]];
const LATE_EVENING = 22 * 60;
const EXACT_UP_TO = 8; // every order is tried up to this many places

export const toMinutes = (time) => +time.slice(0, 2) * 60 + +time.slice(3);
export const toTime = (mins) => (mins >= 1440 ? '' : `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
const roundUp = (mins) => Math.ceil(mins / 5) * 5;

// Walking for short hops; anything longer assumes a bus, train or taxi.
export function travel(a, b) {
  const km = distanceKm(a, b) * 1.3; // streets are longer than the straight line
  return km <= 2.5
    ? { km, mode: 'walk', minutes: Math.round((km / 4.8) * 60) }
    : { km, mode: 'ride', minutes: Math.round(10 + (km / 18) * 60) };
}

// Plays through the day in one order.
export function simulate(order, { origin, dayStart, date }) {
  let now = dayStart;
  let here = origin;
  let travelling = 0;
  let waiting = 0;
  let late = 0;
  let closed = 0;
  let offMeal = 0;
  const stops = order.map((item, index) => {
    const leg = here ? travel(here, item) : null;
    const arrive = now + (leg?.minutes || 0);
    const open = openRanges(item.hours, date);
    const isOpen = (at) => !open || open.some(([from, to]) => at >= from && at < to);
    let start;
    let lateBy = 0;
    if (item.fixed) {
      const wanted = toMinutes(item.time);
      // you can always leave early enough for the first thing of the day
      lateBy = index === 0 ? 0 : Math.max(0, arrive - wanted);
      start = wanted + lateBy;
    } else {
      start = roundUp(arrive);
      if (item.type === 'food') {
        const meal = MEALS.find(([, to]) => start <= to);
        if (meal && start < meal[0] && meal[0] - start <= 120) start = meal[0];
        else if (!meal || start < meal[0]) offMeal += 60;
      }
      if (!isOpen(start)) {
        const opens = open.map(([from]) => from).filter((from) => from > start).sort((a, b) => a - b)[0];
        if (opens !== undefined) start = opens;
      }
    }
    const shut = !isOpen(start);
    if (leg) travelling += leg.minutes;
    if (index > 0) waiting += Math.max(0, start - arrive);
    late += lateBy;
    if (shut) closed += 1;
    now = start + (VISIT[item.type] || VISIT.other);
    here = item;
    return { item, start, leg, late: lateBy, closed: shut };
  });
  const back = origin && here && order.length ? travel(here, origin) : null;
  if (back) travelling += back.minutes;
  const cost = late * 100 + closed * 5000 + travelling + waiting * 0.2 + offMeal * 0.5 + Math.max(0, now - LATE_EVENING);
  return { stops, back, travelling, late, end: now, cost };
}

function permutations(items) {
  if (items.length < 2) return [items];
  return items.flatMap((item, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]));
}

// For long days: keep moving one place somewhere else while that helps.
function improve(order, score) {
  let best = order;
  let bestCost = score(order);
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < best.length; i++) {
      for (let j = 0; j < best.length; j++) {
        if (i === j) continue;
        const next = [...best];
        next.splice(j, 0, ...next.splice(i, 1));
        const cost = score(next);
        if (cost < bestCost - 0.001) {
          best = next;
          bestCost = cost;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return best;
}

// `items` are in the order planned now. Returns that plan and the best one found.
export function planDay(items, options) {
  const score = (order) => simulate(order, options).cost;
  const current = simulate(items, options);
  let order = items;
  if (items.length > EXACT_UP_TO) order = improve(items, score);
  else {
    let bestCost = current.cost;
    for (const candidate of permutations(items)) {
      const cost = score(candidate);
      if (cost < bestCost - 0.001) {
        order = candidate;
        bestCost = cost;
      }
    }
  }
  return { current, best: simulate(order, options), reordered: order.some((item, i) => item !== items[i]) };
}
