(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const guest = params.get('guest') === '1' || sessionStorage.getItem('km-guest-mode') === '1';
  const library = '/Decouverte.dc.html';
  const routes = {
    '/books/tawakkul.html':'/books/tawakkul-decouverte.html',
    '/books/miracles-du-coran.html':'/books/miracles-decouverte.html',
    '/books/hijabi-girls.html':'/books/hijabi-decouverte.html'
  };
  function openUnlock(context) {
    let sheet = document.getElementById('km-discovery-unlock');
    if (!sheet) {
      sheet = document.createElement('dialog'); sheet.id = 'km-discovery-unlock';
      sheet.setAttribute('aria-labelledby','km-unlock-title');
      sheet.innerHTML = `<button class="km-unlock-close" aria-label="Fermer">×</button><div class="km-unlock-content"><h2 id="km-unlock-title">La découverte continue…</h2><p>Des histoires à partager, des activités pour apprendre et de beaux moments en famille.</p><ul><li>Les livres et leurs histoires complètes</li><li>Tous les coloriages et l’atelier créatif</li><li>Les invocations et les activités éducatives</li></ul><p class="km-unlock-price">À partir de <strong>4,99 € / mois</strong><br><small>Pour 1 enfant · consulte les formules et leurs conditions.</small></p></div><div class="km-unlock-actions"><a class="km-unlock-primary" href="/Compte.dc.html?abonnement=requis">7 jours gratuits</a><button class="km-unlock-continue">Continuer la découverte</button></div>`;
      document.body.appendChild(sheet);
      sheet.querySelector('.km-unlock-close').onclick = sheet.querySelector('.km-unlock-continue').onclick = () => sheet.close();
      sheet.addEventListener('click', e => { if(e.target === sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();} });
    }
    if (window.KMApple) {
      sheet.querySelector(".km-unlock-primary").href = "#essai-apple";
      const price = sheet.querySelector('.km-unlock-price');
      price.textContent = "7 jours gratuits pour les nouveaux abonnés éligibles.";
      window.KMApple.products().then(({products})=>{
        const product=products.find(item=>item.id==='com.kawaiimuslimworld.family1.monthly');
        if(product) price.textContent = `7 jours gratuits si éligible, puis ${product.price} / mois pour 1 enfant`;
      }).catch(()=>{});
    }
    sheet.querySelector('#km-unlock-title').textContent=context==='letters'?'Bravo pour ces premières lettres !':context==='quran'?'Lire les autres sourates en famille':'La découverte continue…';
    if(!sheet.open) sheet.showModal();
  }
  window.KMDiscovery = {openUnlock};
  function isAppleTrial() {
    return Boolean(window.KMApple || window.webkit?.messageHandlers?.kmShell);
  }
  async function showAppleOffer() {
    try {
      const offer = await import("/km-apple-offer.js?v=inline-1");
      await offer.openAppleOffer();
    } catch (error) {
      console.error("Chargement de l’offre Apple", error);
      window.alert("Impossible d’ouvrir les formules Apple. Vérifie ta connexion et réessaie.");
    }
  }
  window.addEventListener("click", event => {
    if (!isAppleTrial()) return;
    const link = event.target.closest?.("a,button");
    if (!link || !(link.matches(".ios-home-trial,.km-trial-link,.discovery-trial,.km-unlock-primary,#signupTrialLink") || link.hash === "#essai-apple")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    showAppleOffer();
  }, true);
  function openRequestedOffer() {
    if (location.hash !== "#essai-apple" || !isAppleTrial()) return;
    history.replaceState(history.state, "", location.pathname + location.search);
    showAppleOffer();
  }
  window.addEventListener("hashchange", openRequestedOffer);
  function mount() {
    const style=document.createElement('style');style.textContent=`
    dialog.km-apple-offer{box-sizing:border-box;width:min(400px,calc(100% - 28px));max-height:85dvh;overflow:auto;margin:auto;padding:20px;border:1px solid #e8ccdc;border-radius:22px;background:#fffaf2;color:#59384b;font:600 15px/1.45 Nunito,system-ui;text-align:left}
    dialog.km-apple-offer::backdrop{background:#39223a88}
    .km-apple-offer h2{margin:4px 44px 4px 0;font:800 24px/1.15 "Baloo 2",system-ui}
    .km-apple-offer .km-offer-close{float:right;width:44px;height:44px;border:0;border-radius:50%;background:#f8e8ee;color:#693c54;font-size:26px}
    .km-offer-plans{display:grid;gap:8px;clear:both}
    .km-offer-plans button{display:grid;gap:2px;width:100%;padding:10px 12px;border:1px solid #c786a3;border-radius:14px;background:#fff;color:#75364f;text-align:left;font:800 16px/1.35 Nunito,system-ui}
    .km-offer-plans strong{color:#493047}
    .km-apple-offer [hidden]{display:none!important}
    .km-apple-offer a{color:#75364f;text-decoration:underline}
    .km-apple-offer .km-offer-terms{font-size:12px}

    #km-discovery-unlock{box-sizing:border-box;width:calc(100% - 28px);max-width:460px;max-height:90dvh;overflow:auto;border:1px solid #edd4e3;border-radius:28px;background:#fff8ee;color:#49335f;padding:32px 24px 20px;font:16px/1.5 Nunito,system-ui;text-align:center}
    #km-discovery-unlock::backdrop{background:#34223c88}#km-discovery-unlock h2{font:800 29px/1.1 'Baloo 2',system-ui;margin:8px 0 16px}.km-unlock-close{position:absolute;right:8px;top:8px;border:0;background:transparent;color:#49335f;font-size:28px;width:44px;height:44px}#km-discovery-unlock ul{text-align:left;padding-left:22px;font-size:14px}#km-discovery-unlock li{margin:8px 0}.km-unlock-price{padding:16px 0;border-top:1px solid #efdce5}.km-unlock-price small{font-size:12px}.km-unlock-primary,.km-discovery-entry{display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:16px;padding:6px 16px;background:linear-gradient(110deg,#c64d8e,#a654a3);color:white;text-decoration:none;font-weight:800}.km-unlock-continue{display:block;margin:10px auto 0;min-height:44px;border:0;background:transparent;color:#80527c;font-weight:800}.km-discovery-entry{order:12;margin-top:16px;background:#fff0f5;color:#965081;border:1px solid #e9bfd6}.km-discovery-note{order:13;text-align:center;color:#806c86;font:12px/1.4 system-ui;margin:8px 0}

    #km-discovery-unlock{position:fixed!important;inset:0!important;margin:auto!important;width:calc(100% - 32px);max-width:520px;max-height:calc(100dvh - 32px);padding:28px 20px 16px;overflow:hidden}
    #km-discovery-unlock[open]{display:flex;flex-direction:column;gap:12px}
    #km-discovery-unlock .km-unlock-content{min-height:0;overflow:auto;overscroll-behavior:contain;padding-top:8px}
    #km-discovery-unlock .km-unlock-actions{flex:none;padding-top:12px;border-top:1px solid #efdce5}
    #km-discovery-unlock .km-unlock-close{z-index:2;flex:none;background:#fff8ee;border-radius:50%}
    #km-discovery-unlock .km-unlock-primary{box-sizing:border-box;min-height:48px}
    #km-discovery-unlock .km-unlock-continue{margin:4px auto 0;min-height:44px}
    @media(max-height:560px){#km-discovery-unlock{max-width:min(620px,calc(100vw - 128px - var(--km-safe-left,0px) - var(--km-safe-right,0px)));padding:12px 18px;gap:6px}#km-discovery-unlock h2{font-size:22px;margin:4px 30px 8px}#km-discovery-unlock .km-unlock-content{font-size:13px;padding-top:0}#km-discovery-unlock ul{font-size:13px;margin:8px 0}#km-discovery-unlock li{margin:2px 0}#km-discovery-unlock .km-unlock-price{margin:8px 0 0;padding:6px 0 0}#km-discovery-unlock .km-unlock-actions{display:flex;align-items:center;gap:10px;padding-top:6px}#km-discovery-unlock .km-unlock-primary,#km-discovery-unlock .km-unlock-continue{flex:1;margin:0;font-size:13px}}
    `;document.head.appendChild(style);
    openRequestedOffer();
    if(decodeURIComponent(location.pathname)==='/Connexion.dc.html'){
      const form=document.getElementById('loginForm');
      if(form&&!document.getElementById('km-discovery-entry')){
        const link=document.createElement('a');link.id='km-discovery-entry';link.className='km-discovery-entry';link.href=library+'?guest=1';link.textContent='Découvrir gratuitement';form.appendChild(link);
        const note=document.createElement('p');note.className='km-discovery-note';note.textContent='Sans compte · livres, coloriages et activités offerts';link.after(note);
      }
    }
    if(!guest || /^\/applications\/coran(?:\/|$)/.test(location.pathname))return;
    sessionStorage.setItem('km-guest-mode','1');
    for(const [selector,label] of [['.coran .badge','Al-Fâtiha offerte'],['.arabic .badge','3 lettres offertes']]){const badge=document.querySelector(selector);if(badge)badge.textContent=label;}
    document.addEventListener('click',e=>{
      const link=e.target.closest('a[href]');if(!link)return;
      const u=new URL(link.href,location.href);if(u.origin!==location.origin)return;
      let path=decodeURIComponent(u.pathname);
      if(path==='/books/colorie-ecris-apprends')path+='.html';
      if(routes[path]){e.preventDefault();e.stopImmediatePropagation();location.href=routes[path]+'?guest=1';}
      else if(path==='/LivreColoriage.dc.html'){e.preventDefault();e.stopImmediatePropagation();if(u.searchParams.get('book')==='hijabi-girls')location.href='/books/hijabi-decouverte.html?guest=1';else openUnlock();}
      else if(u.hash==='#tarifs'||link.classList.contains('km-guest-pill')){e.preventDefault();e.stopImmediatePropagation();openUnlock();}
      else if(path==='/books/colorie-ecris-apprends.html'||path==='/applications/coran/'||path==='/applications/coran/index.html'){if(u.searchParams.get('guest')!=='1'){e.preventDefault();e.stopImmediatePropagation();u.searchParams.set('guest','1');location.href=u.href;}}
    },true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
