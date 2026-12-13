/* Shared membership for guided reading and the family collections. */
const KMFamilyAccess=(()=>{
  // Bundle the first collection with the initial membership check.
  const initialCollection=document.currentScript?.dataset.collection;
  let cache=null;
  let status='checking', generation=0, pending=null, listening=false, lastCheck=0;
  function guest(){
    if(new URLSearchParams(location.search).get('guest')==='1')return true;
    try{return sessionStorage.getItem('km-guest-mode')==='1';}catch{return false;}
  }
  function setStatus(value){
    if(status===value)return;
    if(value!=='allowed')cache=null;
    status=value;
    document.dispatchEvent(new CustomEvent('km-family-access'));
  }
  async function request(chapter,signal,collection){
    const auth=window.KMAuth;
    if(!auth || !window.supabase){
      if(guest())return {access:'signin'};
      throw Error('auth unavailable');
    }
    const session=await auth.getSession();
    if(!session?.access_token)return {access:'signin'};
    const response=await fetch('/api/mimi-family'+(collection?'?collection='+encodeURIComponent(collection):chapter?'?chapter='+chapter:''),{
      headers:{authorization:'Bearer '+session.access_token},cache:'no-store',credentials:'same-origin',signal
    });
    if(response.status===401)return {access:'signin'};
    if(response.status===403)return {access:'subscribe'};
    if(!response.ok)throw Error('family unavailable');
    const body=await response.json();
    if(body.access!=='allowed')throw Error('family unavailable');
    return body;
  }
  function connect(){
    if(listening || !window.KMAuth || !window.supabase)return;
    const {auth}=KMAuth.client();
    let owner;
    auth.onAuthStateChange((_event,session)=>{
      const next= session?.user?.id || null;
      if(owner===next)return;
      const initial=owner===undefined;
      owner=next;
      if(initial)return;
      ++generation;pending=null;lastCheck=0;
      setStatus(next?'checking':'signin');
      if(next)setTimeout(()=>refresh(),0);
    });
    listening=true;
  }
  function refresh(force=false){
    if(pending)return pending;
    if(!force && Date.now()-lastCheck<30000)return Promise.resolve(status);
    const current=generation;
    pending=Promise.resolve().then(async()=>{
      try{
        connect();
        const data=await request(null,undefined,cache?null:initialCollection);
        if(current===generation){
          if(Array.isArray(data.entries))cache=data.entries;
          setStatus(data.access);
        }
      }catch{if(current===generation)setStatus('unavailable');}
      if(current===generation){lastCheck=Date.now();pending=null;}
      return status;
    });
    return pending;
  }
  async function readCollection(collection){
    if(status==='allowed' && initialCollection===collection && cache)return cache;
    const current=generation;
    const body=await request(null,undefined,collection);
    if(current!==generation)throw Error('session changed');
    setStatus(body.access);
    if(body.access!=='allowed' || !Array.isArray(body.entries))throw Error('family required');
    return body.entries;
  }
  async function readChapter(id,signal){
    const current=generation;
    const body=await request(id,signal);
    if(signal?.aborted || current!==generation)throw Error('session changed');
    setStatus(body.access);
    if(body.access!=='allowed')throw Error('family required');
    return body.chapter;
  }
  document.addEventListener('DOMContentLoaded',()=>refresh(true),{once:true});
  window.addEventListener('km-family-auth-ready',()=>refresh(true));
  window.addEventListener('pageshow',()=>refresh());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true)});
  setInterval(()=>{if(!document.hidden)refresh(true)},120000);
  return {status:()=>status,allowed:()=>status==='allowed',refresh,readChapter,readCollection};
})();
