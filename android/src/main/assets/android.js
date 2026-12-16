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
  async function playOffers(info,session){
    const note=document.createElement('p'), plans=document.createElement('div');
    note.setAttribute('role','status');info.append(note,plans);
    const uid=session.user.id,bridge=window.KMWPlay;
    async function server(token){
      if((await KMAuth.getSession())?.user.id!==uid)throw Error();
      const {data,error}=await KMAuth.client().functions.invoke('google-purchase',{body:token?{token}:{prepare:true}});
      if(error||!data?.owner)throw Error();
      return data;
    }
    const error=()=>{plans.replaceChildren();note.textContent='Vérification indisponible. Réessaie de restaurer ton achat avant de payer à nouveau.'};
    const button=(parent,title,fn)=>{
      const b=document.createElement('button');b.type='button';b.className='secondary-button';
      b.textContent=title;b.onclick=fn;parent.append(b);return b;
    };
    button(info,'Gérer ou résilier sur Google Play',()=>{
      bridge.postMessage(JSON.stringify({action:'manage'}));
    });
    bridge.onmessage=e=>{
      try{
        if(JSON.parse(e.data).manageUnavailable) {
          note.textContent='Ouvre le Play Store, puis Paiements et abonnements pour retrouver ton abonnement.';
        }
      }catch{}
    };
    try{
      const {owner}=await server();
      const send=(action,id)=>bridge.postMessage(JSON.stringify({owner,action,id}));
      button(info,'Restaurer mes achats Google Play',()=>send('connect'));
      bridge.onmessage=async e=>{
        try{
          plans.replaceChildren();
          const msg=JSON.parse(e.data);
          if(msg.token){
            const result=await server(msg.token);
            note.textContent=result.active?'Abonnement vérifié. Ouvre Mes profils.':'Aucun droit actif pour cet achat.';
          }else if('empty' in msg || 'cancel' in msg){
            const r=await server();
            if(r.canBuy)send('offers');
            else note.textContent=r.hasSubscription
              ? 'Un abonnement est déjà associé à ton compte.'
              : 'Les nouveaux abonnements Google Play sont momentanément indisponibles.';
          }else if(msg.prices){
            note.textContent='Accès famille. Renouvellement automatique chaque mois. Annule dans Google Play avant la prochaine échéance, ou avant la fin de l’essai pour éviter le premier paiement. L’audio et le téléchargement des invocations sont réservés aux abonnements payants.';
            for(const [id,price] of Object.entries(JSON.parse(msg.prices))){
              const count=id.slice(-1);
              button(plans,count+' enfant'+(count==='1'?'':'s')+' · '+price,async()=>{
                plans.replaceChildren();
                try{const r=await server();if(!r.canBuy||r.owner!==owner)throw Error();send('buy',id)}catch{error()}
              });
            }
          }else if(msg.manageUnavailable)note.textContent='Ouvre le Play Store, puis Paiements et abonnements pour retrouver ton abonnement.';
          else if('pending' in msg)note.textContent='Paiement en attente. Ne renouvelle pas ton achat.';
          else if('other' in msg)note.textContent='Utilise le compte parent associé à cet achat.';
          else error();
        }catch{error()}
      };
      send('connect');
    }catch{error()}
  }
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
    const login=document.getElementById('loginForm');
    if(login && /^\/Connexion\.dc(?:\.html)?$/i.test(location.pathname)){
      const create=document.createElement('button');
      create.type='button';create.id='kmw-create';create.textContent='Créer mon compte parent';
      create.style.cssText='width:100%;min-height:48px;margin:12px auto;border:1px solid #edc7d9;background:#fff5f9;color:#73385a;border-radius:20px;font:800 16px Nunito,system-ui';
      login.after(create);
      const dlg=document.createElement('dialog');
      dlg.setAttribute('aria-labelledby','signupTitle');
      dlg.style.cssText='margin:auto;width:min(90vw,420px);box-sizing:border-box;max-height:90dvh;overflow:auto;border:0;border-radius:25px;padding:21px;background:#fffaf6;color:#49325d;font:600 15px Nunito,system-ui';
      dlg.innerHTML=`<form id="kmw-parent" style="display:grid;gap:12px">
        <h2 id="signupTitle" style="margin:0">Mon compte parent</h2>
        <div>Inscription gratuite, sans carte bancaire. Le compte seul ne débloque pas les contenus Premium.</div>
        <label>Ton prénom<input class="field-input" name="first" autocomplete="given-name" required maxlength="60"></label>
        <label>Ton e-mail<input class="field-input" name="email" type="email" autocomplete="email" required></label>
        <label>Ton mot de passe · 8 caractères minimum<input class="field-input" name="pass" type="password" minlength="8" autocomplete="new-password" required></label>
        <label><input type="checkbox" required> Je suis le parent ou le responsable légal.</label>
        <a href="/Confidentialite.dc.html">Confidentialité et données personnelles</a>
        <button type="submit" class="primary-button pink">Créer mon compte</button>
        <div role="status" aria-live="polite"></div>
        <button type="button" class="secondary-button">Revenir à la connexion</button>
      </form>`;
      document.body.append(dlg);
      const form=dlg.querySelector('form'), btn=form.querySelector('[type=submit]'), msg=form.querySelector('[role=status]');
      dlg.addEventListener('close',()=>{form.elements.pass.value=''});
      form.querySelector('[type=button]').onclick=()=>dlg.close();
      create.onclick=()=>dlg.showModal();
      form.onsubmit=async e=>{
        e.preventDefault();if(btn.disabled)return;
        const name=form.elements.first.value.trim(), email=form.elements.email.value.trim();
        if(!name){msg.textContent='Écris ton prénom.';return}
        btn.disabled=true;msg.textContent='Création du compte…';
        try{
          const data=await KMAuth.signup({name,email,password:form.elements.pass.value,planCode:''});
          form.elements.pass.value='';document.querySelector('#email').value=email;
          if(data.session){sessionStorage.removeItem('km-guest-mode');location.replace('/Compte.dc.html');return}
          msg.textContent='Vérifie tes e-mails et confirme ton adresse, puis reviens te connecter ici. Si tu as déjà un compte, utilise ton mot de passe habituel.';
          msg.scrollIntoView({block:'nearest'});
        }catch(err){msg.textContent=window.KMAuth?.friendlyError(err)||'Vérifie ta connexion puis réessaie.'}
        finally{btn.disabled=false}
      };
      if(url.searchParams.has('creer'))create.click();
    }
    const addEntry=()=>{
      const link=document.querySelector('.km-guest-login');
      if(!link)return false;
      if(!document.querySelector('#kmw-join')){
        const join=document.createElement('a');join.href='/Connexion.dc.html?creer=1';join.target='_top';join.id='kmw-join';
        join.textContent='Créer un compte';join.style.cssText='display:grid;place-items:center;padding:0 12px;min-height:44px;background:#9f3a71;color:white;border-radius:15px;text-decoration:none;font:800 14px Nunito,system-ui';
        link.after(join);
      }
      return true;
    };
    if(!addEntry() && sessionStorage.getItem('km-guest-mode')==='1'){
      const observer=new MutationObserver(()=>{if(addEntry())observer.disconnect()});
      observer.observe(document.body,{subtree:true,childList:true});setTimeout(()=>observer.disconnect(),12000);
    }
    const scan=document.querySelector('#scanZone strong');
    if(scan)scan.textContent='Choisir une photo de mon dessin';
    document.querySelector('#scanFile')?.removeAttribute('capture');
    const card = document.querySelector('.subscription-card');
    if (card) {
      const info=document.createElement('div');
      info.className='kmw-access';
      info.innerHTML='<p>Le compte parent est gratuit. Les contenus Premium nécessitent un abonnement actif.</p><a href="/Connexion.dc.html">Se connecter</a><a href="/Profils.dc.html">Mes profils</a><a href="/Application.dc.html?section=today&guest=1">Retour à la découverte</a>';
      card.append(info);
      if(window.KMWPlay){
        const deletionForm=document.querySelector('#deletionForm');
        if(deletionForm){
          const cancellation=document.createElement('p');
          cancellation.textContent='Un abonnement Google Play reste actif après suppression du compte. Pour arrêter son renouvellement, utilise « Gérer ou résilier sur Google Play » dans la rubrique abonnement.';
          deletionForm.before(cancellation);
        }
      }
      KMAuth.getSession().then(session=>{
        if(!session){
          const a=document.createElement('a');a.href='/Connexion.dc.html?creer=1';a.textContent='Créer mon compte parent';info.append(a);return;
        }
        info.querySelector('a').remove();
        if(window.KMWPlay)playOffers(info,session);
        else info.querySelector('p').append(' Les nouveaux achats ne sont pas encore disponibles sur Android.');
      }).catch(()=>{});
    }
  });
})();