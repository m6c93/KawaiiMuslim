(() => {
  'use strict';
  if (window.KMDiscovery) return;
  const params = new URLSearchParams(location.search);
  const guest = params.get('guest') === '1' || sessionStorage.getItem('km-guest-mode') === '1';
  const library = '/Decouverte.dc.html';
  const routes = {
    '/books/tawakkul.html':'/books/tawakkul-decouverte.html',
    '/books/miracles-du-coran.html':'/books/miracles-decouverte.html',
    '/books/hijabi-girls.html':'/books/hijabi-decouverte.html'
  };
  // The reader, home and activities share the same parent offer and checkout.
  const offers = {
    home: ['Une activité pour chaque moment', 'Un livre avant de dormir, une lettre à tracer ou un coloriage à inventer. Tout est réuni dans une seule appli pour la famille.', '/brand/mobile/aya-mimi-welcome.webp'],
    bow: ['Le nœud de Mimi', 'Choisissez les couleurs et les motifs. Une fois le dessin terminé, Mimi peut porter cette création dans son dressing sur cet appareil.', '/mon-mimi/atelier-noeud.svg'],
    drawing: ['Dessin libre', 'Une feuille blanche pour inventer un dessin avec les feutres, les tampons et les motifs de l’Atelier.', '/brand/mobile/aya-mimi-atelier.webp'],
    paper: ['Du papier à la galerie', 'Ajoutez une photo du dessin réalisé sur papier pour le retrouver avec les coloriages du même profil.', '/brand/mobile/aya-mimi-atelier.webp'],
    print: ['Un coloriage sur papier', 'Choisissez une page à imprimer et préparez les crayons pour une activité sans écran.', '/brand/mobile/cover-hijabi-girls.webp'],
    'aya-armure-de-lumiere': ['Aya et l’Armure de Lumière','Accompagnez Aya dans son aventure en donnant des couleurs à chaque scène du livre.', '/brand/mobile/coloring-armure-lumiere.webp'],
    'exploration-espace': ['Exploration de l’espace','Retrouvez les planètes du système solaire dans un album à colorier, sur écran ou sur papier.', '/brand/mobile/cover-exploration-espace.webp'],
    'animaux-du-coran': ['Les animaux du Coran','Découvrez les animaux cités dans le Coran et choisissez ensemble les couleurs de chaque illustration.', '/brand/mobile/cover-animaux-coran.webp'],
    'aliments-dans-le-coran': ['Les aliments dans le Coran','Explorez les aliments cités dans le Coran au fil des pages de cet album à colorier.', '/brand/mobile/cover-aliments-coran.webp'],
    'bubble-tea-time-hijabi': ['Bubble Tea Time Hijabi','Imaginez des tenues colorées et décorez-les avec les motifs vichy, sakura ou paillettes.', '/brand/mobile/coloring-bubble-tea.webp'],
    tawakkul: ['La suite de Tawakkul', 'Vous venez de lire les 5 premières pages. Poursuivez l’histoire d’Aya et Mimi et retrouvez tous les livres de la bibliothèque.', '/brand/discovery/tawakkul-1.jpg'],
    miracles: ['Les miracles du Coran', 'Continuez après ces 5 pages et explorez ensemble les 15 signes de la création dans le livre complet.', '/brand/mobile/library-cover.webp'],
    invocations: ['Les invocations du quotidien', 'Retrouvez toutes les cartes, écoutez les invocations et gardez les fiches à imprimer. L’invocation de la semaine reste gratuite.', '/books/invocations-decouverte/image-01.jpeg'],
    hijabi: ['Tout l’atelier créatif', 'Retrouvez les six albums, le dessin libre et les pages à imprimer. Les deux premiers dessins restent gratuits.', '/brand/mobile/cover-hijabi-girls.webp'],
    letters: ['Après Alif, Bâ et Tâ', 'Découvrez les 25 lettres suivantes. Puis passez aux syllabes, aux dictées et aux premières histoires à déchiffrer.', '/brand/app-illustrations/lettres.webp'],
    quran: ['Le jardin des 114 sourates', 'Après Al-Fâtiha, écoutez et répétez les autres sourates et accompagnez votre enfant dans ses révisions.', '/brand/app-illustrations/coran.webp'],
    mimi: ['Les collections de Mimi', 'Retrouvez les tenues assorties, la collection Sakura et de nouvelles ambiances pour la chambre. Les soins restent gratuits.', '/mon-mimi/collection-sakura.png'],
    garden: ['Le jardin de Mimi', 'Plantez les autres variétés, découvrez la fleur de saison et composez des bouquets avec les fleurs récoltées.', '/mon-mimi/mimi-accueil.webp'],
    prophets: ['Les 25 prophètes en famille', 'Après Adam, Idris et Nuh, découvrez les 22 autres histoires. Retrouvez aussi les récitations et les cartes à télécharger.', '/brand/app-illustrations/prophetes.webp'],
    flight: ['Les voyages de Mimi Fly', 'Deux tenues et deux paysages supplémentaires sont inclus dans la formule Famille. La course et les records restent gratuits.', '/applications/mimi/icon-192.png']
  };
  // The tour uses only public discovery pages and covers.
  const tour = [
    ['/brand/discovery/tawakkul-2.jpg','Un extrait de Tawakkul'],
    ['/brand/discovery/hijabi-1.jpg','Une page à colorier de Hijabi Girls'],
    ['/applications/salah/art/sit.webp','Les gestes de la prière'],
    ['/brand/app-illustrations/lettres.webp','Les 28 lettres, les sons et les dictées'],
    ['/brand/app-illustrations/coran.webp','Écouter et répéter les 114 sourates'],
    ['/mon-mimi/mimi-accueil.webp','La chambre et les tenues de Mimi']
  ];
  const albums = ['aya-armure-de-lumiere','exploration-espace','animaux-du-coran','aliments-dans-le-coran','bubble-tea-time-hijabi'];
  function preview(sheet,key,art,title){
    const wrap=sheet.querySelector('.km-preview'), img=wrap.querySelector('img');
    const intro=key==='home' ? tour : [[art,title], ...tour.filter(([src])=>src!==art)];
    const frames=albums.includes(key) || key==='hijabi' ?
      [[art,title],...['hijabi',...albums].filter(k=>k!==key).map(k=>[offers[k][2],offers[k][0]])] :
      key==='bow' ? [[art,title],['/mon-mimi/mimi-accueil.webp','Retrouvez la création dans le dressing de Mimi'],...tour.slice(0,2)] : intro;
    let index=0, timer;
    const play=wrap.querySelector('.km-play');
    function show(i) {
      index=(i+frames.length)%frames.length;
      const [src,caption]=frames[index];
      img.hidden=false;
      img.onerror=()=>{img.hidden=true;};
      img.src=src;img.alt=caption;
      img.getAnimations?.().forEach(a=>a.cancel());
      if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        img.animate?.([{opacity:0.3,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'});
      wrap.querySelector('figcaption').textContent=(index+1)+' / '+frames.length+' · '+caption;
    }
    function stop(){
      clearInterval(timer);timer=null;
      play.textContent='Lancer la démo ▶';
    }
    play.onclick=()=>{
      if(timer){stop();return;}
      play.textContent='Pause Ⅱ';
      show(index+1);
      timer=setInterval(()=>{if(!sheet.open || document.hidden){stop();return;}show(index+1);if(index===0)stop();},2900);
    };
    wrap.querySelector('.km-back').onclick=()=>{stop();show(index-1);};
    wrap.querySelector('.km-forward').onclick=()=>{stop();show(index+1);};
    sheet.addEventListener('close',stop,{once:true});
    show(0);
  }
  function openUnlock(context,selected) {
    const book = location.pathname.match(/\/books\/([a-z]+)-decouverte\.html$/);
    const key = Object.hasOwn(offers,context) ? context : book?.[1] || 'home';
    let [title,copy,art] = offers[key] || offers.home;
    if(selected?.title && key==='home'){
      title=String(selected.title).slice(0,100);
      copy=selected.coloring ? 'Retrouvez ce dessin dans l’Atelier et imprimez-le pour le colorier sur papier.' : 'Retrouvez ce livre en entier et poursuivez la lecture à votre rythme dans la bibliothèque.';
      if(selected.art)art=selected.art;
    }
    let sheet = document.getElementById('km-discovery-unlock');
    if (!sheet) {
      sheet = document.createElement('dialog'); sheet.id = 'km-discovery-unlock';
      sheet.setAttribute('aria-labelledby','km-unlock-title');
      sheet.innerHTML = '<button type="button" class="km-unlock-close" aria-label="Fermer" autofocus>×</button><div class="km-unlock-content"><h2 id="km-unlock-title"></h2><figure class="km-preview"><div><button class="km-back" type="button" aria-label="Aperçu précédent">‹</button><img alt=""><button class="km-forward" type="button" aria-label="Aperçu suivant">›</button></div><figcaption></figcaption><button class="km-play" type="button">Lancer la démo ▶</button></figure><p class="family-copy"></p></div><div class="km-unlock-actions"><a class="km-unlock-primary" target="_top"></a><p class="km-unlock-price"></p><button type="button" class="km-unlock-continue">Continuer gratuitement</button></div>';
      document.body.appendChild(sheet);
      sheet.querySelector('.km-unlock-close').onclick = sheet.querySelector('.km-unlock-continue').onclick = () => sheet.close();
      sheet.addEventListener('click', e => { if(e.target === sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();} });
    }
    if(sheet.open)return;
    preview(sheet,selected?.title && key==='home'?'item':key,art,title);
    sheet.querySelector('#km-unlock-title').textContent=title;
    sheet.querySelector('.family-copy').textContent=copy;
    const action=sheet.querySelector('.km-unlock-primary');
    const price=sheet.querySelector('.km-unlock-price');
    const resume={
      tawakkul:'/books/tawakkul.html?leaf=5',
      miracles:'/books/miracles-du-coran.html?leaf=6',
      hijabi:'/books/hijabi-girls.html'
    }[book?.[1]];
    const next=resume ? '&next='+encodeURIComponent(resume) : '';
    action.href='/Inscription.dc.html?essai=1'+next+'#signupForm';
    action.textContent='Essayer 7 jours gratuitement';
    price.textContent='Puis 4,99 € par mois pour 1 enfant. Renouvellement automatique. Carte demandée. Annulation possible avant le 8ᵉ jour.';
    if (isAppleTrial()) {
      action.href='#essai-apple';
      action.textContent='Voir les formules Apple';
      price.textContent='7 jours gratuits pour les nouveaux abonnés éligibles. Prix et renouvellement affichés avant confirmation.';
      window.KMApple?.products?.().then(({products})=>{
        const product=products.find(item=>item.id==='com.kawaiimuslimworld.family1.monthly');
        if(!product?.price || !sheet.open)return;
        const trial=product.isEligibleForIntroOffer!==false;
        price.textContent=(trial?'7 jours gratuits si éligible, puis ':'')+product.price+' par mois pour 1 enfant. Renouvellement automatique.';
      }).catch(()=>{});
    } else if(window.KMAuth?.getSession) {
      window.KMAuth.getSession().then(session=>{
        if(session && !isAppleTrial() && sheet.open){
          action.href='/Compte.dc.html?abonnement=requis'+next;
          action.textContent='Voir mes formules';
          price.textContent='À partir de 4,99 € par mois pour 1 enfant. Essai selon éligibilité.';
        }
      }).catch(()=>{});
    }
    sheet.showModal();
    sheet.querySelector('.km-unlock-content').scrollTop=0;
  }
  function fromCard(trigger){
    const title=trigger.dataset.offerTitle || trigger.getAttribute('aria-label')?.replace(/^Découvrir /,'');
    const source=trigger.parentElement?.querySelector('img')?.src;
    const slug=trigger.dataset.offerSlug || albums.find(k=>offers[k][0].replace(/[’']/g,'')===title?.replace(/[’']/g,''));
    openUnlock(Object.hasOwn(offers,slug)?slug:'home',{title,art:source,coloring:trigger.dataset.offerType==='drawing'});
  }
  window.KMDiscovery = {openUnlock,fromCard};
  window.addEventListener('click',e=>{
    if(e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    const link=e.target.closest?.('.km-guest-signup.km-trial-link,.discovery-trial,.ios-home-trial');
    if(!link)return;
    e.preventDefault();e.stopImmediatePropagation();
    openUnlock('home');
  },true);
  document.addEventListener('click',event=>{
    const button=event.target.closest?.('[data-family-offer]');
    if(!button)return;
    event.preventDefault();
    openUnlock(button.dataset.familyOffer);
  });
  function isAppleTrial() {
    return Boolean(window.KMApple || window.webkit?.messageHandlers?.kmShell);
  }
  async function showAppleOffer() {
    try {
      const offer = await import("/km-apple-offer.js?v=family-flow-3");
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
    .km-apple-offer .km-offer-signin{display:block;padding:12px 0;font-weight:800}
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
    #km-discovery-unlock{color:#523646;background:#fffaf2;border:1px solid #e6ced3;padding:22px;max-width:418px;font:600 16px/1.45 Nunito,system-ui,sans-serif;box-shadow:0 12px 60px #48253529}
    #km-discovery-unlock img{width:98px;height:95px;object-fit:contain;display:block;margin:10px auto 4px;border-radius:12px}
    #km-discovery-unlock img[hidden]{display:none}
    #km-discovery-unlock .family-kicker{display:block;color:#894265;letter-spacing:1.75px;font-size:11px;font-weight:900;margin:0 25px}
    #km-discovery-unlock h2{color:inherit;font:850 24px/1.15 Nunito,system-ui,sans-serif;margin:12px 0 8px;letter-spacing:-.4px}
    #km-discovery-unlock p{margin:0;color:inherit;font:600 15px/1.4 Nunito,system-ui,sans-serif}
    #km-discovery-unlock .km-unlock-primary{color:white;background:#91395f;text-decoration:none;font:850 16px/1.23 Nunito,system-ui,sans-serif;border-radius:16px}
    #km-discovery-unlock .km-unlock-price{font-size:12px;line-height:1.35;color:#705463;padding:9px 0 0;border:none}
    #km-discovery-unlock .km-unlock-continue{background:none;color:#37685a;font:800 14px/1.2 Nunito,system-ui,sans-serif;box-shadow:none;padding:6px;border:none}
    #km-discovery-unlock button{cursor:pointer}
    #km-discovery-unlock .km-unlock-close:focus-visible{outline:2px solid #884363;outline-offset:-6px}
    #km-discovery-unlock .km-unlock-close:not(:focus-visible){outline:none}
    #km-discovery-unlock .km-unlock-actions{display:block}
    html.km-reader-turned dialog.km-apple-offer {
      position:fixed;inset:50% auto auto 50%;margin:0;box-sizing:border-box;
      transform:translate(-50%,-50%) rotate(90deg);
      width:min(590px,calc(100dvh - 106px));max-width:none;max-height:calc(100vw - 30px)
    }
    html.km-reader-turned #km-discovery-unlock{
      inset:50% auto auto 50%!important;margin:0!important;
      transform:translate(-50%,-50%) rotate(90deg);width:min(700px,calc(100dvh - 106px))!important;
      max-height:calc(100vw - 24px);max-width:none;
    }
    @media(max-height:520px) and (min-width:500px){
      #km-discovery-unlock[open]{display:grid;grid-template-columns:1.15fr 1fr;align-items:center;gap:14px;max-width:700px;padding:20px 34px 16px 16px}
      #km-discovery-unlock .km-unlock-content,#km-discovery-unlock .km-unlock-actions{max-height:calc(100dvh - 80px);overflow:auto;border:0;padding:0}
      #km-discovery-unlock h2{font-size:20px}
      #km-discovery-unlock img{width:58px;height:58px;margin:6px auto}
      #km-discovery-unlock p{font-size:14px}
      #km-discovery-unlock .km-unlock-close{top:0;right:0;width:36px;height:36px}
    }
      html.km-reader-turned #km-discovery-unlock[open]{display:grid;grid-template-columns:1.15fr 1fr;align-items:center;gap:14px;max-width:700px;padding:20px 34px 16px 16px}
      html.km-reader-turned #km-discovery-unlock .km-unlock-content,html.km-reader-turned #km-discovery-unlock .km-unlock-actions{max-height:calc(100vw - 80px);overflow:auto;border:0;padding:0}
      html.km-reader-turned #km-discovery-unlock h2{font-size:20px}
      html.km-reader-turned #km-discovery-unlock img{width:58px;height:58px;margin:6px auto}
      html.km-reader-turned #km-discovery-unlock p{font-size:14px}
      html.km-reader-turned #km-discovery-unlock .km-unlock-close{top:0;right:0;width:36px;height:36px}
    #km-discovery-unlock h2{margin:5px 25px 10px}
    #km-discovery-unlock .km-preview{margin:0 0 8px;padding:8px 4px 0;background:#fff0ce;border-radius:20px}
    #km-discovery-unlock .km-preview>div{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center}
    #km-discovery-unlock .km-preview img{width:100%;height:clamp(92px,21dvh,168px);margin:0 auto 6px;object-fit:contain}
    #km-discovery-unlock .km-preview button{height:44px;background:transparent;border:0;border-radius:15px;box-shadow:none;padding:0;color:#76415b;font:800 30px/1 Nunito,system-ui}
    #km-discovery-unlock .km-preview button:hover{background:#fffcf5}
    #km-discovery-unlock .km-preview .km-play{font-size:14px;padding:0 9px}
    #km-discovery-unlock .km-preview figcaption{font-size:13px;font-weight:800}
    #km-discovery-unlock .km-preview img[hidden]{display:block!important;visibility:hidden}
    #km-discovery-unlock .km-unlock-close{position:absolute;top:3px;right:4px;width:44px;height:44px}
    @media(max-height:540px){#km-discovery-unlock .km-preview img{height:76px}#km-discovery-unlock .km-preview{margin:0}}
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
      else if(path==='/LivreColoriage.dc.html'){e.preventDefault();e.stopImmediatePropagation();if(u.searchParams.get('book')==='hijabi-girls')location.href='/books/hijabi-decouverte.html?guest=1';else openUnlock(u.searchParams.get('book'));}
      else if(u.hash==='#tarifs'||link.classList.contains('km-guest-pill')){e.preventDefault();e.stopImmediatePropagation();openUnlock();}
      else if(path==='/books/colorie-ecris-apprends.html'||path==='/applications/coran/'||path==='/applications/coran/index.html'){if(u.searchParams.get('guest')!=='1'){e.preventDefault();e.stopImmediatePropagation();u.searchParams.set('guest','1');location.href=u.href;}}
    },true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
