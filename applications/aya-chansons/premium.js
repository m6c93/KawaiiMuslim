(() => {
  'use strict';
  const {topics}=window.AyaVocabulary;
  const dialog=document.querySelector('#aya-premium'), panel=document.querySelector('#premium-content');
  const title=document.querySelector('#premium-title');
  const appPath='/applications/aya-chansons/';
  const account='/Compte.dc.html?abonnement=requis';
  const authScript='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  let clientPromise, request, objectUrl;
  function loadScript(src) {
    return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=reject;document.head.append(script);});
  }
  function client(){
    if(!clientPromise)clientPromise=Promise.all([
      window.supabase?null:loadScript(authScript),
      window.KM_CONFIG?null:loadScript('/km-config.js')
    ]).then(()=>window.supabase.createClient(window.KM_CONFIG.supabaseUrl,window.KM_CONFIG.supabaseAnonKey))
      .catch(err=>{clientPromise=null;throw err;});
    return clientPromise;
  }
  async function session(){const result=await (await client()).auth.getSession();if(result.error)throw result.error;return result.data.session;}
  async function check(token,path,signal){
    const headers={Authorization:'Bearer '+token};
    const childId=window.KM_CONFIG?.currentChildId?.();
    if(childId)headers['X-KMW-Child-Profile']=childId;
    return fetch(path,{method:'POST',headers,cache:'no-store',signal});
  }
  function release(){
    if(request)request.abort();
    request=null;
    panel.querySelector('video')?.pause();
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
  }
  addEventListener('aya:leave',release);
  function showLocked(kind,key){
    window.AyaStudy.membership(false);
    const signin=kind==='signin';
    const login='/Connexion.dc.html?next='+encodeURIComponent(appPath+'?lecon='+key);
    panel.innerHTML=`<div class="premium-intro"><h1>${topics[key].name}</h1><p>Cette chanson et ses jeux font partie de l’abonnement Famille.</p><button class="primary" type="button" id="free-colors">Jouer avec les couleurs</button><div class="premium-actions">${signin?`<a class="quiet" href="${login}">Se connecter</a><a class="quiet" href="/presentation.html#tarifs">Voir les abonnements</a>`:`<a class="quiet" href="${account}">Voir les abonnements</a>`}</div></div>`;
    panel.querySelector('#free-colors').onclick=()=>window.AyaFlow.open('colors','questions');
  }
  function showUnavailable(key,destination='video'){
    panel.innerHTML='<div class="premium-intro"><p role="status">Impossible d’ouvrir la leçon pour le moment.</p><button class="quiet" type="button" id="premium-retry">Réessayer</button></div>';
    panel.querySelector('#premium-retry').onclick=()=>open(key,destination);
  }
  async function open(key,destination='video'){
    if(key==='colors' || !Object.hasOwn(topics,key))return;
    window.AyaFlow.show(key,topics[key].name);
    release();
    const controller=new AbortController();request=controller;
    const pending=()=>!dialog.hidden&&request===controller;
    title.textContent=topics[key].name;
    panel.innerHTML='<p class="premium-intro" role="status">Ouverture de la leçon…</p>';

    const timer=setTimeout(()=>controller.abort(),60000);
    try {
      const signedIn=await session();
      if(!pending())return;
      if(!signedIn?.access_token){showLocked('signin',key);return;}
      const response=await check(signedIn.access_token,destination==='video'?'/api/aya/media/'+key:'/api/aya/access',controller.signal);
      if(!pending())return;
      if(response.status===401||response.status===403){
        showLocked(response.status===401?'signin':'subscribe',key);
        return;
      }
      if(destination!=='video'){
        const data=response.ok ? await response.json() : null;
        if(!pending())return;
        if(data?.access!=='allowed'){showUnavailable(key,destination);return;}
        window.AyaStudy.membership(true);
        window.AyaStudy.start(panel,key,destination);
        return;
      }
      if(!response.ok||!response.headers.get('content-type')?.startsWith('video/mp4')){showUnavailable(key,destination);return;}
      const video=await response.blob();
      if(!pending())return;
      window.AyaStudy.membership(true);
      objectUrl=URL.createObjectURL(video);
      window.AyaFlow.video(panel,key,topics[key].name,objectUrl,'media/'+key+'-poster.webp',()=>{release();window.AyaStudy.start(panel,key,'discover');});
    } catch {if(pending())showUnavailable(key,destination);}
    finally {clearTimeout(timer);}
  }
  window.AyaPremium={open,topics,client};
  window.AyaFlow.init();
})();
