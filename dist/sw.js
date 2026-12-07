const prefix='chronicles-';
const cacheName=prefix+'v4';
const shell=[
  './','./index.html','./style.css','./game.js','./world.js','./tiled-levels.js','./terrain.js','./levels.js','./scene.js','./scenery.js','./world-art.js','./install.js','./manifest.webmanifest',
  ...['title','travel-parchment','hero','hero-female','residents','world-atlas','gandalf','gandalf-world','icon','atlas','foes','patrols'].map(name=>'./assets/'+name+'.webp'),
  './assets/app-192.png','./assets/app-512.png'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key)))));
});
self.addEventListener('fetch',event=>{
  const {request}=event;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try {
      const response=await fetch(request);
      if(response.ok)await cache.put(request,response.clone());
      return response;
    } catch (error) {
      const backup=await cache.match(request)||request.mode==='navigate'&&await cache.match('./index.html');
      if(backup)return backup;
      throw error;
    }
  })());
});
