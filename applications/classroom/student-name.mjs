import {esc} from './live-client.mjs';

export function editStudentName(classroom,student,save){
 if(!document.querySelector('link[data-school-style]')){
  const css=document.createElement('link');
  css.rel='stylesheet';css.href=new URL('./school.css',import.meta.url);css.dataset.schoolStyle='';
  document.head.append(css);
 }
 const dialog=document.createElement('dialog');
 dialog.className='school-space school-confirmation school-rename-dialog';
 dialog.setAttribute('aria-labelledby','school-rename-title');
 dialog.innerHTML=`<h3 id="school-rename-title">Renommer l’élève</h3>
  <p>${esc(student.name)} · ${esc(classroom.name)}</p>
  <form><label>Prénom de l’élève<input name="name" required maxlength="60" autocomplete="off"></label>
  <p role="status"></p><div class="school-rename-actions"><button type="button">Annuler</button><button type="submit">Enregistrer</button></div></form>`;
 const form=dialog.querySelector('form'),input=form.elements.namedItem('name'),status=form.querySelector('[role="status"]');
 input.value=student.name;
 document.body.append(dialog);
 return new Promise(resolve=>{
  let result=null,submitting=false;
  dialog.addEventListener('close',()=>{dialog.remove();resolve(result)},{once:true});
  dialog.addEventListener('cancel',e=>{if(submitting)e.preventDefault()});
  form.querySelector('[type="button"]').onclick=()=>dialog.close();
  form.onsubmit=async e=>{
   e.preventDefault();
   const name=input.value.trim();
   if(submitting)return;
   if(!name){status.textContent='Saisissez un prénom.';input.focus();return}
   if(name===student.name){dialog.close();return}
   submitting=true;input.readOnly=true;
   form.querySelectorAll('button').forEach(button=>button.disabled=true);
   status.textContent='Enregistrement…';
   try{result=await save(classroom,student,name);dialog.close()}
   catch(error){status.textContent=error.message||'Le prénom n’a pas pu être enregistré.'}
   finally{submitting=false;input.readOnly=false;form.querySelectorAll('button').forEach(button=>button.disabled=false)}
  };
  dialog.showModal();input.focus();input.select();
 });
}
