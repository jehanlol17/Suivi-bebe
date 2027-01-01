// Garde l'appli sur l'iPhone pour qu'elle s'ouvre sans réseau. En ligne, la dernière version est toujours prise.
const C='suivi-bebe-iphone-2',F=['./','langue.js','app-fr.js','natif-fr.js','app-en.js','natif-en.js','style.css','lexend.woff2','icone-180.png','icone-512.png','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('suivi-bebe-iphone-')&&k!=C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const c=await caches.open(C),k=r.mode=='navigate'?'./':r,a=new AbortController(),t=setTimeout(()=>a.abort(),4000);
    try{const x=await fetch(r.url,{cache:'no-cache',signal:a.signal});if(!x.ok)throw 0;await c.put(k,x.clone());return x}
    catch(_){return(await c.match(k))||Response.error()}
    finally{clearTimeout(t)}
  })());
});
