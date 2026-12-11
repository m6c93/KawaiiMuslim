import {client,portal,page,message} from '../applications/classroom/live-client.mjs';
const $=s=>document.querySelector(s),params=new URLSearchParams(location.search),status=$('#authStatus');
const invitation=sessionStorage.getItem('km-coran-invitation');
const recovery=params.get('recovery')==='1';
function mode(name){
 for(const [id,view] of [['loginForm','login'],['resetRequest','request'],['signupForm','signup'],['recoveryForm','recovery']]) $('#'+id).hidden=name!==view;
 $('#invite-help').hidden=name!=='login';
 status.textContent='';
}
$('#showPassword').onclick=e=>{
 const input=$('#login-password'),reveal=input.type==='password';
 input.type=reveal?'text':'password';
 e.currentTarget.setAttribute('aria-pressed',String(reveal));
 e.currentTarget.textContent=reveal?'Masquer le mot de passe':'Afficher le mot de passe';
};
$('#organizationField').hidden=Boolean(invitation);$('#signupForm [name="organization"]').required=!invitation;
mode(recovery?'recovery':'login');
async function enter(){location.href=page(invitation?'invitation.html':'interface.html')}
async function submit(form,work){
 if(form.getAttribute('aria-busy')==='true')return;
 const fieldset=form.querySelector('fieldset');
 form.setAttribute('aria-busy','true');status.textContent='Un instant…';
 try{const task=work();fieldset.disabled=true;await task}catch(e){status.textContent=message(e)}
 finally{fieldset.disabled=false;form.removeAttribute('aria-busy')}
}
$('#loginForm').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,async()=>{const f=Object.fromEntries(new FormData(e.target));const {error}=await client().auth.signInWithPassword({email:f.email.trim(),password:f.password});if(error)throw error;await enter()})};
$('#signupForm').onsubmit=e=>{e.preventDefault();status.textContent='La création de compte se fait uniquement depuis votre e-mail d’invitation.'};
$('#forgotPassword').onclick=()=>{
 mode('request');
 const field=$('#resetRequest [name=email]');field.value=$('#loginForm [name=email]').value;field.focus();
};
$('[data-back-login]').onclick=()=>{mode('login');$('#loginForm [name=email]').focus()};
$('#resetRequest').onsubmit=e=>{
 e.preventDefault();
 submit(e.currentTarget,async()=>{
  const email=$('#resetRequest [name=email]').value.trim();
  const {error}=await client().auth.resetPasswordForEmail(email,{redirectTo:page('inscription.html?recovery=1')});
  if(error)throw error;
  $('#loginForm [name=email]').value=email;mode('login');
  status.textContent='Si un compte correspond à cette adresse, un lien vous sera envoyé. Regardez dans votre boîte de réception et vos courriers indésirables.';
  status.tabIndex=-1;status.focus();
 });
};
$('#recoveryForm').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,async()=>{const f=Object.fromEntries(new FormData(e.target));if(f.password!==f.confirm)throw Error('Les mots de passe ne correspondent pas.');const {error}=await client().auth.updateUser({password:f.password});if(error)throw error;await enter()})};
client().auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')mode('recovery')});
if(!recovery)client().auth.getUser().then(({data})=>{if(data.user)enter()}).catch(()=>{});

// Enable credentials only after every submit handler is installed.
document.querySelectorAll('.auth-form fieldset').forEach(fieldset=>{fieldset.disabled=false});
status.textContent='';
