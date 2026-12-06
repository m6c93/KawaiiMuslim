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
    #prayerLocateButton,#prayerApproxButton,.km-guest-signup,a[href*="Inscription.dc" i],a[href*="presentation.html" i],
    .form-subtitle:has(a[href*="Inscription.dc" i]),
    .subscription-card > :not(h2):not(.kmw-access) {display:none!important}
    .kmw-access a{display:block;margin-top:14px;font-weight:bold;color:#593174}
  `;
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
    const card = document.querySelector('.subscription-card');
    if (card) {
      const info=document.createElement('div');
      info.className='kmw-access';
      info.innerHTML='<p>Cette version donne accès à la découverte gratuite et aux abonnements famille déjà actifs.</p><a href="/Connexion.dc.html">Se connecter</a><a href="/Profils.dc.html">Mes profils</a><a href="/Application.dc.html?section=today&guest=1">Retour à la découverte</a>';
      card.append(info);
    }
  });
})();