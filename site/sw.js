const prefix='meeting-'+self.registration.scope+'-'
const cacheName=prefix+'v6'
const shell=['./','./index.html','./manifest.webmanifest','./css/style.css',
 ...['main','dialogues','audio','meeting','controls-mobile','player','screen','ui','i18n','scene/hall','scene/people','scene/characters'].map(file=>'./js/'+file+'.js'),
 ...['GLTFLoader','SkeletonUtils','BufferGeometryUtils','meshopt_decoder.module'].map(file=>'./vendor/three-addons/'+file+'.js'),
 ...['anims','Suit_Male','Suit_Female','OldClassy_Male','OldClassy_Female','Doctor_Female_Young','Worker_Male',
     'Casual_Female','Casual2_Female','Casual_Male','Casual2_Male','Casual3_Male','Casual_Bald'].map(file=>'./models/'+file+'.glb'),
 './icons/apple.png','./icons/192.png','./icons/512.png','./vendor/three.module.js','./vendor/three.core.js']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==cacheName).map(n=>caches.delete(n))))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET')e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
