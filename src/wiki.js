// A short description of a place from Wikipedia. Asked for only when the user taps for it.
const TIMEOUT_MS = 10000;

export const searchUrl = (query, lang) =>
  `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}` +
  '&gsrlimit=3&prop=extracts&exintro=1&explaintext=1&exsentences=3&exlimit=3&format=json&formatversion=2&origin=*';

export const articleUrl = (info) =>
  `https://${info.lang === 'fa' ? 'fa' : 'en'}.wikipedia.org/wiki/${encodeURIComponent(info.title.replace(/ /g, '_'))}`;

export const readResults = (data, lang) =>
  [...(data?.query?.pages || [])]
    .sort((a, b) => a.index - b.index)
    .filter((page) => page.extract?.trim() && !/\(disambiguation\)|ابهام‌زدایی/.test(page.title))
    // Drops the first bracket of pronunciations and foreign spellings, to keep the text short.
    .map((page) => ({ title: page.title, text: page.extract.trim().replace(/\s*\([^()]*[;\[][^()]*\)/, ''), lang }));

async function ask(lang, params) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?${params}`;
    // Wikipedia limits apps that do not say what they are. Browsers send their own name, so this is for the phone app.
    const headers = typeof document === 'undefined' ? { 'User-Agent': 'TripPlanner/1.0' } : undefined;
    const response = await fetch(url, { signal: controller.signal, headers });
    if (!response.ok) throw new Error(`Wikipedia answered ${response.status}`);
    return response.json();
  } finally {
    clearTimeout(timer);
  }
}

const search = async (query, lang) => readResults(await ask(lang, searchUrl(query, lang).split('?')[1]), lang);

const byTitle = (titles, extra) =>
  `action=query&titles=${encodeURIComponent(titles.join('|'))}&${extra}&format=json&formatversion=2&origin=*`;

// Swaps each English article for the Persian one about the same subject, where there is one.
export function swapForPersian(english, links, persian) {
  const twin = Object.fromEntries((links?.query?.pages || []).map((page) => [page.title, page.langlinks?.[0]?.title]));
  const text = Object.fromEntries(readResults(persian, 'fa').map((info) => [info.title, info]));
  return english.map((info) => text[twin[info.title]] || info);
}

async function inPersian(english) {
  const links = await ask('en', byTitle(english.map((e) => e.title), 'prop=langlinks&lllang=fa&lllimit=max'));
  const titles = (links?.query?.pages || []).map((page) => page.langlinks?.[0]?.title).filter(Boolean);
  if (!titles.length) return english;
  const persian = await ask('fa', byTitle(titles, 'prop=extracts&exintro=1&explaintext=1&exsentences=3&exlimit=3'));
  return swapForPersian(english, links, persian);
}

// Up to three matching articles. `lang` is the language the app is in.
export async function findPlaceInfo(place, destination, lang = 'en') {
  // Search in the language the place is written in: Persian Wikipedia matches English names badly.
  const written = /[\u0600-\u06FF]/.test(place) ? 'fa' : 'en';
  let found = [];
  for (const query of [`${place} ${destination}`, place]) {
    found = await search(query, written);
    if (found.length) break;
  }
  if (!found.length) return written === 'fa' ? search(`${place} ${destination}`, 'en') : [];
  // If the Persian step fails, the English text is still worth showing.
  return lang === 'fa' && written === 'en' ? inPersian(found).catch(() => found) : found;
}
