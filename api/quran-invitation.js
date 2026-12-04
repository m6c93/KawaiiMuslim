'use strict';
// Server only: Auth proof is emailed to the verified invitation recipient and
// is NEVER returned to the inviting teacher/admin or written to logs.
const BASE='https://coran.kawaiimuslimworld.com';
const AUTH=process.env.SUPABASE_URL||'https://pasgxojzybmvbjhuokkk.supabase.co';
const ANON=process.env.SUPABASE_ANON_KEY||'sb_publishable_JfiHxlqfI8pXr4Emho4vOw_QBePfSHm';
const fail=(status,message)=>Object.assign(new Error(message),{status});
async function request(url,headers,body){
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 const data=await r.json().catch(()=>({}));
 if(!r.ok){
  const status=r.status===401||r.status===403?403:502;
  throw fail(status,'Impossible de vérifier cette invitation (code '+r.status+'). Vérifiez son état dans la liste des accès.');

 }
 return data;
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const reply=(code,data)=>res.status(code).json(data);
 if(req.method!=='POST')return reply(405,{error:'Méthode non autorisée.'});
 let claim;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const serviceHeaders={apikey:service,Authorization:`Bearer ${service}`};
 const finish=payload=>request(`${AUTH}/rest/v1/rpc/quran_invitation_delivery`,serviceHeaders,{action:'finish',payload});
 try{
  if(![BASE,'https://www.kawaiimuslimworld.com','https://kawaiimuslimworld.com'].includes(req.headers.origin))throw fail(403,'Origine non autorisée.');
  if(!service)throw fail(503,'L’envoi des invitations doit encore être activé par l’administration. Aucun e-mail n’a été envoyé.');
  const auth=req.headers.authorization||'';
  if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))throw fail(401,'Reconnectez-vous pour envoyer l’invitation.');
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(!body||Object.keys(body).some(k=>k!=='token')||!/^[a-f0-9]{64}$/.test(body.token||''))throw fail(400,'Invitation invalide.');
  claim=await request(`${AUTH}/rest/v1/rpc/quran_invitation_delivery`,{apikey:ANON,Authorization:auth},{action:'claim',payload:{token:body.token}});
  // Use the account mailer directly. Pre-generating a second Auth token
  // would invalidate a previous email even when the mailer rate-limits us.
  const destination=new URL('/coran-licence/invitation.html',BASE);
  destination.searchParams.set('join',body.token);
  if(claim.needsPassword||!claim.existing)destination.searchParams.set('setup','1');
  const mailToRecipient=route=>fetch(AUTH+'/auth/v1/'+route+'?redirect_to='+encodeURIComponent(destination.href),{
   method:'POST',headers:{'Content-Type':'application/json',...(route==='invite'?serviceHeaders:{apikey:ANON})},
   body:JSON.stringify(route==='invite'?{email:claim.email}:{email:claim.email,create_user:false}),
   signal:AbortSignal.timeout(15000)
  });
  const route=(!claim.existing||claim.needsPassword)?'invite':'otp';
  let mail=await mailToRecipient(route);
  // A confirmed account without a password may already exist.
  if(route==='invite'&&[400,422].includes(mail.status)){
   const detail=await mail.json().catch(()=>({}));
   if(['email_exists','user_already_exists'].includes(detail.error_code||detail.code)){
    mail=await mailToRecipient('otp');
   }
  }
  if(mail.status===429){
   const retry=Number(mail.headers.get('Retry-After'));
   const delay=Number.isFinite(retry)&&retry>0?'Réessayez dans '+Math.ceil(retry/60)+' min.':'Patientez avant de réessayer depuis cet accès.';
   throw fail(429,'Limite temporaire d’envoi atteinte. Aucun nouvel e-mail envoyé. '+delay+' Vérifiez d’abord le dernier e-mail reçu.');
  }
  if(!mail.ok)throw fail(502,'Le service de messagerie a refusé l’invitation (code '+mail.status+'). Contactez l’administration.');
  await finish({id:claim.id,attempt:claim.attempt,sent:true,messageId:'auth:'+claim.attempt}).catch(()=>{});
  return reply(200,{sent:true,channel:'auth'});
 }catch(error){
  if(claim)await finish({id:claim.id,attempt:claim.attempt,sent:false}).catch(()=>{});
  return reply(error.status||502,{error:error.status?error.message:'Envoi interrompu. Vérifiez cet accès avant de réessayer.'});
 }
};
