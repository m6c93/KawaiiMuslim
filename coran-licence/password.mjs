import {client, message} from '../applications/classroom/live-client.mjs';

async function signedInUser() {
  const {data,error}=await client().auth.getUser();
  if(error||!data?.user?.email) throw Error('Session expirée. Reconnectez-vous ou demandez une nouvelle invitation.');
  return data.user;
}

// Never infer password ownership from a confirmed email or a previous invitation.
export async function passwordStep(form,{invited=false,check=async()=>{},done=async()=>{}}={}) {
  const user=await signedInUser();
  await check();
  let current=false, pending=false;
  form.innerHTML=`<fieldset>
    <h2>Choisir mon mot de passe</h2>
    <span data-email style="overflow-wrap:anywhere;font-weight:bold"></span>
    <small data-note>Ce mot de passe servira à vos prochaines connexions. Il remplacera aussi celui de Kawaii Muslim World si vous utilisez le même compte.</small>
    <button type="button" class="button secondary" data-mode>J’ai déjà un mot de passe</button>
    <label><span data-caption>Nouveau mot de passe</span><input name="password" type="password" autocomplete="new-password" minlength="10" required><small data-hint>Au moins 10 caractères</small></label>
    <label data-confirm>Confirmer le mot de passe<input name="confirm" type="password" autocomplete="new-password" minlength="10" required></label>
    <label hidden data-code>Code de vérification reçu par e-mail<input name="nonce" autocomplete="one-time-code" inputmode="numeric" disabled></label>
    <button type="button" hidden data-resend class="button secondary">Renvoyer le code</button>
    <button type="submit" class="button" style="white-space:normal"></button>
  </fieldset><div role="status" aria-live="polite"></div>`;
  const el=selector=>form.querySelector(selector);
  const fields=el('fieldset'), submit=el('[type=submit]'), mode=el('[data-mode]'),
    password=el('[name=password]'), confirm=el('[name=confirm]'), code=el('[name=nonce]'),
    feedback=el('[role=status]');
  const saveLabel=invited?'Enregistrer et rejoindre mon espace':'Enregistrer mon mot de passe';
  el('[data-email]').textContent=user.email;
  submit.textContent=saveLabel;
  mode.hidden=!invited;
  function showCode(active){
    el('[data-code]').hidden=el('[data-resend]').hidden=!active;
    code.disabled=!active;code.required=active;code.value='';
  }
  mode.onclick=()=>{
    current=!current;form.reset();showCode(false);feedback.textContent='';
    el('h2').textContent=current?'Garder mon mot de passe':'Choisir mon mot de passe';
    el('[data-caption]').textContent=current?'Mot de passe actuel':'Nouveau mot de passe';
    el('[data-confirm]').hidden=el('[data-hint]').hidden=el('[data-note]').hidden=confirm.disabled=current;
    password.autocomplete=current?'current-password':'new-password';
    password.minLength=current?1:10;
    submit.textContent=current?'Confirmer et rejoindre mon espace':saveLabel;
    mode.textContent=current?'Choisir un nouveau mot de passe':'J’ai déjà un mot de passe';
    password.focus();
  };
  async function verify(){
    const now=await signedInUser();
    if(now.id!==user.id || now.email!==user.email)throw Error('Le compte connecté a changé. Rouvrez la page avec la bonne adresse.');
    await check();
  }
  async function sendCode(){
    const {error}=await client().auth.reauthenticate();
    if(error)throw error;
    showCode(true);
    feedback.textContent='Pour confirmer votre identité, saisissez le code envoyé par e-mail puis validez à nouveau.';
  }
  async function run(work){
    if(pending)return;
    pending=true;fields.disabled=true;feedback.textContent='Vérification en cours…';
    try{await verify();await work()}
    catch(e){feedback.textContent=message(e)}
    finally{pending=false;fields.disabled=false}
  }
  el('[data-resend]').onclick=()=>run(sendCode);
  form.onsubmit=event=>{
    event.preventDefault();
    run(async()=>{
      if(current){
        const {data,error}=await client().auth.signInWithPassword({email:user.email,password:password.value});
        if(error)throw error;
        if(data?.user?.id!==user.id)throw Error('Vérifiez le compte connecté.');
      }else{
        if(password.value.length<10)throw Error('Choisissez au moins 10 caractères.');
        if(password.value!==confirm.value)throw Error('Les mots de passe ne correspondent pas.');
        const attrs={password:password.value};
        if(!code.disabled)attrs.nonce=code.value.trim();
        const {error}=await client().auth.updateUser(attrs);
        if(error?.code==='reauthentication_needed'&&code.disabled){await sendCode();return}
        if(error?.code==='same_password')throw Error(invited?'Ce mot de passe est déjà enregistré. Choisissez « J’ai déjà un mot de passe » pour le conserver.':'Vous utilisez déjà ce mot de passe. Vous pouvez le conserver.');
        if(error)throw error;
      }
      form.reset();showCode(false);fields.hidden=true;
      feedback.textContent=current?'Mot de passe confirmé.':'Mot de passe enregistré. Pour vous reconnecter, utilisez votre adresse e-mail et ce mot de passe.';
      await done();
    });
  };
  form.hidden=false;
}

export function mountPasswordPanel(host){
  const panel=document.createElement('details');
  panel.id='mot-de-passe';
  panel.style.cssText='max-width:560px;margin:0 auto 18px;scroll-margin-top:90px';
  panel.innerHTML=`<summary style="cursor:pointer;padding:10px;text-align:center;font-weight:bold">Choisir mon mot de passe</summary>
    <section class="auth-card"><p role="status"></p><form method="post" class="auth-form" hidden></form></section>`;
  host.before(panel);
  let loading=false;
  panel.ontoggle=async()=>{
    if(!panel.open||loading)return;
    const note=panel.querySelector('p'),form=panel.querySelector('form');
    loading=true;note.textContent='Vérification du compte…';
    try{await passwordStep(form);note.hidden=true}
    catch(e){loading=false;note.textContent=message(e)}
  };
  const openTarget=()=>{if(location.hash==='#mot-de-passe')panel.open=true};
  window.addEventListener('hashchange',openTarget);openTarget();
}
