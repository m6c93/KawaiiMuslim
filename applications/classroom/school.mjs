import {localAttendance,remoteAttendance,mountAttendanceSummary} from './attendance.mjs';
import {esc,portal,client,invitationLink,sendInvitation} from './live-client.mjs';
import {demoClasses} from './demo.mjs';
import {shareSchoolTeacher,sharedTeacherClasses} from './school-sharing.mjs';
import {demoLink} from '../../presentation-coran/shared-demo.mjs';
import {startLiveRefresh} from './live-refresh.mjs';
const teacherLabel=teacher=>teacher.name?.trim()||teacher.email?.trim()||'Nom non renseigné';
const KEY='km-school-demo-v1';
export const schoolTeacherKey=id=>`km-classroom-preview-v1:school-demo-${id}`;
const read=(key,fallback)=>{const value=localStorage.getItem(key);return value?JSON.parse(value):fallback};
const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
export async function schoolDemo(){
 let school=read(KEY,null);
 if(!school){
  const r=await fetch(new URL('../coran/data/index.json',import.meta.url));if(!r.ok)throw Error('Catalogue indisponible');
  const classes=demoClasses(await r.json());
  school={name:'École des Oliviers',teachers:[{id:'sarah',name:'Mme Sarah'},{id:'youssef',name:'M. Youssef'}]};
  for(const [i,t]of school.teachers.entries())write(schoolTeacherKey(t.id),{classes:classes.filter((_,n)=>n%2===i),demoV2:true,demoReviewV3:true,demoVerseCommentsV1:true});
  write(KEY,school);
 }
 return {
  async load(){
   school=read(KEY,school);const classes=[],teachers=[];
   for(const original of school.teachers){const t={...original};let db=read(schoolTeacherKey(t.id),{classes:[]});
    if(t.shareExpiresAt){
     if(new Date(t.shareExpiresAt)<=new Date()){t.shareState='expired';db={classes:[]}}
     else try{db={...db,classes:await sharedTeacherClasses(t)};write(schoolTeacherKey(t.id),db)}
     catch(error){t.shareState=error.code==='42501'?'expired':'unavailable';db={classes:[]}}
    }
    teachers.push(t);classes.push(...db.classes.map(c=>({...c,teacherId:t.id})));
   }
   return {...school,teachers,invites:[],classes};
  },
  async attendance(){
   school=read(KEY,school);const records={},warnings=[];
   await Promise.all(school.teachers.map(async t=>{
    if(t.shareExpiresAt&&new Date(t.shareExpiresAt)<=new Date()){warnings.push(`${t.name} : essai expiré.`);return}
    try{Object.assign(records,await(t.shareExpiresAt?remoteAttendance({token:t.shareToken}):localAttendance(schoolTeacherKey(t.id))).load())}
    catch{warnings.push(`${t.name} : présences indisponibles, réessayez dans un instant.`)}
   }));return {records,warnings};
  },
  async invite(id){
   school=read(KEY,school);const t=school.teachers.find(t=>t.id===id);if(!t)throw Error('Professeur introuvable');
   if(t.shareExpiresAt&&new Date(t.shareExpiresAt)<=new Date())throw Error('Cet essai a expiré. Ajoutez un nouveau professeur d’essai ; les anciens comptes élèves ne sont pas réactivés.');
   let remoteClasses;if(t.shareExpiresAt)try{remoteClasses=await sharedTeacherClasses(t)}catch(error){throw Error(error.code==='42501'?'Cet accès professeur a expiré ou n’est plus disponible. Ajoutez un nouveau professeur d’essai.':'Impossible de vérifier ce lien. Vérifiez votre connexion puis réessayez.')}
   const result=t.shareExpiresAt?{url:demoLink(t.shareToken),expiresAt:t.shareExpiresAt}:await shareSchoolTeacher(t,read(schoolTeacherKey(id),{classes:[]}),read(schoolTeacherKey(id)+':messaging-v1',{})?.settings||{},()=>write(KEY,school));
   // Sharing a class must retain calls already made on this device. Never
   // overwrite a call subsequently changed by its invited teacher.
   const local=await localAttendance(schoolTeacherKey(id)).load();
   if(Object.keys(local).length){const remote=remoteAttendance({token:t.shareToken}),saved=await remote.load(),classes=remoteClasses||await sharedTeacherClasses(t);
    for(const [key,record]of Object.entries(local)){const c=classes.find(c=>c.id===record.classId);if(!c||saved[key])continue;
     const rows=Object.fromEntries(c.students.filter(s=>record.rows[s.id]).map(s=>[s.id,record.rows[s.id]]));
     if(c.students.length&&c.students.every(s=>rows[s.id]))await remote.save(c.id,record.date,rows,0);
    }
   }return result;
  },
  async add(name){const t={id:crypto.randomUUID(),name};const next=read(KEY,school);next.teachers.push(t);write(schoolTeacherKey(t.id),{classes:[],demoV2:true,demoReviewV3:true,demoVerseCommentsV1:true});write(KEY,next);return {url:schoolTeacherUrl(t.id),local:true}},
  async reassign(id,teacherId){const state=await this.load(),c=state.classes.find(c=>c.id===id);if(!c||!state.teachers.some(t=>t.id===teacherId))throw Error('Classe ou professeur introuvable');if(c.teacherId===teacherId)return;if(state.teachers.some(t=>(t.id===c.teacherId||t.id===teacherId)&&t.shareExpiresAt))throw Error('Une classe partagée reste rattachée à son professeur dans cet essai. Le transfert est disponible dans les vrais comptes École.');const oldId=c.teacherId;const old=read(schoolTeacherKey(oldId),{classes:[]}),next=read(schoolTeacherKey(teacherId),{classes:[]});
   const oldKey=schoolTeacherKey(oldId)+':attendance-v1',newKey=schoolTeacherKey(teacherId)+':attendance-v1',oldCalls=read(oldKey,{}),newCalls=read(newKey,{});
   for(const [key,record]of Object.entries(oldCalls))if(record.classId===id){newCalls[key]=record;delete oldCalls[key]}
   write(newKey,newCalls);write(oldKey,oldCalls);
   delete c.teacherId;next.classes.push(c);write(schoolTeacherKey(teacherId),next);old.classes=old.classes.filter(x=>x.id!==id);write(schoolTeacherKey(oldId),old);}
 };
}
export function schoolTeacherUrl(id,classId){const u=new URL(location.pathname,location.origin);u.searchParams.set('local','1');u.searchParams.set('school-teacher',id);u.searchParams.set('view','teacher');if(classId)u.searchParams.set('class-id',classId);return u.href}
export function schoolLive(organization){const pending=new Map();return {
 attendance:()=>remoteAttendance({organization}).load(),
 async load(){const {data,error}=await client().rpc('quran_school',{action:'snapshot',payload:{organization}});if(error)throw error;return data},
 async add(name,email){const key=email.trim().toLowerCase();let r=pending.get(key);if(!r){r=await portal('invite',{organization,name,email:key,role:'teacher'});pending.set(key,r)}await sendInvitation(r.token);pending.delete(key);return {url:invitationLink(r.token),sent:true}},
 async renameStudent(c,student,name){
  const payload={organization,classId:c.id,studentId:student.id,previousName:student.name,name};
  const {data,error}=await client().rpc('quran_school',{action:'rename_student',payload});
  if(error)throw error;
  if(!data?.class||typeof data.name!=='string')throw Error('Le prénom n’a pas été confirmé.');
  return data;
 },
 async archiveClass(c){
  const {data,error}=await client().rpc('quran_school',{action:'archive_class',payload:{organization,classId:c.id,revision:c.revision}});
  if(error)throw error;
  if(!data?.archived)throw Error('L’archivage de la classe n’a pas été confirmé.');
 },
 async reassign(classId,teacherId){const {error}=await client().rpc('quran_school',{action:'reassign',payload:{organization,classId,teacherId}});if(error)throw error}
}}
export async function mountSchool(root,{adapter,demo=false,openClass,initialTab='teachers'}){
 if(!document.querySelector('link[data-school-style]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./school.css',import.meta.url);css.dataset.schoolStyle='';document.head.append(css)}
 root.classList.add('school-space');let data,busy=false,tab=['teachers','classes','progress','attendance'].includes(initialTab)?initialTab:'teachers',notice='';
 const link=(t,c)=>{const teacher=data?.teachers.find(x=>x.id===t);if(demo&&teacher?.shareExpiresAt){const u=new URL(demoLink(teacher.shareToken));if(c)u.searchParams.set('class-id',c);return u.href}return demo?schoolTeacherUrl(t,c):openClass(c,tab)};
 function pupilLink(c,student){
  const u=new URL(link(c.teacherId,c.id),location.href);
  u.searchParams.set('roster-student',student.id);
  return `<a class="school-open-pupil" href="${esc(u.href)}" aria-label="Voir la fiche de ${esc(student.name)}"><strong>${esc(student.name)}</strong><span>Voir la fiche →</span></a>`;
 }
 let searchTerm='';
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('fr');
 function showSearch(){
  const area=root.querySelector('.school-search-results'),content=root.querySelector('.school-content');
  const q=normalize(searchTerm);
  area.hidden=!q;content.hidden=Boolean(q);if(!q){area.replaceChildren();return}
  const rows=[];
  for(const c of data.classes){
   const teacher=assignedTeacherLabel(c);
   for(const student of c.students||[]){
    if(normalize(student.name).includes(q))rows.push('<li>'+pupilLink(c,student)+'<small>'+esc(c.name)+' · '+esc(teacher)+'</small></li>');
   }
   if(normalize(c.name).includes(q)||normalize(teacher).includes(q)){
    rows.push('<li><a href="'+esc(link(c.teacherId,c.id))+'">'+esc(c.name)+'</a><small>Professeur · '+esc(teacher)+'</small></li>');
   }
  }
  for(const t of data.teachers){
   if(normalize(teacherLabel(t)).includes(q)&&!data.classes.some(c=>c.teacherId===t.id))rows.push('<li><strong>'+esc(teacherLabel(t))+'</strong><small>'+esc(teacherStatus(t,0,0))+'</small></li>');
  }
  for(const invite of data.invites||[]){
   if(normalize(invite.name).includes(q)||normalize(invite.email).includes(q))rows.push('<li><strong>'+esc(invite.name||invite.email)+'</strong><small>Invitation en attente</small></li>');
  }
  area.innerHTML='<p role="status">'+(rows.length?rows.length+' résultat'+(rows.length>1?'s':''):'Aucun résultat. Vérifiez le prénom ou le nom du professeur.')+'</p><ul>'+rows.join('')+'</ul><button type="button" data-clear>Effacer la recherche</button>';
  area.querySelector('[data-clear]').onclick=()=>{searchTerm='';const input=root.querySelector('#school-search');input.value='';showSearch();input.focus()};
 }
 const total=c=>c.students?.length||0;
 let revision=0, syncRequest, syncFailed=false;
 async function refresh(){data=await adapter.load();syncFailed=false;render()}
 function editing(){
  return root.querySelector('.school-invite, dialog[open], input:focus, select:focus, textarea:focus') ||
   Array.from(root.querySelectorAll('.school-add input')).some(input=>input.value);
 }
 function syncSchool(){
  if(busy||editing())return;
  if(syncRequest)return syncRequest;
  const before=revision;
  syncRequest=(async()=>{
   try{
    const next=await adapter.load();
    if(before!==revision||busy||editing())return;
    const changed=JSON.stringify(next)!==JSON.stringify(data);
    data=next;
    if(changed||syncFailed){syncFailed=false;render()}
    return true;
   }catch{
    if(before===revision&&!busy){
     syncFailed=true;
     root.querySelector('[role="status"]').textContent='Actualisation impossible. Vérifiez votre connexion, puis rouvrez cet onglet.';
    }
    return false;
   }
  })().finally(()=>{syncRequest=null});
  return syncRequest;
 }
 function assignedTeacherLabel(c){
  const teacher=data.teachers.find(t=>t.id===c.teacherId);
  return teacher?teacherLabel(teacher):(c.teacherId?'Responsable de classe':'À attribuer');
 }
 function renameButton(c,student){
  return adapter.renameStudent?`<button type="button" class="school-rename" data-rename="${esc(student.id)}" data-roster="${esc(c.id)}" aria-label="Renommer ${esc(student.name)}">Renommer</button>`:'';
 }
 function validatedLabel(student){
  const n=Object.values(student.trees||{}).filter(t=>t.completedAt).length;
  return `${n} ${n>1?'sourates validées':'sourate validée'}`;
 }
 function teacherStatus(teacher,classes,count){
  if(teacher.shareState==='expired')return 'Accès d’essai expiré';
  if(teacher.shareState==='unavailable')return 'Suivi temporairement indisponible';
  const prefix=demo?'Compte de démonstration':'Compte activé';
  return prefix+' · '+(classes?classes+' classe'+(classes>1?'s':'')+' · '+count+' élève'+(count>1?'s':''):'Aucune classe dans cet établissement');
 }
 function teacherCard(teacher){
  const classes=data.classes.filter(c=>c.teacherId===teacher.id);
  const count=classes.reduce((n,c)=>n+total(c),0);
  const classRows=classes.map(c=>{
   const pupils=(c.students||[]).map(student=>`<span class="school-roster-name">${pupilLink(c,student)} ${renameButton(c,student)}</span>`).join('');
   return `<li><a href="${esc(link(teacher.id,c.id))}">${esc(c.name)}</a>${pupils?`<p>${pupils}</p>`:'<p>Aucun élève pour le moment.</p>'}</li>`;
  }).join('');
  let demoActions='';
  if(demo){
   demoActions=teacher.shareState==='expired'?'<p>Essai expiré. Ajoutez un nouveau professeur d’essai.</p>':
    `<a class="school-button" href="${esc(link(teacher.id))}">Ouvrir son espace professeur →</a><button type="button" data-invite="${esc(teacher.id)}">Inviter · Copier son lien</button>`;
  }
  return `<article><h3>${esc(teacherLabel(teacher))}</h3>
   <p class="school-account-state">${esc(teacherStatus(teacher,classes.length,count))}</p>
   ${classRows?`<ul class="school-roster">${classRows}</ul>`:''}${demoActions}</article>`;
 }
 function render(){
  const activeTab=root.contains(document.activeElement)?document.activeElement?.dataset.tab:null;
  const openSettings=new Set(Array.from(root.querySelectorAll('details.school-settings[open]'),el=>el.dataset.settings));
  const students=data.classes.flatMap(c=>c.students||[]),validated=students.reduce((n,s)=>n+Object.values(s.trees||{}).filter(t=>t.completedAt).length,0);
  root.innerHTML=`<section class="school-hero"><span>🏫 ESPACE DIRECTION${demo?' · DÉMONSTRATION':''}</span><h2>${esc(data.name)}</h2><div class="school-stats">${[[data.teachers.length,'professeur','professeurs'],[data.classes.length,'classe','classes'],[students.length,'élève','élèves'],[validated,'sourate validée','sourates validées']].map(([n,one,many])=>`<div><strong>${n}</strong><span>${n>1?many:one}</span></div>`).join('')}</div></section><label class="school-search" for="school-search">Rechercher un élève ou un professeur<input type="search" id="school-search" placeholder="Prénom, professeur ou classe" value="${esc(searchTerm)}"></label><nav class="school-tabs" aria-label="Votre école">${[['teachers','Professeurs'],['classes','Classes'],['progress','Suivi des élèves'],['attendance','Présences']].map(([id,label])=>`<button data-tab="${id}" aria-current="${tab===id?'page':'false'}">${label}</button>`).join('')}</nav><p role="status">${esc(notice)}</p><section class="school-search-results" aria-label="Résultats de recherche" hidden></section><div class="school-content"></div>`;
  const content=root.querySelector('.school-content');
  const unavailable=data.teachers.filter(t=>t.shareState);if(unavailable.length){const warning=document.createElement('p');warning.className='school-sync-warning';warning.setAttribute('role','status');warning.textContent=`Suivi partiel : ${unavailable.map(t=>`${t.name} (${t.shareState==='expired'?'essai expiré':'connexion indisponible'})`).join(', ')}. Les autres professeurs restent accessibles.`;content.before(warning)}
  if(tab==='attendance')mountAttendanceSummary(content,data.classes,()=>adapter.attendance());
  if(tab==='teachers')content.innerHTML=`<div class="school-grid">${(data.invites||[]).map(i=>`<article class="school-pending"><h3>${esc(i.name||i.email)}</h3><p class="school-account-state">Invitation en attente</p><p>${esc(i.email)}</p><small>Le professeur doit ouvrir l’invitation reçue à cette adresse.</small></article>`).join('')}${data.teachers.map(teacherCard).join('')||(!data.invites?.length?'<p>Ajoutez votre premier professeur pour commencer.</p>':'')}</div><form class="school-add"><h3>Inviter un professeur</h3><label>Nom du professeur<input name="name" required maxlength="80" placeholder="Ex. Mme Fatima"></label>${demo?'':'<label>Son adresse e-mail<input name="email" type="email" required></label>'}<button>Ajouter le professeur</button>${demo?'<small>Ajoutez le professeur, puis cliquez sur Inviter pour lui transmettre son accès de démonstration.</small>':'<small>Son invitation sera envoyée automatiquement par e-mail. Il choisira son mot de passe depuis cet e-mail.</small>'}</form>`;
  if(tab==='classes')content.innerHTML=`<div class="school-grid">${data.classes.map(c=>`<article><h3>${esc(c.name)}</h3><p>${total(c)} élève${total(c)>1?'s':''} · ${esc(assignedTeacherLabel(c))}</p><a class="school-button" href="${esc(link(c.teacherId,c.id))}">Voir la classe →</a><details class="school-settings" data-settings="${esc(c.id)}" ${openSettings.has(c.id)?'open':''}><summary>Gérer la classe</summary><label>Professeur responsable<select data-class="${esc(c.id)}"><option value="">Choisir un professeur</option>${data.teachers.map(t=>`<option value="${esc(t.id)}" ${t.id===c.teacherId?'selected':''}>${esc(teacherLabel(t))}</option>`).join('')}</select></label>${adapter.archiveClass?`<button type="button" class="school-remove-class" data-archive="${esc(c.id)}">Archiver la classe</button>`:''}</details></article>`).join('')||'<p>Vos professeurs peuvent maintenant créer leur première classe.</p>'}</div>`;
  if(tab==='progress')content.innerHTML=`<div class="school-grid">${data.classes.map(c=>`<article><h3>${esc(c.name)}</h3><p>${esc(assignedTeacherLabel(c))}</p>${(c.students||[]).map(s=>`<div class="school-pupil">${pupilLink(c,s)}<span>${validatedLabel(s)}</span>${renameButton(c,s)}</div>`).join('')||'<p>Aucun élève pour le moment.</p>'}</article>`).join('')||'<p>Le suivi apparaîtra dès l’arrivée des premières classes.</p>'}</div>`;
  root.querySelector('#school-search').oninput=e=>{searchTerm=e.target.value;showSearch()};
  showSearch();
  if(activeTab)root.querySelector(`[data-tab="${CSS.escape(activeTab)}"]`)?.focus({preventScroll:true});
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;searchTerm='';notice='';render();void syncSchool()});
  root.querySelector('form.school-add')?.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);await run(async()=>{const r=await adapter.add(String(f.get('name')).trim(),String(f.get('email')||''));await refresh();notice=r.sent?'Professeur ajouté. Invitation envoyée au service e-mail.':'Professeur ajouté.';render();if(r.sent)return;const box=document.createElement('div');box.className='school-invite';const a=document.createElement('a');a.href=r.url;a.textContent=demo?'Ouvrir son espace d’essai →':'Ouvrir son invitation →';box.append(a);if(!r.local){const input=document.createElement('input');input.readOnly=true;input.value=r.url;input.setAttribute('aria-label','Lien d’invitation');box.append(input);const copy=document.createElement('button');copy.textContent='Copier le lien';copy.onclick=async()=>{try{await navigator.clipboard.writeText(r.url);copy.textContent='Lien copié'}catch{input.select()}};box.append(copy)}root.querySelector('.school-content').prepend(box)})});
  root.querySelectorAll('[data-invite]').forEach(b=>b.onclick=()=>run(async()=>{const r=await adapter.invite(b.dataset.invite);await refresh();const box=document.createElement('section');box.className='school-invite';box.innerHTML='<h3>Son accès professeur est prêt</h3><p>Ce lien ouvre uniquement ses classes, sur un autre appareil. Transmettez-le au professeur concerné.</p>';const input=document.createElement('input');input.readOnly=true;input.value=r.url;input.setAttribute('aria-label','Lien professeur');const copy=document.createElement('button');copy.textContent='Copier le lien professeur';copy.onclick=async()=>{try{await navigator.clipboard.writeText(r.url);copy.textContent='Lien copié !'}catch{input.focus();input.select()}};const a=document.createElement('a');a.href=r.url;a.textContent='Ouvrir son espace professeur →';box.append(input,copy,a);root.querySelector('.school-content').prepend(box);box.scrollIntoView({block:'nearest'});}));
  root.querySelectorAll('[data-rename]').forEach(button=>button.onclick=()=>run(async()=>{
   const c=data.classes.find(item=>item.id===button.dataset.roster);
   const student=c?.students.find(item=>item.id===button.dataset.rename);
   if(!student)return;
   const {editStudentName}=await import('./student-name.mjs');
   const result=await editStudentName(c,student,adapter.renameStudent);
   if(result){notice=`Le prénom « ${result.name} » a été enregistré.`;await refresh()}
  }));
  root.querySelectorAll('[data-archive]').forEach(button=>button.onclick=()=>{
   const c=data.classes.find(item=>item.id===button.dataset.archive);
   if(!c||busy)return;
   const dialog=document.createElement('dialog');
   dialog.className='school-confirmation';
   dialog.setAttribute('aria-labelledby','school-archive-title');
   const count=total(c);
   dialog.innerHTML=`<h3 id="school-archive-title">Archiver « ${esc(c.name)} » ?</h3>
    <p>${count} élève${count>1?'s':''} dans cette classe. La classe sera archivée et son espace sera fermé au professeur et aux élèves. Les progrès seront conservés.</p>
    <form method="dialog"><button value="cancel" autofocus>Annuler</button><button class="school-remove-class" value="archive">Archiver la classe</button></form>`;
   root.append(dialog);
   dialog.addEventListener('close',async()=>{
    const confirmed=dialog.returnValue==='archive';
    dialog.remove();
    if(!confirmed){button.focus();return}
    await run(async()=>{
     await adapter.archiveClass(c);
     notice=`La classe « ${c.name} » a été archivée.`;
     await refresh();
    });
   },{once:true});
   dialog.showModal();
  });
  root.querySelectorAll('[data-class]').forEach(select=>select.onchange=()=>{
   const c=data.classes.find(row=>row.id===select.dataset.class);
   const teacher=data.teachers.find(row=>row.id===select.value);
   select.value=c?.teacherId||'';
   if(!c||!teacher||teacher.id===c.teacherId||busy)return;
   const d=document.createElement('dialog');
   d.className='school-confirmation';d.setAttribute('aria-labelledby','school-transfer-title');
   d.innerHTML='<h3 id="school-transfer-title">Changer de professeur ?</h3><p><strong>'+esc(c.name)+'</strong></p><p>Responsable actuel · '+esc(assignedTeacherLabel(c))+'<br>Nouveau responsable · '+esc(teacherLabel(teacher))+'</p><form method="dialog"><button value="cancel" autofocus>Annuler</button><button value="confirm">Confirmer le changement</button></form>';
   root.append(d);
   d.addEventListener('close',async()=>{
    const confirmed=d.returnValue==='confirm';d.remove();
    if(confirmed)await run(async()=>{await adapter.reassign(c.id,teacher.id);notice='La classe a été confiée à '+teacherLabel(teacher)+'.';await refresh()});
    root.querySelector('[data-class="'+CSS.escape(c.id)+'"]')?.focus({preventScroll:true});
   },{once:true});
   d.showModal();
  });
 }
 async function run(fn){if(busy)return;revision++;busy=true;root.querySelectorAll('button,select').forEach(e=>e.disabled=true);try{await fn()}catch(e){notice=e.message;render()}finally{busy=false;root.querySelectorAll('button,select').forEach(e=>e.disabled=false)}}
 await refresh();
 const stop=startLiveRefresh(()=>{
  if(!root.isConnected||!root.querySelector('.school-tabs')){stop();return}
  return syncSchool();
 },{interval:60000});
}
