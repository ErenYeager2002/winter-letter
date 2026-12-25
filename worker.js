// Only the public loading page is cached here. The page checks and manages
// encrypted payloads separately. Never intercept music, local APIs or other sites.
const shell='winter-letter-entry-v1';
const home=self.registration.scope;
async function refresh(cache,mode){
 const response=await fetch(home,{cache:mode,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
 if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))throw Error('missing entry');
 const text=await response.clone().text();
 if(!text.includes('<meta name="winter-entry"'))throw Error('unexpected entry');
 try{await cache.put(home,response.clone())}catch{}
 return response
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(shell);
   await refresh(cache,'default');
   await self.skipWaiting()
 })())
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||event.request.mode!=='navigate')return;
 const url=new URL(event.request.url);
 url.hash='';
 if(url.href!==home&&url.href!==home+'index.html')return;
 const cached=caches.open(shell);
 const update=cached.then(cache=>refresh(cache,'no-cache'));
 event.waitUntil(update.then(()=>{},()=>{}));
 event.respondWith((async()=>{
   let hit;
   try{hit=await (await cached).match(home)}catch{}
   // A slow revalidation must not block a cached visit, even on reload.
   if(hit){
     if(!['reload','no-cache'].includes(event.request.cache))return hit;
     return Promise.race([update.catch(()=>hit),new Promise(resolve=>setTimeout(()=>resolve(hit),250))])
   }
   try{return await update}catch{return fetch(event.request)}
 })())
});
