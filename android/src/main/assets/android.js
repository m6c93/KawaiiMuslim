(() => {
  const url = new URL(location.href);
  if (window === top && url.searchParams.has('kmw_launch')) {
    url.searchParams.delete('kmw_launch');
    // Only a routing hint. The usual server and profile checks still apply.
    if (!Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k))) {
      url.searchParams.set('guest','1');
    }
    history.replaceState(null,'',url);
  }
  const style = document.createElement('style');
  style.textContent = `
    #editorApp {grid-template-columns:minmax(0,1fr)!important}
    #editorApp .paint-header,#editorApp .paint-tools {min-width:0}
    @media(max-width:699px) and (orientation:portrait){
      #editorApp .paint-workspace,#editorApp .paint-tools{grid-template-columns:minmax(0,1fr)}
    }
    .km-unlock-price,.km-library-offer,#libraryOffer,#premiumDialog small,#premiumDialog h2+p,
    #prayerLocateButton,#prayerApproxButton,.km-guest-signup,a[href*="Inscription.dc" i],a[href*="presentation.html" i],
    .form-subtitle:has(a[href*="Inscription.dc" i]),
    .subscription-card > :not(h2):not(.kmw-access) {display:none!important}
    .kmw-access a{display:block;margin-top:14px;font-weight:bold;color:#593174}
  `;
  const show = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function(){
    if (this.id === 'km-discovery-unlock') {
      const link=this.querySelector('.km-unlock-primary');
      if(link){link.textContent='Se connecter en famille';link.href='/Connexion.dc.html';link.target='_top'}
    }
    if (this.id !== 'libraryOffer') return show.call(this);
    this.dispatchEvent(new Event('cancel',{cancelable:true}));
    if (confirm("Ce livre est réservé aux familles abonnées. Ouvrir la connexion parent ?"))
      top.location.href = '/Connexion.dc.html';
  };
  document.addEventListener('click',async event=>{
    const a=event.target.closest?.('a[download]');
    if (!a || !a.href.startsWith('blob:'+location.origin+'/') ||
        !/^invocation-.*\.png$/.test(a.download)) return;
    event.preventDefault();
    try {
      const blob=await (await fetch(a.href)).blob();
      if(blob.type!=='image/png'||blob.size>6000000)throw Error();
      const reader=new FileReader();
      reader.onload=()=>window.KMWCard.postMessage(reader.result.split(',')[1]);
      reader.readAsDataURL(blob);
    } catch {alert("La carte n’a pas pu être enregistrée.");}
  },true);
  const attach = () => {
    if (!document.documentElement) return false;
    document.documentElement.append(style);
    return true;
  };
  if (!attach()) {
    const watcher = new MutationObserver(() => {if (attach()) watcher.disconnect()});
    watcher.observe(document,{childList:true});
  }
  addEventListener('DOMContentLoaded', () => {
    const scan=document.querySelector('#scanZone strong');
    if(scan)scan.textContent='Choisir une photo de mon dessin';
    document.querySelector('#scanFile')?.removeAttribute('capture');
    const card = document.querySelector('.subscription-card');
    if (card) {
      const info=document.createElement('div');
      info.className='kmw-access';
      info.innerHTML='<p>Cette version donne accès à la découverte gratuite et aux abonnements famille déjà actifs.</p><a href="/Connexion.dc.html">Se connecter</a><a href="/Profils.dc.html">Mes profils</a><a href="/Application.dc.html?section=today&guest=1">Retour à la découverte</a>';
      card.append(info);
    }
  });
})();