'use strict';
// Same public Supabase project as km-config.js. All database reads use the family's own token.
const project = 'https://pasgxojzybmvbjhuokkk.supabase.co';
const publicKey = 'sb_publishable_JfiHxlqfI8pXr4Emho4vOw_QBePfSHm';
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');
// Al-Fâtiha uses the free reader. Every other entry in the shared catalogue uses this endpoint.
const familyChapters = new Set(require('../applications/coran/data/index.json')
  .filter(chapter => chapter.id !== 1)
  .map(chapter => String(chapter.id)));
module.exports = async function mimiFamily(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Vary','Authorization');
  const reply=(status,access)=>res.status(status).json({access});
  if(req.method!=='GET') return reply(405,'unavailable');
  const chapter=req.query?.chapter;
  const collection=req.query?.collection;
  if(collection!==undefined && (chapter!==undefined || !['prophets','invocations'].includes(collection)))return reply(404,'unavailable');
  if(chapter!==undefined && !familyChapters.has(chapter)) return reply(404,'unavailable');
  const token=req.headers.authorization;
  if(typeof token!=='string' || !/^Bearer [\w.-]{1,8192}$/.test(token)) return reply(401,'signin');
  try {
    const headers={authorization:token,apikey:publicKey,accept:'application/json'};
    const signal=AbortSignal.timeout(7000);
    const identity=await fetch(project+'/auth/v1/user',{headers,signal});
    if(identity.status===401 || identity.status===403) return reply(401,'signin');
    if(!identity.ok) return reply(503,'unavailable');
    const {id}=await identity.json();
    if(typeof id!=='string' || !/^[0-9a-f-]{36}$/i.test(id)) return reply(401,'signin');
    const [profileReply,familyReply]=await Promise.all([
      fetch(project+'/rest/v1/profiles?select=is_active,role&id=eq.'+encodeURIComponent(id),{headers,signal}),
      fetch(project+'/rest/v1/rpc/get_family_subscription',{method:'POST',headers:{...headers,'content-type':'application/json'},body:'{}',signal})
    ]);
    if(!profileReply.ok || !familyReply.ok) return reply(503,'unavailable');
    const [profiles,rows]=await Promise.all([profileReply.json(),familyReply.json()]);
    const profile=profiles?.[0],family=Array.isArray(rows)?rows[0]:rows;
    const staff=['admin','support','content_admin'].includes(profile?.role);
    const member=['active','trialing','past_due'].includes(family?.status) &&
      (!family.current_period_end || Date.parse(family.current_period_end)>Date.now());
    if(profile?.is_active!==true || (!member && !staff)) return reply(403,'subscribe');
    if(collection!==undefined){
      const entries=require('./_family-collections.js')[collection];
      return res.status(200).json({access:'allowed',entries});
    }
    if(chapter===undefined)return reply(200,'allowed');
    const data=await readFile(join(__dirname,'../applications/coran/data',chapter+'.json'),'utf8');
    return res.status(200).json({access:'allowed',chapter:JSON.parse(data)});
  } catch { return reply(503,'unavailable'); }
};
