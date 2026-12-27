// Reads the useful details out of a pasted confirmation. Runs on the phone; the user checks the result.
import { fromShamsi } from './jalali.js';

const SHAMSI = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';

const iso = (year, month, day) => {
  const d = new Date(Date.UTC(+year, month - 1, +day));
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === +day ? d.toISOString().slice(0, 10) : null;
};

// Returns the first date in the text as YYYY-MM-DD, or null.
export function findDate(text) {
  let m;
  // Shamsi dates, as numbers (1405/10/18) or with the month's name (18 دی 1405).
  if ((m = /\b(1[34]\d\d)[-/](\d{1,2})[-/](\d{1,2})\b/.exec(text))) return fromShamsi(+m[1], +m[2], +m[3]);
  if ((m = new RegExp(`(\\d{1,2}) (${SHAMSI.join('|')}) (1[34]\\d\\d)`).exec(text))) {
    return fromShamsi(+m[3], SHAMSI.indexOf(m[2]) + 1, +m[1]);
  }
  if ((m = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(text))) return iso(m[1], +m[2], m[3]);
  if ((m = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? ${MONTH},? (20\\d\\d)`, 'i').exec(text))) {
    return iso(m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1]);
  }
  if ((m = new RegExp(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?,? (20\\d\\d)`, 'i').exec(text))) {
    return iso(m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, m[2]);
  }
  // 03/04/2027 could be March or April, so only read it when one number settles it.
  if ((m = /\b(\d{1,2})[/.](\d{1,2})[/.](20\d\d)\b/.exec(text))) {
    const [a, b] = [+m[1], +m[2]];
    if (a > 12 || a === b) return iso(m[3], b, a);
    if (b > 12) return iso(m[3], a, b);
  }
  return null;
}

export function findTime(text) {
  const m = /\b([01]?\d|2[0-3]):([0-5]\d)(\s?[ap]\.?m\.?)?/i.exec(text);
  if (!m) return '';
  let hour = +m[1];
  if (m[3]) hour = (hour % 12) + (/p/i.test(m[3]) ? 12 : 0);
  return `${String(hour).padStart(2, '0')}:${m[2]}`;
}

export function findCode(text) {
  const label = /(?:confirmation|booking|reservation|reference|record locator|PNR)(?:\s+(?:code|number|no\.?|reference|ref\.?|id))?\s*(?:is\s+)?[:#]?\s*/gi;
  let m;
  while ((m = label.exec(text))) {
    const word = /^[A-Z0-9][A-Z0-9-]{4,19}/.exec(text.slice(label.lastIndex));
    // Real codes have a digit or are written in capitals; this skips ordinary words.
    if (word && (/\d/.test(word[0]) || word[0].length >= 6)) return word[0];
  }
  return '';
}

export function parseBooking(text, tripDays = []) {
  // Airline codes are written in capitals, which tells "AZ 204" apart from "on 15".
  const flight = [...text.matchAll(/\bflight\s*(?:number|no\.?)?\s*[:#]?\s*([A-Z][A-Z0-9]\s?\d{2,4})\b/gi)]
    .find((m) => m[1] === m[1].toUpperCase());
  const type = flight || /\b(boarding|airline|departure gate)\b/i.test(text) ? 'flight'
    : /\b(hotel|check-?in|hostel|apartment|room|nights?)\b/i.test(text) ? 'hotel'
    : /\b(train|bus|ferry|coach|car rental)\b/i.test(text) ? 'transport'
    : /\b(ticket|admission|entry|museum|tour)\b/i.test(text) ? 'ticket' : 'other';
  const address = /^\s*address\s*:\s*(.+)$/im.exec(text)?.[1].trim() || '';
  const first = text.split('\n').map((line) => line.trim()).find(Boolean) || '';
  const number = flight ? flight[1].replace(/\s/g, '').toUpperCase() : '';
  const date = findDate(text);
  const time = findTime(text);
  const code = findCode(text);
  return {
    type,
    title: (number ? `Flight ${number}` : first).slice(0, 60),
    code,
    address,
    when: [date, time].filter(Boolean).join(' '),
    day: tripDays.includes(date) ? date : '',
  };
}
