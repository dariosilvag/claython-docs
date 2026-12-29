/* guarda as telas no aparelho para abrirem sem internet; com internet, sempre usa a versão nova */
const CAIXA='orcai-telas-1';
const PAGINAS=['/','/tecnico.html'],EXTRAS=['docx.umd.js','pptxgen.bundle.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CAIXA),lista=new Set(EXTRAS);
 for(const p of PAGINAS){const r=await fetch(p,{cache:'no-store'}).catch(()=>null);if(!r?.ok)continue;
  await c.put(p,r.clone());for(const m of (await r.text()).matchAll(/(?:src|href)="([^"#:]+\.(?:js|css))"/g))lista.add(m[1])}
 await Promise.all([...lista].map(u=>c.add(u).catch(()=>{})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('orcai-telas-')&&k!==CAIXA)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
 e.respondWith((async()=>{
  const c=await caches.open(CAIXA);
  try{const r=await fetch(q);if(r.ok&&!r.redirected)c.put(u.pathname,r.clone());return r}
  catch(x){const g=await c.match(u.pathname,{ignoreSearch:true});if(g)return g;throw x}
 })());
});
