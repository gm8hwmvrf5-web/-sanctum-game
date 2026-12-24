const CACHE_PREFIX='sanctum-cathedral-'+self.registration.scope+'-';
const CACHE_NAME=CACHE_PREFIX+'v1';
const CORE=[
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles/base.css?v=clean28',
  './src/styles/roguelite.css?v=clean86',
  './src/styles/mobile.css?v=clean116',
  './src/styles/multiplayer.css?v=clean42',
  './src/styles/accessibility.css?v=clean23',
  './src/styles/wards.css?v=clean30',
  './src/styles/demon-merge-fx.css?v=clean35',
  './src/styles/elemental-damage-fx.css?v=clean73',
  './src/styles/linked-demons.css?v=clean107',
  './src/styles/laws-damnation.css?v=clean136',
  './src/styles/cloud-saves.css?v=clean38',
  './src/styles/difficulty.css?v=clean70',
  './src/styles/consecrate-priest-ui.css?v=clean84',
  './src/styles/aspect-ratio.css?v=clean87',
  './src/styles/priest-button-height.css?v=clean88',
  './src/styles/full-viewport-board.css?v=clean89',
  './src/styles/priest-brick-background.css?v=clean90',
  './src/styles/main-gothic-background.css?v=clean95',
  './src/styles/centered-popups.css?v=clean106',
  './src/styles/ritual-power-readout.css?v=clean97',
  './src/styles/tutorial-mechanics.css?v=clean105',
  './src/styles/active-relics.css?v=clean119',
  './src/styles/layout-phase3.css?v=phase3-1',
  './src/styles/layout-phase4.css?v=layout-6',
  './src/styles/cathedral.css?v=1',
  './src/js/00-data.js?v=clean82',
  './src/js/10-engine.js?v=clean106',
  './src/js/15-asset-loader.js?v=clean23',
  './src/js/20-ui-foundation.js?v=clean23',
  './src/js/25-font-settings.js?v=clean23',
  './src/js/30-roguelite.js?v=layout-6',
  './src/js/35-difficulty.js?v=clean70',
  './src/js/40-priest-ui.js?v=cathedral1',
  './src/js/50-mobile.js?v=cathedral1',
  './src/js/60-multiplayer.js?v=clean99',
  './src/js/70-multiplayer-patches.js?v=clean40',
  './src/js/80-wards.js?v=clean83',
  './src/js/85-demon-merge-fx.js?v=clean36',
  './src/js/86-elemental-damage-fx.js?v=clean73',
  './src/js/87-cloud-saves.js?v=clean38',
  './src/js/88-linked-demons.js?v=clean107',
  './src/js/89-laws-damnation.js?v=clean136',
  './src/js/90-aspect-ratio.js?v=clean87',
  './src/js/92-active-relics.js?v=clean119',
  './src/js/97-layout-phase3.js?v=cathedral1',
  './src/js/98-layout-phase4.js?v=cathedral1',
  './src/js/cathedral.js?v=1',
  './assets/hud/mana-crystal-gothic.svg',
  './assets/hud/altar-shield-gothic.svg',
  './assets/hud/timer-hourglass-clean.svg',
  './assets/hud/defeats-skull-gothic.svg',
  './assets/embedded/c2a344d9-76644.webp',
  './assets/embedded/75b9c42a-109948.webp',
  './assets/embedded/077337c6-106892.webp',
  './assets/embedded/cd2c7e94-85940.webp',
  './assets/embedded/42ae99c1-94260.webp',
  './assets/embedded/91fe8161-12672.webp',
  './assets/backgrounds/sanctum-handcrafted-stone-wall-4k.webp',
  './assets/wards/ward-cinder.webp',
  './assets/wards/ward-thorns.webp',
  './assets/wards/ward-chains.webp',
  './assets/wards/ward-bell.webp',
  './assets/wards/ward-silence.webp',
  './assets/wards/ward-lantern.webp',
  './assets/wards/ward-vigil.webp',
  './assets/wards/ward-absolution.webp',
  './assets/wards/ward-siphon.webp',
  './assets/wards/ward-chalice.webp',
  './assets/bosses/boss-sprite.webp',
  './assets/embedded/demon-art-pending.svg',
  './assets/embedded/new_hollow_scribe.webp',
  './assets/embedded/new_iron_husk.webp',
  './assets/embedded/new_rot_oracle.webp',
  './assets/embedded/new_dirge_cantor.webp',
  './assets/embedded/new_thorn_martyr.webp',
  './assets/embedded/new_chalice_thief.webp',
  './assets/embedded/new_grave_brood.webp',
  './assets/embedded/new_vowbreaker.webp',
  './assets/embedded/new_rift_strider.webp',
  './assets/embedded/new_censer_tyrant.webp',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './apple-touch-icon.png',
  './apple-touch-icon-precomposed.png',
  './sanctum-iphone-icon-v101.png',
  './icons/sanctum-icon-192-v101.png',
  './icons/sanctum-icon-512-v101.png'
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key))))
  );
  self.clients.claim();
});

async function networkFirst(request){
  const cache=await caches.open(CACHE_NAME);
  try{
    const response=await fetch(request,{cache:'no-store'});
    if(response&&response.ok)cache.put(request,response.clone());
    return response;
  }catch(err){
    const cached=await caches.match(request,{ignoreSearch:false});
    if(cached)return cached;
    if(request.mode==='navigate'){
      const fallback=await caches.match('./index.html');
      if(fallback)return fallback;
    }
    throw err;
  }
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  // Only cache assets belonging to this game. Fetch events also fire for
  // cross-origin requests made by controlled pages; caching Supabase REST GETs
  // served an outdated lobby roster forever after the first player joined.
  // Leave Supabase, Realtime, CDNs, and all other external traffic to the network.
  if(!url.href.startsWith(self.registration.scope))return;
  const isSource=url.pathname.includes('/src/');
  const isHtml=request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/');
  if(isSource||isHtml){
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(
    caches.match(request).then(hit=>hit||fetch(request).then(response=>{
      if(response&&response.ok){
        const copy=response.clone();
        caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));
      }
      return response;
    }))
  );
});
