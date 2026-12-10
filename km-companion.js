/* One companion per child. A small dressed portrait is reused by lightweight game and loading screens. */
(function(world){
  'use strict';
  if(world.KMCompanion)return;
  const forms={
    mimi:{species:'Oiseau',label:'Mimi',src:'/mon-mimi/welcome.webp'},
    'mimi-noeud':{species:'Oiseau',label:'Grand nœud',src:'/mon-mimi/pets/mimi-noeud.webp'},
    'chat-creme':{species:'Chat',label:'Chat crème'},'chat-lilas':{species:'Chat',label:'Chat lilas'},
    'chien-beagle':{species:'Chien',label:'Beagle'},'chien-spitz':{species:'Chien',label:'Spitz'}
  };
  const id=value=>Object.hasOwn(forms,value)?value:'mimi';
  function src(value,pose='hello'){
    const key=id(value);
    return forms[key].src || '/mon-mimi/pets/'+key+'-'+pose+'.webp';
  }
  const dressKey='kmw.monmimi.dressing.v1',miniKey='companion.portrait.v1';
  function prefix(){
    const profile=world.KMActivityProgress;
    return profile?.scope && profile.isCurrent()?'kmw.monmimi.profile:'+profile.scope+':':null;
  }
  function signature(s){
    return JSON.stringify([2,id(s.companion),s.scarf,s.crest,s.plumage,s.accessory,s.ribbons,s.satchel,s.sakura]);
  }
  const readingMotion = new WeakMap();
  let lastReadingPulse;
  function signalReading(target, lastReviewedAt) {
    const scope = prefix();
    if (!scope || !target?.isConnected || document.hidden ||
        world.frameElement?.getAttribute('aria-hidden') === 'true' ||
        world.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const box = target.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom <= 0 || box.top >= world.innerHeight) return;
    const episode = scope + (lastReviewedAt ?? 'first');
    if (readingMotion.get(target) !== episode) {
      readingMotion.set(target, episode);
      target.animate?.([{rotate:'0deg'}, {rotate:'-4deg'}, {rotate:'4deg'}, {rotate:'-2deg'}, {rotate:'0deg'}],
        {duration:420, easing:'ease-in-out'});
    }
    if (lastReadingPulse === episode) return;
    const pulseKey = scope + 'care.quran-pulse.v1';
    try {
      if (localStorage.getItem('mimi-buzz') === 'off' || sessionStorage.getItem(pulseKey) === episode) return;
    } catch {}
    function remember() {
      lastReadingPulse = episode;
      try { sessionStorage.setItem(pulseKey, episode); } catch {}
    }
    try {
      const host = world.Capacitor || world.top?.Capacitor;
      if (host?.isNativePlatform?.() && host.isPluginAvailable?.('Haptics') && host.Plugins?.Haptics) {
        remember();
        Promise.resolve(host.Plugins.Haptics.impact({style:'LIGHT'})).catch(()=>{});
      } else if (world.navigator?.userActivation?.hasBeenActive !== false && world.navigator?.vibrate?.(22)) {
        remember();
      }
    } catch {}
  }
  function read(){
    let key='mimi',name='Mimi',portrait='',custom=false;
    try{
      const scope=prefix();
      if(scope){
        const s=JSON.parse(localStorage.getItem(scope+dressKey)||'{}')||{};
        key=id(s.companion);
        name=(typeof s.companionName==='string'?s.companionName:localStorage.getItem(scope+'names.bird.v1'))||'Mimi';
        const base={scarf:'menthe',crest:'nature',plumage:'original',accessory:'aucun',ribbons:'aucun',satchel:'aucun'};
        const dressed=key!=='mimi'||Object.entries(base).some(([part,initial])=>s[part] && s[part]!==initial);
        const cached=JSON.parse(localStorage.getItem(scope+miniKey)||'null');
        if(dressed && cached?.signature===signature(s) && /^data:image\/(webp|png);base64,[a-zA-Z0-9+/=]+$/.test(cached.src))portrait=cached.src;
        custom=key!=='mimi'||Boolean(portrait);
      }
    }catch{}
    return {key,name,custom,src:portrait||src(key)};
  }
  let player=null;
  function refresh(){
    const active=read(),html=document.documentElement;
    if(active.custom){
      html.style.setProperty('--km-loader-mimi','url("'+active.src+'")');
      html.style.setProperty('--km-companion-art','url("'+active.src+'")');
      html.dataset.petCompanion='selected';
      if(!player || player.src!==active.src){player=new Image();player.src=active.src;}
    }else{
      html.style.removeProperty('--km-loader-mimi');html.style.removeProperty('--km-companion-art');
      delete html.dataset.petCompanion;player=null;
    }
    for(const node of document.querySelectorAll('[data-companion-title]'))node.textContent=active.name==='Mimi'?'Mon Mimi':active.name;
    for(const node of document.querySelectorAll('[data-companion-name]'))node.textContent=active.name;
    for(const img of document.querySelectorAll('img[data-companion-art]')){
      if(!img.dataset.original)img.dataset.original=img.getAttribute('src');
      const target=active.custom?active.src:img.dataset.original;
      if(img.getAttribute('src')!==target)img.src=target;
    }
    if(world===world.top && world.KMActivityProgress?.isCurrent()){
      try{world.webkit?.messageHandlers?.kmShell?.postMessage({kind:'companionPortrait',model:active.key,name:active.name});}catch{}
    }
    world.dispatchEvent(new CustomEvent('km-companion-render',{detail:active.name}));
  }
  world.KMCompanion={forms,id,src,read,signature,refresh,miniKey,signalReading,player:()=>player?.complete && player.naturalWidth?player:null};
  refresh();document.addEventListener('DOMContentLoaded',refresh);world.addEventListener('pageshow',refresh);
  world.addEventListener('km-profile-selected',refresh);
  world.addEventListener('storage',e=>{
    if(!e.key||e.key==='km-active-profile-v2'||[dressKey,miniKey,'names.bird.v1'].some(k=>e.key.endsWith(':'+k)))refresh();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})(window);
