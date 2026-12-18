const CACHE='watch-v16-2';
const FILES=['./','./index.html','./style.css','./script.js','./manifest.json',
  './icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'})))))
    .then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
// Network-first (always fresh when online), cache fallback (offline)
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const timeout=new Promise((_,rej)=>setTimeout(()=>rej('t'),4000));
  e.respondWith(
    Promise.race([fetch(e.request),timeout]).then(r=>{
      if(r&&r.ok&&new URL(e.request.url).origin===location.origin){
        const cp=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp));
      }
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(h=>h||caches.match('./index.html')))
  );
});
