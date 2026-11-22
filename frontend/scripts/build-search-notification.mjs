// Prepare change notifications at build time; send only after this release is public.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const origin = 'https://latente.ar';
const key = 'a936a29c3113c0afd13efc7a7b1af6b2';
const digest = (text) => createHash('sha256').update(text).digest('hex');

export function changedPageUrls(pages, previous = {}) {
  const changed = Object.keys(pages).filter((url) => pages[url] !== previous[url]);
  for (const url of Object.keys(previous)) {
    try {
      const parsed = new URL(url);
      if (parsed.origin === origin && !parsed.hash && !parsed.search && !(url in pages)) changed.push(url);
    } catch { /* Ignore a malformed previous manifest entry. */ }
  }
  return [...new Set(changed)];
}

async function main() {
  const dist = new URL('../dist/', import.meta.url);
  const xml = await readFile(new URL('sitemap.xml', dist), 'utf8');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (!urls.length) throw new Error('Empty sitemap');
  const pages = {};
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.origin !== origin || parsed.hash || parsed.search) throw new Error('Noncanonical URL: ' + url);
    let path = parsed.pathname.slice(1);
    if (!path || path.endsWith('/')) path += 'index.html';
    pages[url] = digest(await readFile(new URL(path, dist)));
  }
  let previous = {};
  try {
    const response = await fetch(origin + '/search-discovery.json', { redirect: 'error', signal: AbortSignal.timeout(15000), headers: { 'Cache-Control': 'no-cache' } });
    if (response.ok) {
      const manifest = await response.json();
      if (manifest.version === 1 && manifest.host === 'latente.ar' && manifest.pages && typeof manifest.pages === 'object' && !Array.isArray(manifest.pages)) previous = manifest.pages;
    }
  } catch {
    // First deployment or an unavailable previous manifest: send the full sitemap.
  }
  const urlsToSubmit = changedPageUrls(pages, previous);
  const release = digest(JSON.stringify(pages));
  await writeFile(new URL('search-discovery.json', dist), JSON.stringify({ version: 1, host: 'latente.ar', release, pages }, null, 2) + '\n');
  await writeFile(new URL('search-release.txt', dist), release + '\n');
  await writeFile(new URL('../indexnow-payload.json', dist), JSON.stringify({ host: 'latente.ar', key, keyLocation: origin + '/' + key + '.txt', urlList: urlsToSubmit }));
  await writeFile(new URL('../indexnow-count.txt', dist), String(urlsToSubmit.length));
  console.log('IndexNow payload prepared for ' + urlsToSubmit.length + ' changed canonical pages; submission waits for the public release.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
