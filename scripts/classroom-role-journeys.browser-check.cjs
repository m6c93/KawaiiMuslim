const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

(async () => {
 const browser = await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try {
  const page = await browser.newPage({viewport:{width:390,height:844},permissions:['microphone']});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(9000);
  const silence = Buffer.alloc(44+32000,128);
  silence.write('RIFF',0);silence.writeUInt32LE(silence.length-8,4);silence.write('WAVEfmt ',8);
  silence.writeUInt32LE(16,16);silence.writeUInt16LE(1,20);silence.writeUInt16LE(1,22);
  silence.writeUInt32LE(8000,24);silence.writeUInt32LE(8000,28);silence.writeUInt16LE(1,32);
  silence.writeUInt16LE(8,34);silence.write('data',36);silence.writeUInt32LE(silence.length-44,40);
  await page.route('https://cdn.islamic.network/**',r=>r.fulfill({contentType:'audio/wav',body:silence}));
  await page.route('**/__parcours',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/applications/classroom/classroom.css"><main></main></html>'}));
  async function mount(role){
   await page.goto('http://127.0.0.1:4319/__parcours');
   await page.evaluate(async({role,wav})=>{
    const {mountClassroom}=await import('/applications/classroom/classroom.mjs');
    const {mountSchool}=await import('/applications/classroom/school.mjs');
    const {emptyTree}=await import('/applications/classroom/model.mjs');
    const tree=emptyTree();
    tree.assignment={from:2,to:3,note:'Répète doucement les deux versets.',at:'2026-01-02'};
    const older=emptyTree();older.assignment={from:5,to:6,note:'Autre devoir',at:'2025-12-01'};
    const student={id:'p1',name:'Nour',trees:{1:tree,114:older},submissions:[1,2].map(n=>({id:'r'+n,surah:1,from:n,to:n,at:'2026-01-0'+n}))};
    const c={id:'c1',name:'Les Oliviers',teacherId:'t1',revision:1,students:[student],juz:[],surahs:[1,114]};
    window.savedAudio=[];window.loadedAudio=[];
    const snapshot=()=>structuredClone({classes:[c]});
    const cloud={studentId:role==='eleve'?'p1':null,load:async()=>snapshot(),check:async()=>snapshot(),accept:()=>{},save:async db=>structuredClone(db),
     audioSave:async (...args)=>window.savedAudio.push(args.slice(0,3)),audioLoad:async(cid,pid,id)=>{
      window.loadedAudio.push([cid,pid,id]);return new Blob([Uint8Array.from(atob(wav),c=>c.charCodeAt(0))],{type:'audio/wav'});
     },message:async()=>({settings:{},unread:{}})};
    const root=document.querySelector('main');
    if(role==='direction'){
     await mountSchool(root,{adapter:{load:async()=>({...snapshot(),name:'École de test',teachers:[{id:'t1',name:'Mme Hana'}]})},openClass:()=>'/__parcours?class-id=c1'});
    }else{
     await mountClassroom(root,{id:'fixture-'+role,role:'admin',full_name:'Mme Hana'},role==='eleve'?{cloud,studentId:'p1',classId:'c1'}:{cloud});
    }
   },{role,wav:silence.toString('base64')});
  }
  async function layouts(selector,role){
   for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    const issue=await page.evaluate(selector=>{
     if(document.documentElement.scrollWidth>innerWidth+1)return 'débordement horizontal';
     const controls=[...document.querySelectorAll(selector)].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
     for(const [i,r] of controls.entries()){
      if(r.left< -1||r.right>innerWidth+1||r.height<43)return 'cible trop petite ou hors écran';
      if(controls.slice(i+1).some(q=>Math.min(r.right,q.right)-Math.max(r.left,q.left)>1&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1))return 'boutons superposés';
     }
     return '';
    },selector);
    assert.equal(issue,'',role+' à '+width+' px : '+issue);
   }
   await page.setViewportSize({width:390,height:844});
  }
  await mount('direction');
  await layouts('.school-tabs button,.school-open-pupil','direction');
  await page.getByRole('link',{name:'Voir la fiche de Nour'}).waitFor();
  await mount('professeur');
  await page.getByRole('heading',{name:'Les Oliviers',exact:true}).waitFor();
  await layouts('.cc-teacher-hub button,[data-action=attendance]','professeur');
  await page.getByRole('button',{name:'Donner un passage'}).click();
  await page.getByLabel('Votre consigne').waitFor();
  const give=page.getByRole('button',{name:'Donner un passage'});await give.hover();
  const contrast=await give.evaluate(el=>{
   const luminance=color=>{
    const linear=color.match(/\d+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return 0.2126*linear[0]+0.7152*linear[1]+0.0722*linear[2];
   };
   const css=getComputedStyle(el),light=luminance(css.color),dark=luminance(css.backgroundColor);
   return (Math.max(light,dark)+0.05)/(Math.min(light,dark)+0.05);
  });
  assert.ok(contrast>=4.5,'Le bouton pour donner un passage doit rester lisible au survol');
  await page.getByRole('button',{name:'Donner un passage'}).click();
  await page.locator('[data-recording="r2"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-submission="r2"] audio')?.currentTime>0);
  assert.deepEqual(await page.evaluate(()=>window.loadedAudio),[['c1','p1','r2']]);
  await page.getByRole('button',{name:'Retour à la classe'}).click();
  await page.getByRole('button',{name:'Mes classes'}).click();
  await page.getByRole('button',{name:'Ouvrir la classe'}).waitFor();
  await mount('eleve');
  await layouts('.cc-student-nav button,.cc-today button','élève');
  await page.getByLabel('Mes passages à travailler').selectOption('114');
  await page.getByRole('button',{name:'Réciter',exact:true}).click();
  await page.locator('.cc-recite-count').filter({hasText:'Versets 5 à 6'}).waitFor();
  await page.getByLabel('Mes passages à travailler').selectOption('1');
  await page.locator('.cc-recite-count').filter({hasText:'Versets 2 à 3'}).waitFor();
  await page.getByRole('button',{name:'Mon jardin'}).click();
  await page.getByRole('button',{name:'Écouter mon passage'}).click();
  await page.waitForFunction(()=>document.querySelector('#cc-practice audio')?.currentTime>0);
  await page.getByRole('button',{name:'Pause'}).click();
  await page.getByRole('button',{name:'Reprendre'}).waitFor();
  assert.match(await page.locator('#cc-passage').innerText(),/2 à 3/);
  await page.getByRole('button',{name:'Enregistrer ce passage'}).click();
  assert.match(await page.locator('.cc-recite-count').innerText(),/2 à 3/);
  await page.getByRole('button',{name:'Enregistrer ma récitation'}).click();
  await page.locator('.cc-record-time').filter({hasText:'00:01'}).waitFor();
  await page.getByRole('button',{name:'Terminer l’enregistrement'}).click();
  await page.getByLabel('Ton enregistrement',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.savedAudio.length),0);
  await page.getByRole('button',{name:'Envoyer au professeur'}).click();
  await page.getByRole('button',{name:'Retour à mon jardin'}).click();
  await page.getByRole('heading',{name:'Le jardin de Nour'}).waitFor();
  assert.equal(await page.evaluate(()=>window.savedAudio.length),1);
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  await page.route('https://fonts.googleapis.com/**',route=>route.abort());
  await page.route('**/km-auth.js',route=>route.fulfill({contentType:'text/javascript',body:`window.resetCalls=[];window.KMAuth={client:()=>({auth:{onAuthStateChange(){},getUser:async()=>({data:{user:null}}),resetPasswordForEmail:async(email)=>{window.resetCalls.push(email);return {error:null}}}})};`}));
  await page.goto('http://127.0.0.1:4319/coran-licence/');
  const login=page.getByRole('link',{name:'Se connecter',exact:true});
  await login.click();
  const email=page.getByRole('textbox',{name:'E-mail',exact:true});
  await email.fill('test@example.invalid');
  for(const width of [320,390,768,1280]){
   await page.setViewportSize({width,height:844});
   const box=await page.getByRole('button',{name:'Se connecter',exact:true}).boundingBox();
   assert.ok(box&&box.y+box.height<=844);
  }
  await page.getByRole('button',{name:'Afficher le mot de passe'}).click();
  assert.equal(await page.locator('#login-password').getAttribute('type'),'text');
  await page.getByRole('button',{name:'Mot de passe oublié ?'}).click();
  assert.deepEqual(await page.evaluate(()=>window.resetCalls),[]);
  await page.getByRole('button',{name:'Revenir à la connexion'}).click();
  await page.getByRole('button',{name:'Mot de passe oublié ?'}).click();
  await page.getByLabel('Votre adresse e-mail').fill('autre@example.invalid');
  await page.getByRole('button',{name:'M’envoyer le lien'}).click();
  await page.getByRole('status').filter({hasText:'boîte de réception'}).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.resetCalls),['autre@example.invalid']);
  assert.deepEqual(errors,[]);
  console.log('Parcours direction, professeur et élève vérifiés sur quatre largeurs.');
 } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
