/* Select real room furnishings to edit them beside the scene. */
const MimiWorkshop = (() => {
  const propKeys = {snack:'tableware', review:'bookCover', sleep:'pillow'};
  const zones = [
    ['windowFrame',19,27,13,35], ['curtain',7,26,8,39], ['curtain',30,26,8,39], ['garland',50,10,26,17],
    ['frame',75,15,12,17], ['shelf',83,31,25,11],
    ['stool',88,69,18,14], ['cushion',51,84,38,12],
    ['floor',79,93,30,11]
  ];
  function paintBook(){
    MimiScenery.updateObject(document.querySelector('.room-book canvas'),5,'bookCover',visibleStyle('bookCover'));
  }
  function paintSnackBasket(canvas){MimiArt.icon(canvas,'decor',3)}
  function select(key){
    if (dressingGroups[key]) MimiDressing.open(dressingGroups[key].space,key);
  }
  function update(){
    const editing=section==='dress' && dressingSpace==='room';
    const view=document.querySelector('.view');
    view.classList.toggle('editing-room',editing);
    view.querySelectorAll('.dress-zone').forEach(button=>button.hidden=!editing);
    view.querySelectorAll('.mimi-room-object').forEach(button=>{
      if(section==='dress') button.hidden=!editing;
      const destination=button.dataset.destination;
      const waking=destination==='sleep' && section==='home' && MimiBedtime.asleep();
      let action=button.dataset.actionLabel;
      if(editing)action='Personnaliser · '+dressingGroups[propKeys[destination]].label;
      else if(waking)action='Réveiller doucement '+MimiNames.bird();
      button.setAttribute('aria-label',action);
    });
    const pillow=view.querySelector('.room-pillow');
    if(pillow.dataset.style!==visibleStyle('pillow')){
      const [id,,color]=dressingGroups.pillow.items.find(([id])=>id===visibleStyle('pillow')) || dressingGroups.pillow.items[0];
      pillow.replaceChildren(littleIcon('pillow',id,color));
      pillow.dataset.style=visibleStyle('pillow');
    }
    paintBook();
  }
  function bind(){
    const view=document.querySelector('.view');
    const basket=view.querySelector('.room-fruit-basket');
    if(basket)paintSnackBasket(basket);
    for(const [key,x,y,w,h] of zones){
      const b=make('button',{type:'button',class:'dress-zone','aria-label':'Personnaliser · '+dressingGroups[key].label});
      b.hidden=true;
      Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
      b.onclick=()=>select(key);view.append(b);
    }
    view.querySelectorAll('.mimi-room-object').forEach(b=>{
      b.dataset.actionLabel=b.getAttribute('aria-label');
      b.onclick=()=>section==='dress'?select(propKeys[b.dataset.destination]):MimiRoom.act(b.dataset.destination);
    });
  }
  return {bind,update};
})();
