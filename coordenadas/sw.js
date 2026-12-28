// Copia para usar sin conexión. Solo afecta a la carpeta coordenadas/.
const C="coordenadas-v6";
const BASE=["./","index.html","coordenadas.dat","app.webmanifest","icono_192.png","icono_512.png"];
self.addEventListener("install",e=>{ e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin) return;
  // primero la red (para tener siempre lo último) y, si no hay conexión, la copia guardada
  e.respondWith(fetch(e.request).then(r=>{ const cp=r.clone(); caches.open(C).then(c=>c.put(u.pathname.split("/").pop()||"./",cp)); return r; })
    .catch(()=>caches.match(u.pathname.split("/").pop()||"./").then(r=>r||caches.match(e.request))));
});

// Avisos: llegan desde GitHub aunque la app esté cerrada.
self.addEventListener("push",e=>{
  let d={t:"Coordenadas",b:"Hay novedades"};
  try{ d=Object.assign(d,e.data.json()); }catch(_){ try{ d.b=e.data.text(); }catch(__){} }
  e.waitUntil(self.registration.showNotification(d.t,{body:d.b,icon:"icono_192.png",badge:"icono_192.png",tag:d.tag||"coordenadas",renotify:true,data:{url:d.url||"./#cobrar"}}));
});
// Al tocar el aviso se abre la app recién cargada, en la lista de lo que hay pendiente.
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const [p,h]=((e.notification.data&&e.notification.data.url)||"./#cobrar").split("#"), base=self.registration.scope, u=new URL(p+"?v="+Date.now()+(h?"#"+h:""),base).href;
  e.waitUntil((async()=>{
    const l=await clients.matchAll({type:"window",includeUncontrolled:true}), c=l.find(x=>x.url.startsWith(base)&&"focus" in x);
    if(!c) return clients.openWindow(u);
    let v=c; try{ v=(await c.focus())||c; }catch(_){}
    try{ await v.navigate(u); }catch(_){ return clients.openWindow(u); }
  })());
});
