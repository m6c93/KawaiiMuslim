const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const home='http://127.0.0.1:4319/presentation-coran/?local=1&view=school';
  await p.goto(home);await p.getByRole('heading',{name:'École des Oliviers'}).waitFor();
  assert.equal(await p.locator('.school-grid article').count(),2);
  await p.evaluate(()=>{
   const state=JSON.parse(localStorage.getItem('km-school-demo-v1'));
   Object.assign(state.teachers[0],{name:' ',email:'prof@example.test'});
   localStorage.setItem('km-school-demo-v1',JSON.stringify(state));
  });
  await p.reload();
  await p.getByRole('heading',{name:'prof@example.test',exact:true}).waitFor();
  await p.getByLabel('Nom du professeur').fill('Mme Fatima');await p.getByRole('button',{name:'Ajouter le professeur',exact:true}).click();
  const teacherUrl=await p.getByRole('link',{name:'Ouvrir son espace d’essai'}).getAttribute('href');
  const teacher=await context.newPage();
  await teacher.goto(teacherUrl);
  await teacher.getByLabel('Nom de la classe',{exact:true}).fill('Les étoiles');await teacher.getByRole('button',{name:'Créer ma classe',exact:true}).click();
  await teacher.locator('[data-form="student"] input[name="name"]').fill('Hakim');await teacher.locator('[data-form="student"] button').click();
  await teacher.getByRole('heading',{name:'Hakim',exact:true}).waitFor();
  await teacher.close();
  await p.getByRole('button',{name:'Suivi des élèves',exact:true}).click();
  await p.getByText('Hakim',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Professeurs',exact:true}).click();
  const teacherCard=p.locator('.school-grid article').filter({has:p.getByRole('heading',{name:'Mme Fatima'})});
  await teacherCard.getByRole('link',{name:'Les étoiles'}).waitFor();
  assert.match(await teacherCard.innerText(),/Hakim/);
  assert.equal(await p.locator('.school-grid article').filter({hasText:'Hakim'}).count(),1);
  await p.getByRole('button',{name:'Classes',exact:true}).click();
  const card=p.locator('.school-grid article').filter({has:p.getByRole('heading',{name:'Les étoiles',exact:true})});
  await card.waitFor();assert.match(await card.innerText(),/Mme Fatima/);
  await card.getByRole('combobox').selectOption('sarah');await p.getByRole('status').filter({hasText:'confiée'}).waitFor();
  await p.goto(teacherUrl);assert.equal(await p.getByRole('heading',{name:'Les étoiles',exact:true}).count(),0);
  await p.goto(home);await p.getByRole('button',{name:'Classes',exact:true}).click();await card.getByRole('link',{name:'Voir la classe'}).click();
  await p.getByRole('heading',{name:'Hakim',exact:true}).waitFor();
  const pupilLink=await p.locator('a.cc-preview-link').getAttribute('href');assert.match(pupilLink,/school-teacher=sarah/);
  await p.goto(pupilLink);await p.getByRole('button',{name:'Coran',exact:true}).waitFor();
  await p.goto(home);await p.getByRole('button',{name:'Suivi des élèves',exact:true}).click();await p.getByText('Hakim',{exact:true}).waitFor();
  for(const w of [320,390,768]){await p.setViewportSize({width:w,height:844});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`overflow ${w}`)}
  assert.equal(await p.getByRole('link',{name:/licence|administration/i}).count(),0);assert.deepEqual(errors,[]);
  // Exercise the real director controls with an isolated, in-memory school.
  await p.evaluate(async()=>{
   const {mountSchool,schoolLive}=await import('/applications/classroom/school.mjs');
   const main=document.createElement('main');document.body.replaceChildren(main);
   const record={id:'classe-test',name:'Classe à archiver',teacherId:'t',students:[{id:'p',name:'Élève test'}],revision:3};
   let classes=[record];window.archiveCalls=0;
   window.KMAuth={client:()=>({rpc:async(method,{action,payload})=>{
    if(method!=='quran_school'||payload.organization!=='school-test')throw Error('Établissement inattendu');
    if(action==='snapshot')return {data:{name:'École test',classes:structuredClone(classes),teachers:[{id:'t',name:'Professeur test'}]}};
    if(action==='rename_student'){
     const student=record.students.find(s=>s.id===payload.studentId);
     if(payload.classId!==record.id||student?.name!==payload.previousName)throw Error('Élève inattendu');
     student.name=payload.name;record.revision++;
     return {data:{class:structuredClone(record),name:student.name}};
    }
    if(action!=='archive_class'||payload.classId!==record.id||payload.revision!==record.revision)throw Error('Classe inattendue');
    window.archiveCalls++;classes=[];return {data:{archived:true}};
   }})};
   await mountSchool(main,{adapter:schoolLive('school-test'),openClass:()=>'/classe-test'});
  });
  await p.getByRole('button',{name:'Classes',exact:true}).click();
  await p.getByRole('button',{name:'Suivi des élèves'}).click();
  await p.getByRole('button',{name:'Renommer Élève test'}).click();
  const rename=p.getByRole('dialog',{name:'Renommer l’élève'});
  await rename.getByLabel('Prénom de l’élève').fill('Annulé');
  await rename.getByRole('button',{name:'Annuler'}).click();
  await p.getByRole('button',{name:'Professeurs',exact:true}).click();
  await p.getByRole('button',{name:'Renommer Élève test'}).click();
  await rename.getByLabel('Prénom de l’élève').fill('  Nour-Élise  ');
  await rename.getByRole('button',{name:'Enregistrer'}).click();
  await p.getByRole('button',{name:'Renommer Nour-Élise'}).waitFor();
  await p.getByRole('button',{name:'Suivi des élèves'}).click();
  await p.getByText('Nour-Élise',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Classes',exact:true}).click();
  const remove=p.getByRole('button',{name:'Supprimer la classe',exact:true});
  await remove.click();
  const dialog=p.getByRole('dialog',{name:'Supprimer « Classe à archiver » ?'});
  await dialog.getByText(/1 élève dans cette classe/).waitFor();
  await dialog.getByRole('button',{name:'Annuler'}).click();
  assert.equal(await p.evaluate(()=>window.archiveCalls),0);
  await remove.click();await dialog.getByRole('button',{name:'Supprimer la classe'}).click();
  await p.getByRole('status').filter({hasText:'La classe « Classe à archiver » a été supprimée.'}).waitFor();
  assert.equal(await p.evaluate(()=>window.archiveCalls),1);
  assert.equal(await p.getByRole('heading',{name:'Classe à archiver'}).count(),0);
  assert.deepEqual(errors,[]);
  await p.evaluate(async()=>{
   const {mountClassroom}=await import('/applications/classroom/classroom.mjs');
   const main=document.createElement('main');document.body.replaceChildren(main);
   const record={id:'classe-test',name:'Classe de test',surahs:[1],juz:[],students:[{id:'p',name:'Prénom initial',trees:{},submissions:[]}],revision:0};
   const snapshot=()=>structuredClone({classes:[record]});
   const cloud={load:async()=>snapshot(),check:async()=>snapshot(),accept:()=>{},message:async()=>({settings:{},unread:{}})};
   const renameStudent=async(c,student,name)=>{
    if(c.id!==record.id||student.id!=='p')throw Error('Élève inattendu');
    record.students[0].name=name;record.revision++;
    return {class:structuredClone(record),name};
   };
   await mountClassroom(main,{role:'admin',id:'direction-test',full_name:'Direction'},{classId:record.id,cloud,renameStudent});
  });
  await p.getByRole('button',{name:'Renommer',exact:true}).click();
  await rename.getByLabel('Prénom de l’élève').fill('Nom corrigé');
  await rename.getByRole('button',{name:'Enregistrer'}).click();
  await p.getByRole('heading',{name:'Nom corrigé',exact:true}).waitFor();
  await p.getByRole('button',{name:'Voir son jardin'}).click();
  await p.getByRole('button',{name:'Renommer l’élève'}).click();
  assert.equal(await rename.getByLabel('Prénom de l’élève').inputValue(),'Nom corrigé');
  await rename.getByLabel('Prénom de l’élève').fill('Nom définitif');
  await rename.getByRole('button',{name:'Enregistrer'}).click();
  await p.getByRole('heading',{name:'Le jardin de Nom définitif'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('School demo passed: add teacher, create class/student, director totals, transfer, teacher separation, pupil link, responsive, no private admin.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
