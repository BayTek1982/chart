// Service Worker für Benachrichtigungen (Alarme) und „App installieren“
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
// Startseite bei jedem Öffnen frisch beim Server nachfragen (sonst hält der Browser sie bis zu 10 Minuten zwischen und neue Versionen kommen verspätet an).
// Ohne Netz oder bei Fehlern läuft der normale Abruf wie bisher.
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||r.mode!=="navigate")return;
  const u=new URL(r.url),seite=u.origin+u.pathname; // ohne ?slot=…/?import=…: alle Ansichten sind dieselbe Seite
  e.respondWith(fetch(r.url,{cache:"no-cache",credentials:"same-origin"}).then(x=>{if(x.ok&&x.type==="basic")e.waitUntil(ablegen(seite,x.clone()));return x}).catch(()=>fetch(r).catch(async()=>(await caches.match(seite))||Response.error())))});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||r.mode==="navigate"||u.origin!==location.origin||!/\.(js|svg|png|webmanifest)$/.test(u.pathname))return;
  e.respondWith(fetch(r).then(x=>{if(x.ok&&x.type==="basic")e.waitUntil(ablegen(r.url,x.clone()));return x}).catch(async()=>(await caches.match(r.url))||Response.error()))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus"in c)return c.focus()}return self.clients.openWindow("/")}))});

// Ohne Internet öffnen: jede geladene eigene Datei wird als Kopie abgelegt. Das Netz hat immer Vorrang, die Kopie springt nur ein, wenn nichts erreichbar ist.
const KOPIE="chart-kopie-1";
async function ablegen(url,r){try{const c=await caches.open(KOPIE),u=new URL(url);for(const k of await c.keys())if(new URL(k.url).pathname===u.pathname&&k.url!==u.href)await c.delete(k);await c.put(u.href,r)}catch(e){}}
