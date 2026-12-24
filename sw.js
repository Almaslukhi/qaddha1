/* يخلي اللعبة تكمل لو ضعف النت: الصور من الجهاز أول، والباقي من النت ثم من الجهاز */
const C='qaddha-2',SHELL=['./','css/game.css','js/icons.js','js/engine.js','js/sound.js','js/app.js','data/settings.js','data/index.js','data/last-import.js','fonts/alexandria-arabic.woff2','fonts/alexandria-latin.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('qaddha-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
 const net=()=>fetch(r).then(x=>{if(x.ok&&x.status===200){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,y)))}return x});
 const old=()=>caches.match(r,{ignoreSearch:true});
 if(/\/(media|fonts)\//.test(u.pathname))e.respondWith(old().then(x=>x||net()));
 else e.respondWith(new Promise((ok,no)=>{let done=false;const t=setTimeout(()=>old().then(x=>{if(x&&!done){done=true;ok(x)}}),2500);net().then(x=>{clearTimeout(t);if(!done){done=true;ok(x)}}).catch(()=>{clearTimeout(t);old().then(x=>{if(!done){done=true;x?ok(x):no(Error('offline'))}})})}))});
