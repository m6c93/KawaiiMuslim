/* One object per fitting. The scene and its swatches share the same selection. */
const MimiDressing = (() => {
  const elements={
    mimi:['scarf','crest','accessory','plumage','ribbons','satchel','caress'],
    room:['curtain','wall','cushion','windowFrame','floor','sky','frame','garland','shelf','stool','pillow','bookCover','pot','tableware','bubble','paper']
  };
  const firstPieces=[
    {key:'ribbons',name:'Nœud'},
    {key:'scarf',name:'Foulard'},
    {key:'satchel',name:'Sac'}
  ];
  const legacy=()=>mimiLegacyWardrobe;
  const familyPiece=(key,id)=>!legacy() && MimiFinishes.needsFamily(key,id);
  let subpage=null,visit=0,selection=0;
  const trying=()=>subpage==='sakura';
  function leave(){subpage=null;MimiAtelier.reset();visit++;}
  const labels={windowFrame:'Fenêtre',bookCover:'Livre',tableware:'Vaisselle',paper:'Album',cushion:'Tapis',pot:'Cachette',bubble:'Bulles'};
  const crops={curtain:[14,8,94,93],wall:[110,35,88,75],cushion:[63,148,192,42],windowFrame:[13,8,97,103],
    shelf:[216,30,83,45],stool:[253,113,55,43],frame:[225,18,35,37],floor:[4,142,88,60],garland:[108,2,113,40],sky:[28,22,63,70]};
  const optional=group=>['aucun','aucune'].includes(group.items[0][0]);
  const label=key=>(KMCompanion.forms[prefs.companion]?.species!=='Oiseau' && ({plumage:'Pelage',crest:'Accessoire de tête'})[key])||labels[key]||dressingGroups[key].label;
  function itemFor(key){
    const id=visibleStyle(key);
    if(id===MimiFinishes.sakuraId)return [id,MimiFinishes.sakura[key],MimiFinishes.get(id).color];
    const row=dressingGroups[key].items.find(([value])=>value===id)||dressingGroups[key].items[0];
    return [row[0],MimiPortrait.wearName(key,row[0])||row[1],row[2],row[3]];
  }
  const control=(cls,text,handler)=>{
    const b=make('button',{class:cls,type:'button'},text);
    b.onclick=handler;
    return b;
  };
  function nextPage(text,handler){
    const b=control('dress-next',text,handler);
    b.append(make('span',{'aria-hidden':'true'},'›'));return b;
  }
  function position(target){
    if(!target)return;
    target.focus({preventScroll:true});
    const box=target.getBoundingClientRect();
    if(box.top<0 || box.bottom>innerHeight) target.scrollIntoView({block:'nearest'});
  }
  function open(space,key=null,page=null){
    const repaint=trying() || page==='sakura' || Boolean(MimiAtelier.pieces());
    MimiAtelier.reset();
    visit++;dressingSpace=space;dressingElement=key;
    subpage=space==='mimi' && !key && !page?'quick':page;
    if(section!=='dress')openSection('dress');
    else drawPanel();
    if(repaint){drawRoom();drawSprite();}
    if(page==='companion')say('Avec qui veux-tu jouer ?','welcome',false);
    else if(page==='sakura')say('Regarde mes fleurs de cerisier !', 'welcome', false);
    else if(key && !page)say('Touche le modèle qui te plaît !',dressingPose(key),false);
    if(subpage==='quick'){
      const panel=get('panel');
      if(key)position(panel.querySelector('.dress-piece[aria-pressed=true]'));
      else{
        const title=panel.querySelector('.panel-heading');
        title.tabIndex=-1;
        title.focus({preventScroll:true});
        if(title.getBoundingClientRect().top<0 || panel.querySelector('.dress-done').getBoundingClientRect().bottom>innerHeight)
          title.scrollIntoView({block:'start'});
      }
    }else position(get('panel').querySelector(key || (page && page!=='catalogue')?'.dress-object-title':'.dress-spaces [aria-pressed=true]'));
  }
  function quickPicker(panel){
    const heading=panel.querySelector('.panel-heading');
    heading.lastChild.textContent='Habiller '+MimiNames.bird();
    const host=make('div',{class:'dress-quick'});
    const categories=make('div',{class:'dress-pieces',role:'group','aria-label':'Choisir un accessoire'});
    for(const {key,name} of firstPieces){
      const group=dressingGroups[key];
      const [id,,color]=group.items.find(row=>row[0]===MimiFinishes.starter[key][0]);
      const tile=control('dress-piece','',()=>open('mimi',key,'quick'));
      tile.setAttribute('aria-pressed',String(dressingElement===key));
      tile.append(littleIcon(group.shape,id,color),make('span',{},name));
      categories.append(tile);
    }
    host.append(categories);
    const piece=firstPieces.find(({key})=>key===dressingElement);
    if(piece){
      const group=dressingGroups[piece.key];
      const styles=make('div',{class:'dress-first-styles',role:'group','aria-label':'Modèles · '+piece.name});
      for(const id of MimiFinishes.starter[piece.key]){
        const row=group.items.find(item=>item[0]===id);
        styles.append(choice(piece.key,row));
      }
      const note=make('span',{class:'dress-current',role:'status'});
      host.append(styles,note);
    }
    host.append(control('choice primary dress-done','Fini',()=>openSection('home')));
    if(piece)host.append(nextPage('Tous les modèles de '+piece.name.toLocaleLowerCase('fr'),()=>open('mimi',piece.key,'models')));
    const saved=nextPage('Mes tenues',()=>open('mimi',null,'lookbook'));
    MimiLookbook.addCover(saved);
    host.append(saved,nextPage('Tout le dressing',()=>open('mimi',null,'catalogue')));
    panel.append(host);
    sync();
  }
  function picker(panel) {
    const tabs=make('div',{class:'dress-spaces',role:'group','aria-label':'Qui veux-tu personnaliser ?'});
    for(const [space,title] of [['mimi',MimiNames.bird()],['room','Sa chambre']]){
      const tab=control('',title,()=>open(space,null,space==='mimi'?'catalogue':null));tab.setAttribute('aria-pressed',String(space===dressingSpace));tabs.append(tab);
    }
    panel.append(tabs);
    const entries=make('div',{class:'atelier-entries'});
    const destinations=dressingSpace==='mimi'
      ? [['outfits','Essayer une tenue','bow'],['lookbook','Mes tenues','review']]
      : [['themes','Les ambiances','home']];
    for(const [page,text,symbol] of destinations){
      const entry=control('',text,()=>open(dressingSpace,null,page));
      entry.prepend(icon(symbol));entries.append(entry);
    }
    panel.append(entries);paintIcons(entries);
    const grid=make('div',{class:'dress-elements'});
    for(const key of elements[dressingSpace]){
      const [id,,color]=itemFor(key),group=dressingGroups[key];
      const tile=control('dress-element','',()=>open(group.space,key));
      tile.dataset.element=key;tile.dataset.equipped=id;
      tile.append(littleIcon(group.shape,id,color),make('span',{},label(key)));grid.append(tile);
    }
    const rename=dressingSpace==='room'?'Renommer la chambre':'Changer son prénom';
    panel.append(grid);
    if(dressingSpace==='mimi')panel.append(nextPage('Choisir mon compagnon',chooseCompanion));
    panel.append(nextPage(rename,()=>open(dressingSpace,null,'name')),collectionCard());
  }
  function returnToPicker(){
    const b=control('dress-back','‹ '+(dressingSpace==='room'?'Sa chambre':'Tout le dressing'),()=>open(dressingSpace,null,dressingSpace==='room'?null:'catalogue'));
    b.setAttribute('aria-label','Revenir au choix de l’élément');
    return b;
  }
  function namePage(panel){
    panel.append(returnToPicker(),make('h3',{class:'dress-object-title',tabindex:'-1'},dressingSpace==='room'?'Renommer la chambre':'Changer son prénom'),MimiNames.editor(dressingSpace));
  }
  function preview(){
    const mirror=document.querySelector('.dress-mirror canvas');
    if(mirror){
      const sprite=get('sprite');
      if(sprite.width && sprite.height){
        const ctx=mirror.getContext('2d');
        ctx.clearRect(0,0,mirror.width,mirror.height);
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(sprite,0,0,mirror.width,mirror.height);
      }
    }
    if(trying()){
      const pic=document.querySelector('.sakura-preview');
      if(!pic)return;
      const ctx=pic.getContext('2d');ctx.imageSmoothingEnabled=false;
      ctx.drawImage(get('room'),0,0,320,206);
      const sprite=get('sprite');
      if(sprite.width && sprite.height)ctx.drawImage(sprite,96,44,128,128);
      return;
    }
    const host=document.querySelector('.dress-preview'),key=dressingElement;
    if(!host || !key || section!=='dress')return;
    const [id,,color]=itemFor(key);
    let crop=crops[key];
    if(key==='crest' && KMCompanion.forms[prefs.companion]?.species==='Oiseau' && mimiCrestAreas[pose]){
      const [left,top,right,bottom]=mimiCrestAreas[pose];
      crop=[left-10,Math.max(0,top-10),right-left+20,bottom-top+20];
    }
    const bird=(dressingGroups[key].space==='mimi' && key!=='caress')||key==='pillow';
    if(crop || bird){
      const src=get(bird?'sprite':'room');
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
    if(trying()){
      const button=get('panel').querySelector('[data-wear-sakura]');
      if(button)button.textContent=wearLabel();
      preview();return;
    }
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
    const key=dressingElement,id=visibleStyle(key),count=dressingCount();
    const name=document.querySelector('.dress-current');
    if(name){name.classList.remove('visit-only');name.textContent=itemFor(key)[1];}
    document.querySelectorAll('.dress-choice').forEach(button=>{
      const level=Number(button.dataset.level);
      button.setAttribute('aria-pressed',String(button.dataset.value===id));
      button.disabled=level>count || (button.dataset.family==='true' && !MimiFamily.allowed());
      const hint=button.querySelector('.gift-hint');
      if(hint){
        const left=level-count;
        hint.textContent=left>0?left+(left===1?' prière':' prières'):'Disponible';
      }
    });
    preview();
  }
  async function equip(key,id,name,level) {
    if(section!=='dress'||key!==dressingElement||!mimiCanStore()||dressingCount()<level)return;
    const request=++selection,currentVisit=visit;
    if(familyPiece(key,id)){
      if(!MimiFamily.allowed() || await MimiFamily.refresh(true)!=='allowed')return;
      if(request!==selection || currentVisit!==visit || !mimiCanStore() || !MimiFamily.allowed())return;
    }
    prefs[key]=id;
    const saved=save(key);
    MimiProps.apply(prefs);
    if(key==='caress')sparkle(true);
    say(dressingMessage(key,id,name),dressingPose(key),false);
    chime([660,784]);MimiWorkshop.update();sync();
    if(!saved){
      const note=document.querySelector('.dress-current');
      note.classList.add('visit-only');
      note.textContent=name+' · Pour cette visite';
    }
  }
  function choice(key,[id,label,color,level]){
    const name=MimiPortrait.wearName(key,id)||label;
    const b=control('dress-choice','',()=>equip(key,id,name,level));
    b.dataset.setting=key;b.dataset.value=id;b.dataset.level=level;
    b.append(littleIcon(dressingGroups[key].shape,id,color),make('span',{},name));
    if(level)b.append(make('small',{class:'gift-hint'}));
    if(familyPiece(key,id)){
      b.dataset.family='true';
      b.setAttribute('aria-label',name+' · Collection Famille');
      b.append(MimiFamily.lock());
    }
    return b;
  }
  function editor(panel,key){
    const group=dressingGroups[key];
    const giftsOnly=subpage==='gifts';
    let back=returnToPicker();
    if(giftsOnly)back=control('dress-back','‹ '+label(key),()=>open(dressingSpace,key));
    if(subpage==='models')back=control('dress-back','‹ Habiller '+MimiNames.bird(),()=>open('mimi',key,'quick'));
    const hero=make('div',{class:'dress-selection'});
    const title=make('h3',{class:'dress-object-title',tabindex:'-1'},giftsOnly?'Cadeaux de prière':label(key));
    const text=make('div',{});
    text.append(title,make('span',{class:'dress-current',role:'status'}));
    hero.append(make('div',{class:'dress-preview','aria-hidden':'true'}),text);
    const freeCount=group.items.filter(([id,,,level])=>level===0 && !familyPiece(key,id) && id!=='aucun' && id!=='aucune').length;
    const caption=giftsOnly?label(key):freeCount+' styles gratuits';
    const grid=make('div',{class:'dress-colors',role:'group','aria-label':caption});
    const familyGrid=make('div',{class:'dress-colors',role:'group','aria-label':'Collection Famille'});
    const none=optional(group)?group.items[0]:null;
    for(const row of group.items){
      if(row!==none && (row[3]>0)===giftsOnly){
        const destination=familyPiece(key,row[0])?familyGrid:grid;
        destination.append(choice(key,row));
      }
    }
    panel.append(back,hero);
    if(!giftsOnly && ['satchel','accessory','pot','cushion','wall'].includes(key)){
      const surprise=control('dress-surprise','Surprends-moi !',()=>{
        const other=group.items.filter(([id,,,level])=>!level && !['aucun','aucune',visibleStyle(key)].includes(id) &&
          (!familyPiece(key,id) || MimiFamily.allowed()));
        const [id,name,,level]=other[Math.floor(Math.random()*other.length)];
        equip(key,id,name,level);
      });
      panel.append(surprise);
      if(key==='pot')panel.append(control('dress-surprise',MimiRoom.resumeLabel(),()=>{openSection('home');MimiRoom.act('peek');}));
    }
    panel.append(make('p',{class:'dress-grid-caption'},caption),grid);
    if(!giftsOnly){
      if(none){const remove=choice(key,none);remove.classList.add('dress-remove');panel.append(remove);}
      if(familyGrid.childElementCount){
        panel.append(make('h4',{class:'dress-family-heading'},'Collection Famille'),familyGrid);
        if(!MimiFamily.allowed())panel.append(MimiFamily.parentAction());
      }
      if(Object.hasOwn(MimiFinishes.sakura,key))panel.append(collectionCard());
      panel.append(nextPage('🎁 Cadeaux de prière',()=>open(dressingSpace,key,'gifts')));
    }
    sync();
  }
  function collectionCard(){
    const b=control('dress-sakura-card','',()=>open(dressingSpace,dressingElement,'sakura'));
    b.append(make('img',{src:'collection-sakura.png',alt:'',width:'84',height:'55'}),
      make('span',{},'Collection Sakura'));
    if(!MimiFamily.allowed()){
      b.append(MimiFamily.lock());
      b.setAttribute('aria-label','Collection Sakura, avec l’abonnement famille. Essayer sur '+MimiNames.bird());
    }else b.setAttribute('aria-label','Collection Sakura. Essayer sur '+MimiNames.bird());
    b.append(make('small',{},'Essayer sur '+MimiNames.bird()));
    return b;
  }
  function wearLabel(){
    return Object.keys(MimiFinishes.sakura).every(key=>wornSakura.has(key))?'Retirer la collection':'Porter la collection';
  }
  async function wear(button){
    const current=visit;
    button.disabled=true;
    const access=await MimiFamily.refresh(true);
    if(current!==visit || section!=='dress' || !trying())return;
    if(access!=='allowed' || !mimiCanStore()){drawPanel();return;}
    const keys=Object.keys(MimiFinishes.sakura);
    const remove=keys.every(key=>wornSakura.has(key));
    try{
      const data=JSON.parse(mimiStorage.getItem(dressingStorage)||'{}');
      data.sakura=remove?[]:keys;
      mimiStorage.setItem(dressingStorage,JSON.stringify(data));
      restoreDressing();
    }catch{
      button.disabled=false;
      document.querySelector('.sakura-note').textContent='La tenue n’a pas pu être enregistrée. Réessaie.';
      return;
    }
    open(dressingSpace,dressingElement);
    say(remove?'J’ai retrouvé ma tenue !':'Ma collection Sakura est en place !','happy',false);
  }
  function collectionPage(panel){
    const back=control('dress-back','‹ Retour',()=>open(dressingSpace,dressingElement));
    const title=make('h3',{class:'dress-object-title',tabindex:'-1'},'Collection Sakura');
    const scene=make('canvas',{class:'sakura-preview',width:'320',height:'206',role:'img',
      'aria-label':MimiNames.bird()+' avec la collection Sakura'});
    const note=make('p',{class:'sakura-note',role:'status'},'Houppe fleurie, foulard assorti et rideaux cerisiers.');
    panel.append(back,title,scene,note);
    if(MimiFamily.allowed()){
      const b=control('choice primary',wearLabel(),()=>wear(b));
      b.dataset.wearSakura='';panel.append(b);
    }else panel.append(MimiFamily.parentAction());
    preview();
  }
  function updateAccess(){
    if(subpage==='quick'){sync();return;}
    if(subpage==='outfits'){MimiAtelier.refresh();return;}
    if(['name','companion','lookbook','themes'].includes(subpage))return;
    const focus=document.activeElement,wasIn=focus && get('panel').contains(focus);
    drawPanel();
    if(wasIn){
      const target=focus.dataset?.value
        ? [...get('panel').querySelectorAll('[data-value]')].find(b=>b.dataset.value===focus.dataset.value)
        : null;
      (target||get('panel').querySelector('.dress-object-title,.dress-spaces button'))?.focus({preventScroll:true});
    }
  }
  function mount(panel){
    if(dressingSpace==='mimi' && (subpage==='quick' || subpage==='outfits' || (dressingElement && (!subpage || subpage==='models' || subpage==='gifts')))){
      const mirror=make('div',{class:'dress-mirror'+(subpage==='quick'?' quick-mirror':''),'aria-hidden':'true'});
      if(subpage==='quick' && !dressingElement)mirror.classList.add('approaching');
      mirror.append(make('canvas',{width:320,height:320}));
      panel.append(mirror);preview();
    }
    if(subpage==='quick'){quickPicker(panel);return;}
    if(subpage==='companion'){MimiAdopt.mount(panel);return;}
    if(subpage==='lookbook'){MimiLookbook.mount(panel);return;}
    if(subpage==='outfits'){MimiAtelier.showOutfits(panel);return;}
    if(subpage==='themes'){MimiAtelier.showThemes(panel);return;}
    if(trying()){collectionPage(panel);return;}
    if(subpage==='name')namePage(panel);
    else if(dressingElement)editor(panel,dressingElement);
    else picker(panel);
  }
  return {mount,open,sync,preview,trying,leave,updateAccess,legacy,choosing:()=>subpage==='companion'};
})();
