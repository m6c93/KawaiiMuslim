import {passwordStep} from './password.mjs?v=1';
import {client,portal,page,message} from '../applications/classroom/live-client.mjs';
const $=s=>document.querySelector(s),status=$('#invitation-status'),accept=$('#accept-invitation'),form=$('#activation-form');
const fragment=location.hash.slice(1),parts=new URLSearchParams(fragment);
// Auth mail returns a session in the fragment. Let the SDK handle it first.
const join=new URLSearchParams(location.search);
const mailJoin=/^[a-f0-9]{64}$/.test(join.get('join')||'') && !parts.has('invitation');
const token=mailJoin?join.get('join'):parts.get('invitation')||(/^[a-f0-9]{64}$/.test(fragment)?fragment:sessionStorage.getItem('km-coran-invitation'));
let proof=parts.get('proof'),type=parts.get('type'),busy=false;
let passwordReady=false;
if(fragment&&!mailJoin){history.replaceState(null,'',location.pathname);if(token)sessionStorage.setItem('km-coran-invitation',token)}
async function info(){const {data,error}=await client().rpc('quran_invitation_info',{token});if(error)throw error;return data}
async function finish(){
 const result=await portal('accept_invite',{token});
 sessionStorage.removeItem('km-coran-invitation');sessionStorage.removeItem('km-coran-setup');
 const destination=result.student?'interface.html?student-id='+encodeURIComponent(result.student):result.organization?'interface.html?organization='+encodeURIComponent(result.organization):'interface.html';
 location.replace(page(destination));
}
async function checkInvitation(){
 if(!(await info()).matches)throw Error('Ce compte ne correspond pas à l’invitation. Ouvrez le lien reçu dans votre e-mail.');
}
async function password(){
 await passwordStep(form,{invited:true,check:checkInvitation,done:async()=>{
  passwordReady=true;accept.hidden=false;accept.textContent='Rejoindre mon espace';
  await continueInvite();
 }});
 accept.hidden=true;
 status.textContent='Adresse vérifiée. Choisissez votre mot de passe ou confirmez celui que vous utilisez déjà.';
}
async function continueInvite(){
 if(busy)return;
 busy=true;accept.disabled=true;status.textContent='Un instant…';
 try{
  if(proof){
   const {error}=await client().auth.verifyOtp({token_hash:proof,type});
   if(error)throw Error('Ce lien a expiré ou a déjà été utilisé. Demandez une nouvelle invitation.');
   proof=null;
  }
  await checkInvitation();
  if(passwordReady)await finish();else await password();
 }catch(e){status.textContent=message(e)}
 finally{busy=false;accept.disabled=false}
}
accept.onclick=continueInvite;
$('#switch-account').onclick=async()=>{
 try{await client().auth.signOut({scope:'local'});location.href=page('inscription.html?mode=login')}
 catch(e){status.textContent=message(e)}
};
async function start(){
 if(mailJoin){
  sessionStorage.setItem('km-coran-invitation',token);
  history.replaceState(null,'',location.pathname+location.hash);
  const {error}=await client().auth.getSession();
  history.replaceState(null,'',location.pathname);
  if(error||parts.has('error'))throw Error('Lien expiré ou déjà utilisé. Demandez une nouvelle invitation.');
 }
 if(!/^[a-f0-9]{64}$/.test(token||''))throw Error('Ouvrez le lien personnel reçu par e-mail.');
 const invitation=await info();
 if(proof&&['invite','magiclink'].includes(type)){
  accept.hidden=false;accept.textContent='Vérifier mon adresse';
  status.textContent='Votre accès est prêt. Continuez avec l’adresse destinataire de cet e-mail. Si un autre compte est ouvert, cette activation changera de compte sur cet appareil.';return;
 }
 const {data}=await client().auth.getUser();
 if(data.user&&invitation.matches){await password();return}
 $('#invitation-login').hidden=false;
 if(data.user){$('#switch-account').hidden=false;$('#invitation-login').hidden=true;status.textContent=`Un autre compte est ouvert (${data.user.email}). Connectez-vous avec l’adresse invitée, ou utilisez le bouton « Rejoindre mon espace Coran » de l’e-mail reçu.`}
 else status.textContent='Première connexion ? Utilisez le bouton « Rejoindre mon espace Coran » dans votre e-mail d’invitation. Vous avez déjà un compte ? Connectez-vous ci-dessous.';
}
start().catch(e=>{status.textContent=message(e)});
