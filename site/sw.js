const prefix='meeting-'+self.registration.scope+'-'
const cacheName=prefix+'v2'
const shell=['./','./index.html','./manifest.webmanifest','./css/style.css',
 ...['main','audio','meeting','controls-mobile','player','screen','ui','i18n','scene/hall','scene/people'].map(file=>'./js/'+file+'.js'),
 './icons/apple.png','./icons/192.png','./icons/512.png','./vendor/three.module.js','./vendor/three.core.js']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==cacheName).map(n=>caches.delete(n))))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET')e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
