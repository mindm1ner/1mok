/* 일목요연 서비스 워커: 앱 껍데기만 기기에 보관해 오프라인에서도 열리게. 깃허브 API(기록·자료)는 건드리지 않음. 배포 때 VER가 바뀌어 옛 보관분을 지움 */
const VER='ilmok-202612150718';
const SHELL=['./','./index.html','./app.js?v=202612150718','./data/src.js?v=202612150718','./manifest.webmanifest','./icons/icon-192.png','./vendor/pdf.min.mjs','./vendor/pdf.worker.min.mjs','./vendor/qrcode.js','./vendor/jsQR.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ilmok-')&&k!==VER&&k!=='ilmok-files').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/__f/'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone(); caches.open(VER).then(x=>x.put(e.request,c))} return r}).catch(()=>caches.match(e.request,{ignoreSearch:false}).then(r=>r||caches.match('./index.html'))))});
