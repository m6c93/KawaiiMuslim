/* One short channel code follows the link. No visitor IDs, storage or ad pixels. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const known = new Set(['instagram','tiktok','youtube','bio','accueil','boutique','partenaire','qr','direct','partage','appli']);
  const path = '/applications/kawaii-muslim-story/';
  const reader = location.pathname === path || location.pathname === path+'index.html';
  const episode = params.get('episode');
  let source = params.get('aya_source') || (reader ? params.get('utm_source') : '');
  if (!known.has(source)) source = reader ? 'direct' : '';
  if (!reader && !source) {
    const account = params.get('next');
    if (account?.startsWith('/Compte.dc.html?')) {
      const via = new URL(account,location.origin).searchParams.get('aya_source');
      if (known.has(via)) source = via;
    }
  }
  const link = input => {
    if (!source) return input;
    const url = new URL(input,location.origin);
    if (url.origin !== location.origin || ![path,'/Inscription.dc.html','/Connexion.dc.html','/Compte.dc.html','/Profils.dc.html'].includes(url.pathname)) return input;
    url.searchParams.set('aya_source',source);
    return url.pathname+url.search+url.hash;
  };
  const counted = new Set();
  function event(name) {
    if (!reader || !source || counted.has(name) || !/^(?:view_[123]|start_[123]|finish_[123]|read_[123]|offer_4|trial_click)$/.test(name)) return;
    if (params.get('preview') === '1' || location.hostname !== 'www.kawaiimuslimworld.com' ||
        navigator.globalPrivacyControl || navigator.doNotTrack === '1' || document.prerendering) return;
    const cfg = window.KM_CONFIG;
    if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) return;
    counted.add(name);
    // Aggregate counters only. A reporting outage must never block the audio or navigation.
    try {
      fetch(cfg.supabaseUrl+'/rest/v1/rpc/track_aya_event',{
        method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
        headers:{apikey:cfg.supabaseAnonKey,'Content-Type':'application/json'},
        body: JSON.stringify({p_source:source,p_step:name})
      }).catch(()=>{});
    } catch {}
  }
  window.KMAya = {link,event,source};
  if (reader && /^[123]$/.test(episode)) {
    const count = () => { if (!document.hidden) event('view_'+episode); };
    count();
    document.addEventListener('visibilitychange',count);
  }
})();
