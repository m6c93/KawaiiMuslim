(() => {
  'use strict';
  const alphabet=window.ReadArabic.letters;
  const order=window.KMCurriculum.units.slice(0,2).flatMap(u=>u.missions.map(m=>m.tasks[0].letter));
  // Fisher-Yates with the lesson's own seed. After a pause the same letter
  // is dictated again, even if the answer bank has changed its layout.
  function shuffled(list,seed){
    const out=list.slice();
    let x=(seed+1)>>>0;
    for(let i=out.length-1;i>0;i--){
      x=(Math.imul(x,1664525)+1013904223)>>>0;
      const j=Math.floor((x/4294967296)*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function task(id,letters){
    const total=letters.length;
    return {kind:'dictation',id,letters,
      title:total===1?'Écris la lettre entendue':'Dictée de '+total+' lettres',
      explain:'Écoute, écris la lettre puis touche Vérifier. Tu peux réécouter autant de fois que tu veux.'};
  }
  function tasks(m,session){
    const n=m.tasks[0].letter;
    const end=order.indexOf(n)+1;
    const sizes=[1];
    if(end%3===0)sizes.push(3);
    if(end%5===0||end===28)sizes.push(5);
    return sizes.map(k=>task(m.id+':dict-'+k,shuffled(order.slice(end-k,end),(session.seed||0)+k+(session.variant||0)*157)));
  }
  function practice(pool,count){
    return {...task('practice-'+count,shuffled(pool,Math.floor(Math.random()*1e8)).slice(0,count)),bank:pool};
  }
  function el(tag,css,text=''){
    const a=document.createElement(tag);a.className=css;a.textContent=text;return a;
  }
  function btn(label,css,fn){
    const key=el('button',css,label);
    key.type='button';key.onclick=fn;
    return key;
  }
  function arabic(c){
    const span=el('span','arabic',c);
    span.lang='ar';span.dir='rtl';
    return span;
  }
  function validate(report,total){
    return report && report.total===total && Number.isInteger(report.first) && report.first>=0 &&
      report.first<=total && Number.isInteger(report.pen) && report.pen>=0 && report.pen<=total;
  }
  function restore(saved){
    const results={};
    for(const n of order)for(const total of [1,3,5]){
      const key='letter-'+n+':dict-'+total;
      const r=saved?.[key];
      if(validate(r,total))results[key]={first:r.first,total,pen:r.pen};
    }
    return results;
  }
  function render(root,exercise,{progress,save,listen,stop,finish,auto=false}){
    // The correction remains visible when this device has no French voice.
    const say=message=>window.KMVoix.fr(message,null,{fail:()=>{}});
    const {letters,id}=exercise,total=letters.length;
    const safe=progress?.id===id && Number.isInteger(progress.index) && progress.index>=0 &&
      progress.index<total && validate({...progress,total:progress.index},progress.index);
    const record=safe?{id,index:progress.index,first:progress.first,pen:progress.pen,
      assisted:progress.assisted===true,keyboard:progress.keyboard===true}:
      {id,index:0,first:0,pen:0,assisted:false,keyboard:progress?.keyboard===true};
    const store=()=>save({...record});
    let guideCurrent=null;
    const row=el('div','dict-order');
    row.dir='rtl';
    row.setAttribute('aria-label','De droite à gauche');
    function updateRow(){
      row.replaceChildren();
      letters.forEach((n,j)=>{
        const slot=el('span','dict-slot');
        if(j<record.index)slot.append(arabic(alphabet[n][0]));
        else{
          slot.textContent=String(j+1);
          if(j===record.index)slot.setAttribute('aria-current','step');
        }
        row.append(slot);
      });
    }
    function draw(autoplay){
      const index=record.index;
      const n=letters[index],[glyph,name]=alphabet[n];
      let locked=false,heard=false,guided=false,ink=false,selected=null;
      const sound=btn('Écouter','secondary dict-listen',play);
      sound.insertAdjacentHTML('afterbegin',window.KMLagoon.speaker);
      sound.setAttribute('aria-label','Écouter la lettre '+(index+1));
      const mode=btn('Clavier','secondary dict-keyboard',()=>{
        record.keyboard=!record.keyboard;store();display();
      });
      const toolbar=el('div','dict-bar');
      toolbar.append(sound,mode);
      const canvas=el('div','dict-board');
      const typing=el('div','dict-typing');
      const screen=el('div','dict-typed');
      const keys=el('div','dict-keys');
      keys.dir='rtl';
      const actions=el('div','dict-actions');
      const status=el('p','dict-message');
      status.setAttribute('role','status');
      const verify=btn('Vérifier','primary dict-check',check);
      const guide=btn('Voir le modèle','quiet-link dict-guide',showModel);
      const undo=btn('Annuler','dict-undo',()=>pad.undo());
      const clear=btn('Effacer','dict-clear',()=>pad.clear());
      const pad=window.KMArdoise.create(canvas,n,{change:hasInk=>{
        ink=hasInk;
        if(!guided)status.textContent=heard?'':'Touche Écouter avant de vérifier.';
        sync();
      }});
      actions.append(undo,clear,guide);
      // Never use a future letter as a distractor. A one-key keyboard is a guided copy.
      const candidates=exercise.bank||letters;
      const bank=shuffled([n,...shuffled(candidates.filter(v=>v!==n),Math.floor(Math.random()*1e8)).slice(0,7)],Math.floor(Math.random()*1e8));
      for(const value of bank){
        const key=btn('','dict-key',()=>{
          if(locked)return;
          selected=value;
          for(const other of keys.children)other.setAttribute('aria-pressed',String(other===key));
          screen.replaceChildren(arabic(alphabet[value][0]));
          if(!guided)status.textContent=heard?'':'Touche Écouter avant de vérifier.';
          sync();
        });
        key.setAttribute('aria-label',alphabet[value][1]);
        key.append(arabic(alphabet[value][0]));keys.append(key);
      }
      screen.textContent='…';
      typing.append(screen,keys);
      function sync(){
        verify.disabled=!(heard||guided) || (record.keyboard?selected===null:!ink);
        undo.disabled=clear.disabled=!ink;
      }
      function display(){
        mode.textContent=record.keyboard?'Au doigt':'Clavier';
        canvas.hidden=undo.hidden=clear.hidden=record.keyboard;
        typing.hidden=!record.keyboard;
        if(!guided)status.textContent=(!heard&&!autoplay)?'Touche Écouter pour commencer.':
          record.keyboard?(bank.length===1?'Avec le modèle, touche la lettre.':'Choisis la lettre que tu entends.'):'Écris avec ton doigt, puis vérifie.';
        sync();
      }
      function play(){
        listen(n,sound,{
          start:()=>{
            if(locked)return;
            if(!heard&&!guided){
              heard=true;
              display();
            }
            sync();
          },
          fail:()=>{
            if(locked)return;
            status.textContent='Son indisponible. Réessaie ou touche « Voir le modèle ».';
          }
        });
      }
      function showModel(){
        if(locked)return;
        guided=true;record.assisted=true;store();
        pad.guide();
        guide.hidden=true;
        status.replaceChildren(document.createTextNode('Modèle · '+name+' '),arabic(glyph));
        sync();
      }
      function check(){
        if(locked||verify.disabled)return;
        const response=record.keyboard?{correct:selected===n,
          message:'Tu as choisi '+alphabet[selected][1]+'. Écoute encore.'}:pad.check();
        if(!response.correct){
          record.assisted=true;store();
          status.textContent=response.message;
          status.dataset.answer='retry';
          if(record.keyboard)play();
          else say(response.message);
          if(verify.getBoundingClientRect().bottom>innerHeight)verify.scrollIntoView({block:'end'});
          return;
        }
        stop();locked=true;pad.lock();guideCurrent=null;
        if(!record.assisted&&(!record.keyboard||bank.length>1))record.first++;
        if(!record.keyboard)record.pen++;
        record.index++;
        record.assisted=false;
        updateRow();
        status.dataset.answer='right';
        status.replaceChildren(document.createTextNode('Bravo, c’est '+name+' ! '),arabic(glyph));
        say('Bravo, c’est la bonne lettre !');
        if(record.index<total){
          store();
          const next=btn('Lettre suivante →','primary dict-more',()=>{next.disabled=true;draw(true)});
          root.replaceChildren(row,status,next);
          next.focus({preventScroll:true});
        }else{
          root.replaceChildren(row,status);
          if(total>1)root.append(el('p','dict-result',record.first+' / '+total+' du premier coup'));
          finish({first:record.first,total,pen:record.pen});
        }
      }
      updateRow();
      root.replaceChildren(...(total>1?[row]:[]),toolbar,canvas,typing,actions,status,verify);
      guideCurrent=showModel;
      display();store();
      if(autoplay)play();
      if(index)window.scrollTo(0,0);
    }
    draw(auto);
    return {guide:()=>guideCurrent?.()};
  }
  window.KMDictee={tasks,practice,render,restore};
})();
