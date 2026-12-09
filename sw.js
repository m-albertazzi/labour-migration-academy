/* Offline support: the hub works on campus even without a connection once it has been opened.
   Network first for content (so updates arrive), cache fallback when offline. Same-origin GET only. */
var CACHE='lma-hub-v6';
var CORE=['./','index.html','simulation.html','manifest.webmanifest','assets/style.css','assets/app.js','assets/sim.js','assets/map.json','assets/fonts/noto-sans-wdth.woff2','assets/ITCILO_logo_white_EN.png','assets/ITCILO_logo_white_FR.png','assets/ITCILO_logo_blue_EN.png','assets/ITCILO_logo_blue_FR.png','assets/icon-192.png','assets/apple-touch-icon.png','assets/install.js','content/programme.json','content/en.json','content/fr.json','content/labmig-prep.json'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(CORE.map(function(u){return c.add(u).catch(function(){})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(function(res){if(res&&res.ok){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(r,cp)})}return res}).catch(function(){return caches.match(r,{ignoreSearch:true}).then(function(m){return m||caches.match('index.html')})}))});
