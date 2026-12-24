// Builds the installable web app into dist/, with a service worker so it opens offline.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

execSync('npx expo export --platform web --output-dir dist --clear', { stdio: 'inherit' });

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
const files = walk('dist').filter((f) => !f.endsWith('sw.js') && !f.endsWith('metadata.json'));
const hash = createHash('sha256');
files.forEach((f) => hash.update(f).update(readFileSync(f)));
const urls = ['./', ...files.map((f) => encodeURI(relative('dist', f)))];

writeFileSync('dist/sw.js', `const CACHE = 'trips-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(urls)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((url) => new Request(url, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) =>
  Promise.all(keys.filter((k) => k.startsWith('trips-') && k !== CACHE).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
`);
// Stops GitHub Pages from hiding the _expo folder.
writeFileSync('dist/.nojekyll', '');
