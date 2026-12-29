import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), {
    name: 'offline-shell', apply: 'build', enforce: 'post',
    generateBundle(_, bundle) {
      const files = ['./', './index.html', ...Object.keys(bundle).filter(f => f !== 'index.html').map(f => './' + f)]
      const version = createHash('sha256').update(files.join('|')).digest('hex').slice(0, 12)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const CACHE = 'echo-${version}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('echo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).catch(() =>
    event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
` })
    }
  }]
})
