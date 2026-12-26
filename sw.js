const CACHE='gaesseulmo-blog-on-chatgpt-v3.9';const ASSETS=['./','./index.html','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('gaesseulmo-blog-on-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
function inboxWrite(value){return new Promise((resolve,reject)=>{const r=indexedDB.open('gbo-share-inbox',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('shares'))r.result.createObjectStore('shares',{keyPath:'id'})};r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction('shares','readwrite');t.objectStore('shares').put(value);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>{d.close();reject(t.error)};t.onabort=()=>{d.close();reject(t.error)}}})}
async function receiveShare(request){const base=self.registration.scope;try{const form=await request.formData(),files=form.getAll('files').filter(f=>typeof f!=='string'&&f.size>0);if(files.length>4||files.some(f=>f.size>30*1024*1024)||files.reduce((sum,f)=>sum+f.size,0)>60*1024*1024)throw Error('File limit exceeded');const text=String(form.get('text')||''),url=String(form.get('url')||''),title=String(form.get('title')||'');if(text.length>500000||url.length>10000||title.length>10000||(!text&&!url&&!files.length))throw Error('Invalid share');await inboxWrite({id:crypto.randomUUID(),created:Date.now(),title,text,url,files});return Response.redirect(new URL('./?shared=1',base).href,303)}catch(e){return Response.redirect(new URL('./?shared=error',base).href,303)}}
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);if(e.request.method==='POST'&&url.href===new URL('./receive-share',self.registration.scope).href){e.respondWith(receiveShare(e.request));return}if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const clone=r.clone();caches.open(CACHE).then(c=>c.put(e.request,clone))}return r}).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))))});
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
 const home=self.registration.scope
 const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 const page=pages.find(x=>x.url.startsWith(home))
 if(page){await page.focus();page.postMessage('open-archive');return}
 await self.clients.openWindow(home)
 })())
})
