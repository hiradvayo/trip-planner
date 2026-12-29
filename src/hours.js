// Reads the common forms of OpenStreetMap's opening_hours, e.g. "Tu-Su 10:00-18:00; Mo off".
// Anything it does not fully understand counts as unknown, so the app never warns by guesswork.
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TIMES = /^\d{1,2}:\d\d(-\d{1,2}:\d\d\+?|\+)(\s*,\s*\d{1,2}:\d\d(-\d{1,2}:\d\d\+?|\+))*$/;

const minute = (text) => +text.split(':')[0] * 60 + +text.split(':')[1];

function ranges(text) {
  return text.split(',').map((part) => {
    const [from, to] = part.trim().replace(/\+$/, '').split('-');
    const start = minute(from);
    if (to === undefined) return [start, 1440];
    const end = minute(to);
    return [start, end <= start ? end + 1440 : end];
  });
}

// "Mo-Fr,Su" -> a set of weekday numbers (Monday is 0), or null if it is not a day list.
function weekdays(text) {
  const set = new Set();
  for (const part of text.split(',')) {
    if (part === 'PH') continue; // public holidays differ by country and are not judged
    const [from, to = from] = part.split('-');
    const a = DAYS.indexOf(from);
    const b = DAYS.indexOf(to);
    if (a < 0 || b < 0) return null;
    for (let d = a; ; d = (d + 1) % 7) {
      set.add(d);
      if (d === b) break;
    }
  }
  return set;
}

function readRule(rule) {
  const match = /^(?:(.*?)\s+)?(off|closed|\d{1,2}:\d\d.*)$/.exec(rule);
  if (!match) return null;
  const [, selector = '', value] = match;
  const open = /^(off|closed)$/.test(value) ? [] : TIMES.test(value) ? ranges(value) : null;
  if (!open) return null;
  if (!selector) return { open, matches: () => true };
  if (selector === 'PH') return { open, matches: () => false };
  const date = /^([A-Z][a-z]{2}) (\d{1,2}(?:,\d{1,2})*)$/.exec(selector);
  if (date && MONTHS.includes(date[1])) {
    const month = MONTHS.indexOf(date[1]);
    const days = date[2].split(',').map(Number);
    return { open, matches: (d) => d.getUTCMonth() === month && days.includes(d.getUTCDate()) };
  }
  const set = weekdays(selector.replace(/\s*,\s*/g, ','));
  return set && { open, matches: (d) => set.has((d.getUTCDay() + 6) % 7) };
}

const parsed = new Map(); // the planner asks about the same hours thousands of times
function rulesOf(text) {
  if (!parsed.has(text)) {
    const rules = text.split(';').map((r) => r.trim()).filter(Boolean).map(readRule);
    parsed.set(text, rules.length && rules.every(Boolean) ? rules : null);
  }
  return parsed.get(text);
}

// The opening times on a date as [from, to] minutes; [] means closed; null means unknown.
export function openRanges(text, iso) {
  const clean = (text || '').trim();
  if (!clean) return null;
  if (clean === '24/7') return [[0, 1440]];
  const rules = rulesOf(clean);
  if (!rules) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  let result = [];
  for (const rule of rules) if (rule.matches(date)) result = rule.open;
  return result;
}

// 'open', 'closed-day', 'closed-time' or 'unknown'. `time` is 'HH:MM' or '' for any time.
export function openState(text, iso, time) {
  const open = openRanges(text, iso);
  if (!open) return { state: 'unknown' };
  if (!open.length) return { state: 'closed-day' };
  if (time && !open.some(([from, to]) => minute(time) >= from && minute(time) < to)) return { state: 'closed-time', open };
  return { state: 'open', open };
}
