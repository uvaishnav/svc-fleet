import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const output = 'dist'
const assetNames = (await readdir(join(output, 'assets'))).sort()
const assets = [
  '/index.html',
  '/manifest.webmanifest',
  '/icons/fleet-192.png',
  '/icons/fleet-512.png',
  '/icons/fleet-maskable.png',
  '/icons/fleet-touch.png',
  ...assetNames.map(name => '/assets/' + name),
]
const revision = createHash('sha256')
for (const asset of assets) {
  revision.update(asset)
  revision.update(await readFile(join(output, asset.slice(1))))
}

const shell = 'svc-fleet-shell-' + revision.digest('hex').slice(0, 16)
const worker = [
  'const CACHE = ' + JSON.stringify(shell) + ';',
  'const ASSETS = ' + JSON.stringify(assets) + ';',
  "self.addEventListener('install', event => {",
  "  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));",
  "});",
  "self.addEventListener('activate', event => {",
  "  event.waitUntil(caches.keys().then(keys => Promise.all(keys",
  "    .filter(key => key.startsWith('svc-fleet-shell-') && key !== CACHE)",
  "    .map(key => caches.delete(key)))).then(() => self.clients.claim()));",
  "});",
  "self.addEventListener('fetch', event => {",
  "  const url = new URL(event.request.url);",
  "  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;",
  "  if (event.request.mode === 'navigate') {",
  "    event.respondWith(fetch(event.request).catch(async () =>",
  "      (await caches.open(CACHE)).match('/index.html')));",
  "  } else if (ASSETS.includes(url.pathname)) {",
  "    event.respondWith(caches.open(CACHE).then(async cache =>",
  "      (await cache.match(url.pathname)) || fetch(event.request)));",
  "  }",
  "});",
].join('\n')
await writeFile(join(output, 'sw.js'), worker + '\n')
