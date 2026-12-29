(() => {
  const signup=document.querySelector('#signupForm');
  const form=signup||document.querySelector('#loginForm');
  if(!form)return;
  const email=form.querySelector('#email');
  const panel=document.createElement('section');
  panel.className='km-confirm-email';
  panel.hidden=true;
  panel.innerHTML=`<h3 tabindex="-1">Confirme ton adresse e-mail</h3>
    <p>Ouvre le lien de confirmation envoyé à <strong></strong>. Pense aussi à regarder tes courriers indésirables.</p>
    <p data-next></p>
    <button class="ghost-button" type="button" data-resend>Renvoyer le lien</button>
    <p role="status" aria-live="polite"></p>
    <button class="tiny-link" type="button" data-edit>Corriger mon adresse</button>
    <a class="tiny-link" href="/Connexion.dc.html">Adresse confirmée ? Se connecter</a>`;
  form.append(panel);
  const resend=panel.querySelector('[data-resend]');
  const status=panel.querySelector('[role=status]');
  const help=panel.querySelector('[data-next]');
  const edit=panel.querySelector('[data-edit]');
  const style=document.createElement('style');
  style.textContent=`
    .km-confirm-email[hidden],#signupForm.km-awaiting>:not(.km-confirm-email){display:none!important}
    .km-confirm-email{padding:18px;border:1px solid #e6c997;background:#fff9e8;color:#593c4c;border-radius:20px;line-height:1.55;overflow-wrap:anywhere}
    .km-confirm-email h3{margin:0 0 8px;font:800 24px/1.1 'Baloo 2',system-ui;color:inherit}
    .km-confirm-email button,.km-confirm-email a{min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;width:100%;margin:4px 0;color:#7b3959;font:800 15px/1.2 Nunito,sans-serif}
    .km-confirm-email [data-resend]{background:#803a5a;color:#fff;border:0;border-radius:14px;cursor:pointer}
    .km-confirm-email [data-resend]:disabled{background:#785666;cursor:default}
    .km-confirm-email [role=status]:empty{display:none}`;
  document.head.append(style);
  if(!signup)panel.querySelector('a').remove();
  let interval, address, redirect, ticket=0;
  function enableAfter(seconds){
    clearInterval(interval);
    const until=Date.now()+seconds*1000;
    function tick(){
      const remaining=Math.max(0,Math.ceil((until-Date.now())/1000));
      resend.disabled=remaining>0;
      resend.textContent=remaining ? 'Renvoyer dans '+remaining+' s' : 'Renvoyer le lien';
      if(!remaining)clearInterval(interval);
    }
    interval=setInterval(tick,1000);tick();
  }
  function hide(){
    ticket++;clearInterval(interval);panel.hidden=true;
    form.classList.remove('km-awaiting');
    if(signup){
      const submit=form.querySelector('#submitButton');
      submit.disabled=false;submit.textContent=window.KMApple?'Créer mon compte':'Continuer vers l’essai gratuit';
      form.querySelector('#password').value='';
    }
    form.querySelector('#message').textContent='';
  }
  edit.onclick=()=>{hide();email.focus();email.select();};
  email.addEventListener('input',()=>{if(!panel.hidden)hide();});
  resend.onclick=async()=>{
    if(resend.disabled||panel.hidden||address!==email.value.trim().toLowerCase())return;
    const id=++ticket;
    resend.disabled=true;
    status.textContent='Envoi en cours…';
    try{
      const {error}=await KMAuth.client().auth.resend({type:'signup',email:address,options:{emailRedirectTo:redirect}});
      if(error)throw error;
      if(id!==ticket)return;
      status.textContent='Si ton adresse reste à confirmer, utilise le dernier lien reçu.';
      enableAfter(60);
    }catch(error){
      if(id!==ticket)return;
      status.textContent=KMAuth.friendlyError(error);
      enableAfter(error?.status===429?60:5);
    }
  };
  window.KMShowConfirmation=(plan)=>{
    address=email.value.trim().toLowerCase();
    const isApple=!!window.KMApple;
    const valid=!isApple && ['family_1_child','family_2_children','family_3_children'].includes(plan);
    redirect=location.origin+(isApple?'/Connexion.dc.html?reason=parent&next=%2FCompte.dc.html':'/Profils.dc.html'+(valid?'?checkout_plan='+plan:''));
    if (!isApple && valid) redirect = location.origin + KMAuth.withCheckoutTarget('/Profils.dc.html?checkout_plan='+plan);
    if (!signup && !isApple) {
      // Preserve a selected offer on resend. Ignore any untrusted return address.
      const nested = new URLSearchParams(location.search).get('next');
      const target = new URL('/Profils.dc.html', location.origin);
      const direct = KMAuth.checkoutTarget?.();
      if (direct) target.searchParams.set('next', direct);
      if (nested?.startsWith('/Compte.dc.html?')) {
        const account = new URL(nested, location.origin);
        const plan = account.searchParams.get('plan');
        const next = account.searchParams.get('next');
        if (['family_1_child','family_2_children','family_3_children'].includes(plan) &&
            !account.searchParams.has('paiement') && account.searchParams.get('abonnement') === 'requis') {
          target.searchParams.set('checkout_plan',plan);
        }
        if (account.searchParams.get('abonnement') === 'verification') target.searchParams.set('abonnement','confirme');
        if (next && KMAuth.checkoutTarget?.(account.search) === next) target.searchParams.set('next',next);
      }
      redirect=window.KMAya?.source ? location.origin+window.KMAya.link(target.href) : target.href;
    }
    if (signup && !isApple) panel.querySelector('a').href = form.querySelector('#existingLogin').href;
    panel.querySelector('strong').textContent=address;
    help.textContent=valid?'Après confirmation, tu pourras activer ton essai depuis le paiement sécurisé. Ton essai n’a pas encore commencé.':'Après confirmation, reconnecte-toi dans l’application.';
    status.textContent='';
    form.classList.add('km-awaiting');
    panel.hidden=false;
    enableAfter(signup?60:0);
    panel.querySelector('h3').focus();
    panel.scrollIntoView({block:'center'});
  };
})();
