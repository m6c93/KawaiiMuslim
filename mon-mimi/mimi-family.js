/* The room stays playable while the family's membership is checked. */
const MimiFamily=(()=>{
  let status='checking', generation=0, pending=null, listening=false, lastCheck=0;
  function guest(){
    if(new URLSearchParams(location.search).get('guest')==='1')return true;
    try{return sessionStorage.getItem('km-guest-mode')==='1';}catch{return false;}
  }
  function setStatus(value){
    if(status===value)return;
    status=value;
    document.dispatchEvent(new CustomEvent('mimi-family-change'));
  }
  async function request(chapter,signal){
    if(guest())return {access:'signin'};
    const auth=window.KMAuth;
    if(!auth)throw Error('auth unavailable');
    const session=await auth.getSession();
    if(!session?.access_token)return {access:'signin'};
    const response=await fetch('/api/mimi-family'+(chapter?'?chapter='+chapter:''),{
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
    if(listening || guest() || !window.KMAuth)return;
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
        const data=await request();
        if(current===generation)setStatus(data.access);
      }catch{if(current===generation)setStatus('unavailable');}
      if(current===generation){lastCheck=Date.now();pending=null;}
      return status;
    });
    return pending;
  }
  async function readChapter(id,signal){
    const current=generation;
    const body=await request(id,signal);
    if(signal.aborted || current!==generation)throw Error('session changed');
    setStatus(body.access);
    if(body.access!=='allowed')throw Error('family required');
    return body.chapter;
  }
  function lock(){
    return littleIcon('lock','lock','#b693a0');
  }
  function parentAction(){
    if(status==='checking' || status==='unavailable'){
      const retry=choose(status==='checking'?'Vérification en cours…':'Réessayer la vérification',()=>refresh(true));
      retry.disabled=status==='checking';
      return retry;
    }
    const a=make('a',{class:'choice mimi-parent-link',href:'/Compte.dc.html?abonnement=requis',target:'_top'},'Découvrir avec un parent');
    return a;
  }
  document.addEventListener('DOMContentLoaded',()=>refresh(true),{once:true});
  window.addEventListener('mimi-auth-ready',()=>refresh(true));
  window.addEventListener('pageshow',()=>refresh());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true)});
  setInterval(()=>{if(!document.hidden)refresh(true)},120000);
  return {status:()=>status,allowed:()=>status==='allowed',refresh,readChapter,lock,parentAction};
})();
