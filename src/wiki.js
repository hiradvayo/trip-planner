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

async function search(query, lang) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(searchUrl(query, lang), { signal: controller.signal });
    if (!response.ok) throw new Error(`Wikipedia answered ${response.status}`);
    return readResults(await response.json(), lang);
  } finally {
    clearTimeout(timer);
  }
}

// Up to three matching articles; Persian falls back to English when there is nothing in Persian.
export async function findPlaceInfo(place, destination, lang = 'en') {
  const query = `${place} ${destination}`;
  const found = await search(query, lang);
  if (found.length) return found;
  if (lang !== 'en') return search(query, 'en');
  return search(place, lang);
}
