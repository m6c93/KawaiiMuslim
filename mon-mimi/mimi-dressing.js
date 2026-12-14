/* One object per fitting. The scene and its swatches share the same selection. */
const MimiDressing = (() => {
  const elements={
    mimi:['ribbons','scarf','satchel','crest','accessory','plumage','caress'],
    room:['curtain','wall','cushion','windowFrame','floor','sky','frame','garland','shelf','stool','pillow','bookCover','pot','tableware','bubble','paper']
  };
  const firstPieces=[
    {key:'ribbons',name:'Nœud'},
    {key:'scarf',name:'Foulard'},
    {key:'satchel',name:'Sac'}
  ];
  const shortRibbonNames={'pastel-corail':'Fraise','pastel-petale':'Vichy','pastel-bleu':'Rosette'};
  const familyPiece=MimiFinishes.needsFamily;
  let subpage=null,previousPage=null,visit=0,selection=0;
  const trying=()=>subpage==='sakura';
  // The sample never enters prefs, the saved portrait, a favourite or the album.
  let sample=null;
  function clearSample(){
    sample=null;
    get('fitting-actions')?.remove();
  }
  function returnSample(){
    const anchor=sample?.anchor;
    clearSample();
    say(dressingSpace==='room'?'Voilà ma chambre !':'J’ai retrouvé ma tenue !','welcome',false);
    MimiWorkshop.update();sync();
    anchor?.focus({preventScroll:true});
  }
  function tryOn(key,id,name,anchor){
    if(section!=='dress')return;
    ++selection;
    clearSample();
    sample={key,id,anchor};
    const dock=make('div',{id:'fitting-actions',class:'fit-bar'});
    const cancel=control('fit-cancel',dressingSpace==='room'?'Ma chambre':'Ma tenue',returnSample);
    cancel.setAttribute('aria-label','Quitter l’essai et revenir à '+cancel.textContent.toLowerCase());
    dock.append(cancel,MimiFamily.parentAction());
    get('drawer').append(dock);
    say('Essai · '+name, dressingPose(key),false);
    if(key==='caress')sparkle(true);
    MimiWorkshop.update();sync();
    requestAnimationFrame(()=>{
      if(sample?.anchor===anchor && anchor.isConnected)anchor.scrollIntoView({block:'nearest'});
    });
  }
  function leave(){subpage=null;clearSample();MimiAtelier.reset();visit++;}
  const labels={ribbons:'Nœud',satchel:'Sac',windowFrame:'Fenêtre',bookCover:'Livre',tableware:'Vaisselle',paper:'Album',cushion:'Tapis',pot:'Cachette',bubble:'Bulles'};
  const crops={curtain:[14,8,94,93],wall:[110,35,88,75],cushion:[63,148,192,42],windowFrame:[13,8,97,103],
    shelf:[218,2,85,80],stool:[255,110,52,48],frame:[246,30,28,30],floor:[4,142,88,60],garland:[108,2,113,40],sky:[28,22,63,70]};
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
  function shortcut(text,symbol,handler){
    const b=control('dress-shortcut','',handler);
    b.append(icon(symbol),make('span',{},text));
    return b;
  }
  function nextPage(text,handler){
    const b=control('dress-next',text,handler);
    b.append(make('span',{'aria-hidden':'true'},'›'));return b;
  }
  function position(target){
    if(!target)return;
    target.focus({preventScroll:true});
    window.scrollTo(0,0);
    if(target.getBoundingClientRect().bottom>innerHeight)target.scrollIntoView({block:'nearest'});
  }
  function open(space,key=null,page=null){
    const wasDressing=section==='dress';
    const repaint=trying() || page==='sakura' || Boolean(MimiAtelier.pieces()) || Boolean(sample);
    clearSample();
    MimiAtelier.reset();
    visit++;dressingSpace=space;
    previousPage=subpage;
    subpage=space==='mimi' && !key && !page?'quick':page;
    dressingElement=subpage==='quick' ? key || firstPieces[0].key : key;
    if(section!=='dress')openSection('dress');
    else drawPanel();
    if(repaint){drawRoom();drawSprite();}
    if(page==='companion')say('Avec qui veux-tu jouer ?','welcome',false);
    else if(page==='sakura')say('Regarde mes fleurs de cerisier !', 'welcome', false);
    else if(subpage==='quick' && wasDressing)say('Choisis mon '+label(dressingElement).toLocaleLowerCase('fr')+' !','welcome',false);
    else if(!key && !page && space==='room' && wasDressing)say('Touche ce que tu veux décorer.','welcome',false);
    else if(page==='catalogue')say('Qu’est-ce qu’on essaie ?','welcome',false);
    else if(key && !page)say('Touche le modèle qui te plaît !',dressingPose(key),false);
    const panel=get('panel');
    const focusTarget=subpage==='quick' ? '.dress-piece[aria-pressed=true]' : '.dress-object-title,.dress-spaces [aria-pressed=true]';
    position(panel.querySelector(focusTarget));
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
    const more=shortcut('Plus','dress',()=>open('mimi',null,'catalogue'));
    more.setAttribute('aria-label','Plus d’accessoires');
    const looks=shortcut('Tenues','bow',()=>open('mimi',null,'outfits'));
    looks.setAttribute('aria-label','Idées de tenues');
    categories.prepend(looks);
    categories.append(more);

    const key=dressingElement,group=dressingGroups[key];
    const styles=make('div',{class:'dress-first-styles',role:'group','aria-label':'Modèles · '+label(key)});
    const first=MimiFinishes.quick[key];
    const visible=key==='ribbons' && MimiFinishes.paintedBow ? [...first.slice(0,2),'atelier-noeud'] : first;
    for(const id of visible){
      styles.append(choice(key,group.items.find(item=>item[0]===id),true));
    }
    if(optional(group))styles.append(choice(key,group.items[0],true));
    const note=make('span',{class:'dress-current',role:'status'});
    const actions=make('div',{class:'dress-actions'});
    actions.append(
      nextPage('Tous les '+label(key).toLocaleLowerCase('fr')+'s',()=>open('mimi',key,'models')),
      control('choice primary dress-done','Fini',()=>openSection('home'))
    );
    const links=make('div',{class:'dress-links'});
    const saved=shortcut('Mes tenues','heart',()=>open('mimi',null,'lookbook'));
    MimiLookbook.addCover(saved);
    links.append(saved,shortcut('Décorer','home',()=>open('room')));
    host.append(categories,styles,note,actions,links);
    panel.append(host);
    sync();
  }
  function categoryArt(key){
    const group=dressingGroups[key];
    let [id,,color]=itemFor(key);
    // Always show a real accessory even when the child is wearing none.
    if(id==='aucun' || id==='aucune'){
      [id,,color]=group.items.find(row=>row[0]===MimiFinishes.starter[key]?.[0]) || group.items[1];
    }
    return littleIcon(group.shape,id,color);
  }
  function picker(panel) {
    const heading=panel.querySelector('.panel-heading');
    heading.lastChild.textContent=dressingSpace==='room'?'Décorer la chambre':'Tout le dressing';
    const tabs=make('div',{class:'dress-spaces',role:'group','aria-label':'Qui veux-tu personnaliser ?'});
    for(const [space,title] of [['mimi',MimiNames.bird()],['room','Sa chambre']]){
      const tab=control('',title,()=>open(space,null,space==='mimi'?'catalogue':null));
      tab.prepend(icon(space==='mimi'?'dress':'home'));
      tab.setAttribute('aria-pressed',String(space===dressingSpace));tabs.append(tab);
    }
    if(dressingSpace==='mimi')panel.append(control('dress-back','‹ Habiller '+MimiNames.bird(),()=>open('mimi')));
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
      const [id]=itemFor(key),group=dressingGroups[key];
      const tile=control('dress-element','',()=>open(group.space,key));
      tile.dataset.element=key;tile.dataset.equipped=id;
      tile.append(categoryArt(key),make('span',{},label(key)));grid.append(tile);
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
    const host=document.querySelector('.dress-preview'),key=dressingElement;
    if(!host || !key || section!=='dress')return;
    let crop=crops[key];
    if(key==='sky' || key==='windowFrame')crop=crops.windowFrame;
    if(key==='crest' && KMCompanion.forms[prefs.companion]?.species==='Oiseau' && MimiArt.poses[pose]){
      const [,,,cx,cy]=MimiArt.poses[pose];
      crop=[cx-94,Math.max(0,cy-104),176,148];
    }
    if(crop){
      const src=get(key==='crest'?'sprite':'room');
      const [x,y,w,h]=crop;
      if(!w || !h)return;
      const canvas=host.querySelector('canvas')||make('canvas',{'aria-hidden':'true'});
      canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(src,x,y,w,h,0,0,w,h);
      if(!canvas.parentNode)host.replaceChildren(canvas);
    }else{
      const [id,,color]=itemFor(key);
      if(id==='aucun' || id==='aucune')host.replaceChildren(make('span',{class:'dress-without'}));
      else host.replaceChildren(littleIcon(dressingGroups[key].shape,id,color));
    }
  }
  function sync(){
    if(section!=='dress')return;
    if(trying()){
      const button=get('panel').querySelector('[data-wear-sakura]');
      if(button)button.textContent=wearLabel();
      return;
    }
    for(const option of get('panel').querySelectorAll('[data-theme]')){
      option.setAttribute('aria-pressed',String(visibleStyle('roomTheme')===option.dataset.theme));
    }
    if(!dressingElement){
      for(const tile of document.querySelectorAll('.dress-element')){
        const key=tile.dataset.element,[id]=itemFor(key);
        if(tile.dataset.equipped!==id){
          tile.querySelector('canvas').replaceWith(categoryArt(key));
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
      const locked=button.dataset.family==='true' && !MimiFamily.allowed();
      button.disabled=!locked && level>count;
      button.dataset.preview=String(locked);
      const lock=button.querySelector('.lock-glyph');
      if((locked || button.disabled) && !lock)button.append(MimiFamily.lock());
      else if(!button.disabled && !locked)lock?.remove();
      button.setAttribute('aria-label',button.dataset.name+(locked?' · Essayer · Collection Famille':''));
      const hint=button.querySelector('.gift-hint');
      if(hint){
        const left=level-count;
        hint.hidden=locked;
        if(!locked)hint.textContent=left>0?left+(left===1?' prière':' prières'):'Disponible';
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
    clearSample();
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
  function choice(key,[id,label,color,level],quick=false){
    const name=MimiPortrait.wearName(key,id)||label;
    const b=control('dress-choice','',()=>{
      if(familyPiece(key,id) && !MimiFamily.allowed())tryOn(key,id,name,b);
      else equip(key,id,name,level);
    });
    b.dataset.name=name;
    b.dataset.setting=key;b.dataset.value=id;b.dataset.level=level;
    const remove=id==='aucun' || id==='aucune';
    const short=quick && key==='ribbons' ? shortRibbonNames[id] || name : name;
    if(remove){
      b.classList.add('dress-remove');
      b.setAttribute('aria-label',name);
      b.append(make('span',{class:'dress-without','aria-hidden':'true'}),make('span',{},'Sans'));
    }else{
      b.append(littleIcon(dressingGroups[key].shape,id,color),make('span',{},short));
      if(short!==name)b.setAttribute('aria-label',name);
    }
    if(level)b.append(make('small',{class:'gift-hint'}));
    if(familyPiece(key,id)){
      b.dataset.family='true';
      b.setAttribute('aria-label',name+' · Collection Famille');
    }
    return b;
  }
  function editor(panel,key){
    const group=dressingGroups[key];
    const giftsOnly=subpage==='gifts';
    let back=returnToPicker();
    if(giftsOnly)back=control('dress-back','‹ '+label(key),()=>open(dressingSpace,key,previousPage));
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
    const starter=MimiFinishes.starter[key] || [];
    const models=starter.map(id=>group.items.find(row=>row[0]===id));
    models.push(...group.items.filter(row=>!starter.includes(row[0])));
    for(const row of models){
      // A guest can see the full collection here. Members keep a separate progress view.
      if(row!==none && (giftsOnly ? row[3]>0 : !row[3] || !MimiFamily.allowed())){
        const destination=!giftsOnly && familyPiece(key,row[0])?familyGrid:grid;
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
    if(!giftsOnly && none)grid.append(choice(key,none));
    panel.append(grid);
    if(!giftsOnly){
      if(familyGrid.childElementCount){
        panel.append(make('h4',{class:'dress-family-heading'},'Collection Famille'),familyGrid);

      }
      if(Object.hasOwn(MimiFinishes.sakura,key))panel.append(collectionCard());
      if(MimiFamily.allowed())panel.append(nextPage('Cadeaux de prière',()=>open(dressingSpace,key,'gifts')));
    }
    sync();
  }
  function collectionCard(){
    const b=control('dress-sakura-card','',()=>open(dressingSpace,dressingElement,'sakura'));
    const sample=make('canvas',{class:'sakura-sample','aria-hidden':'true'});
    const sakura=MimiFinishes.sakuraId;
    MimiPortrait.paint(sample,'welcome',{...prefs,scarf:sakura,crest:sakura},()=>b.isConnected);
    b.append(sample,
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
    open(dressingSpace,dressingElement,previousPage);
    say(remove?'J’ai retrouvé ma tenue !':'Ma collection Sakura est en place !','happy',false);
  }
  function collectionPage(panel){
    const back=control('dress-back','‹ Retour',()=>open(dressingSpace,dressingElement,previousPage));
    const title=make('h3',{class:'dress-object-title',tabindex:'-1'},'Collection Sakura');
    const note=make('p',{class:'sakura-note',role:'status'},'Houppe fleurie, foulard assorti et rideaux cerisiers.');
    panel.append(back,title,note);
    if(MimiFamily.allowed()){
      const b=control('choice primary',wearLabel(),()=>wear(b));
      b.dataset.wearSakura='';panel.append(b);
    }else panel.append(MimiFamily.parentAction());
  }
  function updateAccess(){
    if(sample){
      clearSample();
      say('Que veux-tu essayer ?','welcome',false);
      MimiWorkshop.update();
    }
    if(subpage==='quick'){sync();return;}
    if(subpage==='gifts' && !MimiFamily.allowed())subpage=previousPage;
    if(subpage==='outfits'){MimiAtelier.refresh();return;}
    if(['name','companion','lookbook'].includes(subpage))return;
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
  return {mount,open,sync,preview,trying,leave,updateAccess,tryOn,clearSample,sample:()=>sample,choosing:()=>subpage==='companion'};
})();
