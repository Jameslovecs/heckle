import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const html = await readFile('dist/index.html', 'utf8');
const essential = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^" ]+)"/g)].map(m => m[1]);
const fonts = (await readdir('dist/assets')).filter(f => f.endsWith('.woff2')).map(f => './assets/' + f);
essential.push(...fonts);
const version = createHash('sha256').update(html).digest('hex').slice(0, 12);
await writeFile('dist/sw.js', `const CACHE='heckle-${version}';
const ESSENTIAL=['./','./index.html','./favicon.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png',${essential.map(x=>JSON.stringify(x)).join(',')}];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ESSENTIAL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('heckle-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put('./index.html',copy));}return r;}).catch(()=>caches.match('./index.html')));return;}
event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(r=>{if(r.ok&&url.pathname.includes('/assets/')){const copy=r.clone();caches.open(CACHE).then(c=>c.put(event.request,copy));}return r;})));});`);
console.log('Offline cache generated:', version, essential.length, 'essential assets');
