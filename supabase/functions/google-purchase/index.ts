import {createClient} from "npm:@supabase/supabase-js@2.57.4";
import {GoogleAuth} from "npm:google-auth-library@10.3.0";
import {pkg,validate} from "./core.mjs";

const env=(k:string)=>{const v=Deno.env.get(k);if(!v)throw Error();return v};
const utf=new TextEncoder();
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",utf.encode(s))),b=>b.toString(16).padStart(2,"0")).join("");
const decode=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const encode=(b:Uint8Array)=>btoa(String.fromCharCode(...b));
const liveOrigin="https://www.kawaiimuslimworld.com";
const testOrigin="https://android-test.kawaiimuslimworld.com";
Deno.serve(async req=>{
 const mode=Deno.env.get("PLAY_MODE");
 // A test origin never receives the live sales endpoint's CORS authorization.
 const origin=mode==="test"&&Deno.env.get("PLAY_WEB_ORIGIN")===testOrigin?testOrigin:liveOrigin;
 const headers={"Access-Control-Allow-Origin":origin,
  "Access-Control-Allow-Headers":"apikey, authorization, x-client-info, content-type","Cache-Control":"no-store"};
 const reply=(data:unknown,status=200)=>Response.json(data,{headers,status});
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({},405);
 if(mode!=="test"&&mode!=="live")return reply({},503);
 try{
  const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
  const key=await crypto.subtle.importKey("raw",decode(env("PLAY_TOKEN_KEY")),"AES-GCM",false,["encrypt","decrypt"]);
  const google=new GoogleAuth({credentials:JSON.parse(env("PLAY_SERVICE_JSON")),scopes:["https://www.googleapis.com/auth/androidpublisher"]});
  const ownerFor=(id:string)=>hash(pkg+":"+id);
  async function verify(uid:string,token:string){
   if(!token||token.length>8192)throw Error();
   const checked_at=new Date().toISOString(),digest=await hash(token),owner=await ownerFor(uid);
   const client=await google.getClient();
   const root="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+pkg+"/purchases/";
   const path="/tokens/"+encodeURIComponent(token);
   const response=await client.request({url:root+"subscriptionsv2"+path,timeout:10000});
   const {acknowledge,...row}=validate(response.data,owner,Date.now(),mode==="test");
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:utf.encode(uid)},key,utf.encode(token));
   const encrypted_token=encode(iv)+"."+encode(new Uint8Array(encrypted));
   await db.from("google_subscriptions").upsert({digest,user_id:uid,encrypted_token,...row,checked_at,attempted_at:checked_at}).throwOnError();
   if(acknowledge)await client.request({method:"POST",url:root+"subscriptions/"+row.product+path+":acknowledge",data:{},timeout:10000});
   return {owner,active:row.status!=="inactive"};
  }
  // Schedule from a trusted worker with a secret stored outside the database and app.
  const cron=env("PLAY_REFRESH_SECRET");
  if(cron.length<32)throw Error();
  if(req.headers.get("x-play-refresh")===cron){
   const {data}=await db.from("google_subscriptions").select("user_id,encrypted_token,digest")
    .gt("expires_at",new Date(Date.now()-30*86400000).toISOString())
    .lt("attempted_at",new Date(Date.now()-15*60000).toISOString())
    .order("attempted_at").limit(20).throwOnError();
   const done=await Promise.allSettled((data||[]).map(async row=>{
    await db.from("google_subscriptions").update({attempted_at:new Date().toISOString()}).eq("digest",row.digest).throwOnError();
    const [iv,cipher]=row.encrypted_token.split(".");
    const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(iv),additionalData:utf.encode(row.user_id)},key,decode(cipher));
    return verify(row.user_id,new TextDecoder().decode(bytes));
   }));
   const failed=done.filter(x=>x.status==="rejected").length;
   return reply({processed:done.length,failed},failed?503:200);
  }
  const jwt=req.headers.get("authorization")?.replace(/^Bearer /i,"");
  if(!jwt)return reply({},401);
  const {data:{user},error}=await db.auth.getUser(jwt);
  if(error||!user?.email_confirmed_at)return reply({},401);
  const {data:profile}=await db.from("profiles").select("role,is_active").eq("id",user.id).single().throwOnError();
  if(!profile?.is_active||profile.role!=="parent")return reply({},403);
  const data=await req.json();
  if(data.prepare===true){
   const account=createClient(env("SUPABASE_URL"),env("SUPABASE_ANON_KEY"),{global:{headers:{Authorization:"Bearer "+jwt}}});
   const {data:sub}=await account.rpc("get_family_subscription").maybeSingle().throwOnError();
   const {count}=await db.from("google_subscriptions").select("digest",{count:"exact",head:true}).eq("user_id",user.id)
      .gt("expires_at",new Date().toISOString()).throwOnError();
   return reply({
    owner:await ownerFor(user.id),
    hasSubscription:Boolean(sub)||(count??0)>0,
    canBuy:!sub&&count===0&&Deno.env.get("PLAY_SALES")==="on"
   });
  }
  if(typeof data.token!=="string")return reply({},400);
  return reply(await verify(user.id,data.token));
 }catch{return reply({error:"Vérification indisponible"},503)}
});