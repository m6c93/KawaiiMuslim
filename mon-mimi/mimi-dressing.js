/* One object per fitting. The scene and its swatches share the same selection. */
const MimiDressing = (() => {
  const sections={
    mimi:[['',['scarf','accessory','plumage','ribbons']],['Petits détails',['satchel','crest','caress']]],
    room:[['',['curtain','wall','cushion','windowFrame']],['Les meubles',['shelf','stool','frame','floor','garland','sky','pillow']],['Les petits objets',['bookCover','pot','tableware','bubble','paper']]]
  };
  const labels={windowFrame:'Fenêtre',bookCover:'Livre',tableware:'Vaisselle',paper:'Album',cushion:'Tapis',pot:'Pot',bubble:'Bulles'};
  const crops={curtain:[14,8,94,93],wall:[110,35,88,75],cushion:[63,148,192,42],windowFrame:[13,8,97,103],
    shelf:[216,30,83,45],stool:[253,113,55,43],frame:[225,18,35,37],floor:[4,142,88,60],garland:[108,2,113,40],sky:[28,22,63,70]};
  const optional=group=>['aucun','aucune'].includes(group.items[0][0]);
  const label=key=>labels[key]||dressingGroups[key].label;
  const itemFor=key=>dressingGroups[key].items.find(([id])=>id===prefs[key])||dressingGroups[key].items[0];
  const control=(cls,text,handler)=>{
    const b=make('button',{class:cls,type:'button'},text);
    b.onclick=handler;
    return b;
  };
  function details(text) {
    const d=make('details',{class:'dress-fold'});d.append(make('summary',{},text));return d;
  }
  function position(target){
    if(!target)return;
    target.focus({preventScroll:true});
    const box=target.getBoundingClientRect();
    if(box.top<0 || box.bottom>innerHeight) target.scrollIntoView({block:'nearest'});
  }
  function open(space,key=null){
    dressingSpace=space;dressingElement=key;
    if(section!=='dress')openSection('dress');
    else drawPanel();
    if(key)say('On essaie ? Tu peux toucher les couleurs.',dressingPose(key),false);
    position(get('panel').querySelector(key?'.dress-object-title':'.dress-spaces [aria-pressed=true]'));
  }
  function picker(panel) {
    const tabs=make('div',{class:'dress-spaces',role:'group','aria-label':'Qui veux-tu personnaliser ?'});
    for(const [space,title] of [['mimi',MimiNames.bird()],['room','Sa chambre']]){
      const tab=control('',title,()=>open(space));tab.setAttribute('aria-pressed',String(space===dressingSpace));tabs.append(tab);
    }
    panel.append(tabs);
    for(const [title,keys] of sections[dressingSpace]){
      const grid=make('div',{class:'dress-elements'});
      for(const key of keys){
        const [id,,color]=itemFor(key),group=dressingGroups[key];
        const tile=control('dress-element','',()=>open(group.space,key));
        tile.dataset.element=key;tile.dataset.equipped=id;
        tile.append(littleIcon(group.shape,id,color),make('span',{},label(key)));grid.append(tile);
      }
      if(title){const more=details(title);more.append(grid);panel.append(more);}
      else panel.append(grid);
    }
    const rename=details(dressingSpace==='room'?'Renommer la chambre':'Changer son prénom');
    rename.append(MimiNames.editor(dressingSpace));panel.append(rename);
  }
  function preview(){
    const host=document.querySelector('.dress-preview'),key=dressingElement;
    if(!host || !key || section!=='dress')return;
    const [id,,color]=itemFor(key);
    const crop=crops[key];
    const bird=(dressingGroups[key].space==='mimi' && key!=='caress')||key==='pillow';
    if(crop || bird){
      const src=get(crop?'room':'sprite');
      const [x,y,w,h]=crop||[0,0,src.width,src.height];
      if(!w || !h)return;
      const canvas=host.querySelector('canvas')||make('canvas',{'aria-hidden':'true'});
      canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(src,x,y,w,h,0,0,w,h);
      if(!canvas.parentNode)host.replaceChildren(canvas);
    }else host.replaceChildren(littleIcon(dressingGroups[key].shape,id,color));
  }
  function sync(){
    if(section!=='dress')return;
    if(!dressingElement){
      for(const tile of document.querySelectorAll('.dress-element')){
        const key=tile.dataset.element,[id,,color]=itemFor(key);
        if(tile.dataset.equipped!==id){
          tile.querySelector('canvas').replaceWith(littleIcon(dressingGroups[key].shape,id,color));
          tile.dataset.equipped=id;
        }
      }
      return;
    }
    const key=dressingElement,id=prefs[key],count=dressingCount();
    const name=document.querySelector('.dress-current');
    if(name)name.textContent=itemFor(key)[1];
    document.querySelectorAll('.dress-choice').forEach(button=>{
      const level=Number(button.dataset.level);
      button.setAttribute('aria-pressed',String(button.dataset.value===id));
      button.disabled=level>count;
      const hint=button.querySelector('small');
      if(hint){
        const left=level-count;
        hint.textContent=left>0?left+(left===1?' prière':' prières'):'Disponible';
      }
    });
    preview();
  }
  function equip(key,id,name,level) {
    if(section!=='dress'||key!==dressingElement||!mimiCanStore()||dressingCount()<level)return;
    prefs[key]=id;
    const saved=save(key);
    MimiProps.apply(prefs);
    if(key==='caress')sparkle(true);
    say(dressingMessage(key,id,name),dressingPose(key),false);
    chime([660,784]);MimiWorkshop.update();sync();
    if(!saved)document.querySelector('.dress-current').textContent=name+' · Pour cette visite';
  }
  function choice(key,[id,name,color,level]){
    const b=control('dress-choice','',()=>equip(key,id,name,level));
    b.dataset.setting=key;b.dataset.value=id;b.dataset.level=level;
    b.append(littleIcon(dressingGroups[key].shape,id,color),make('span',{},name));
    if(level)b.append(make('small',{}));
    return b;
  }
  function editor(panel,key){
    const group=dressingGroups[key];
    const back=control('dress-back','‹ '+(dressingSpace==='room'?'Sa chambre':MimiNames.bird()),()=>open(dressingSpace));
    back.setAttribute('aria-label','Revenir au choix de l’élément');
    const hero=make('div',{class:'dress-selection'});
    const title=make('h3',{class:'dress-object-title',tabindex:'-1'},label(key));
    const text=make('div',{});
    text.append(title,make('span',{class:'dress-current',role:'status'}));
    hero.append(make('div',{class:'dress-preview','aria-hidden':'true'}),text);
    const grid=make('div',{class:'dress-colors',role:'group','aria-label':'10 styles gratuits'});
    const bonus=details('Cadeaux de prière');
    const extra=make('div',{class:'dress-colors'});bonus.append(extra);
    const none=optional(group)?group.items[0]:null;
    for(const row of group.items){
      if(row===none)continue;
      (row[3]?extra:grid).append(choice(key,row));
    }
    panel.append(back,hero,grid);
    if(none){
      const remove=choice(key,none);remove.classList.add('dress-remove');panel.append(remove);
    }
    panel.append(bonus);sync();
  }
  function mount(panel){if(dressingElement)editor(panel,dressingElement);else picker(panel);}
  return {mount,open,sync,preview};
})();
