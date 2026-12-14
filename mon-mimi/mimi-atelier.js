/* Ready-to-try outfits only replace the pieces they contain. Trying one stays local to the fitting room. */
const MimiAtelier = (() => {
  const outfits=MimiFinishes.outfits;
  let fitting=null,refreshSelection=null,visit=0;
  function reset(){
    fitting=null;refreshSelection=null;++visit;
    get('outfit-actions')?.remove();
  }
  function refresh(){refreshSelection?.();}
  const pieces=()=>fitting?.pieces;
  function button(text,style,handler){
    const node=make('button',{class:style,type:'button'},text);
    node.onclick=handler;
    return node;
  }
  function portrait(canvas,look){
    const dressed={...prefs,...look.pieces};
    MimiPortrait.paint(canvas,'welcome',dressed,()=>canvas.isConnected).catch(()=>{});
  }
  function familyLook(look){
    return Object.entries(look.pieces).some(([key,id])=>MimiFinishes.needsFamily(key,id));
  }
  async function wear(look,status,apply){
    const companion=prefs.companion,ticket=visit;
    if(!look || fitting!==look || !mimiCanStore())return;
    if(familyLook(look)){
      if(!MimiFamily.allowed())return;
      apply.disabled=true;
      await MimiFamily.refresh(true);
      if(ticket!==visit || !apply.isConnected || !mimiCanStore() || prefs.companion!==companion)return;
      if(!MimiFamily.allowed()){refresh();return;}
    }
    try{
      const data=JSON.parse(mimiStorage.getItem(dressingStorage)||'{}');
      Object.assign(data,look.pieces);
      if(Array.isArray(data.sakura))data.sakura=data.sakura.filter(key=>!Object.hasOwn(look.pieces,key));
      mimiStorage.setItem(dressingStorage,JSON.stringify(data));
    }catch{refresh();status.textContent='Je n’ai pas pu garder la tenue. Réessaie.';return;}
    restoreDressing();rememberPortrait();say(look.line,'happy',false);chime([660,784]);
    apply.disabled=true;apply.textContent='Tenue portée';
    status.textContent=MimiNames.bird()+' porte la tenue « '+look.name+' ».';
  }
  function showOutfits(panel){
    const back=button('‹ Habiller '+MimiNames.bird(),'dress-back',()=>MimiDressing.open('mimi'));
    const title=make('h3',{class:'dress-object-title',tabindex:'-1'},'Idées de tenues');
    const rail=make('div',{class:'atelier-outfits',role:'group','aria-label':'Choisir une tenue à essayer'});
    const status=make('p',{class:'atelier-status',role:'status'});
    const keepLabel='Enfiler cette tenue';
    const apply=button(keepLabel,'choice primary atelier-apply',()=>wear(fitting,status,apply));
    apply.disabled=true;
    const cards=[];
    const parent=make('div',{class:'atelier-family-action'});
    panel.append(back,title,rail);
    get('outfit-actions')?.remove();
    const dock=make('div',{id:'outfit-actions',class:'fit-bar'});
    const cancel=button('Ma tenue','fit-cancel',()=>{
      const focus=cards.find(([look])=>look===fitting)?.[1];
      ++visit;fitting=null;sync();
      say('Voilà ma tenue !','welcome',false);
      focus?.focus({preventScroll:true});
    });
    cancel.setAttribute('aria-label','Revenir à ma tenue');
    dock.append(cancel,apply,parent);
    get('drawer').append(dock);
    panel.append(status);
    function sync(){
      if(!apply.isConnected)return;
      const allowed=MimiFamily.allowed();
      for(const [entry,card,badge] of cards){
        card.setAttribute('aria-pressed',String(entry===fitting));
        badge.hidden=allowed || !familyLook(entry);
      }
      parent.replaceChildren();
      dock.hidden=!fitting;
      if(!fitting){status.textContent='Touche une tenue pour l’essayer.';}
      apply.hidden=!fitting;
      if(!fitting){apply.disabled=true;return;}
      const locked=!allowed && familyLook(fitting);
      const worn=Object.entries(fitting.pieces).every(([key,id])=>visibleStyle(key)===id);
      apply.disabled=locked || worn;
      apply.textContent=locked?'Tenue Famille':worn?'Tenue portée':keepLabel;
      apply.hidden=locked;
      if(locked)parent.append(MimiFamily.parentAction());
      status.textContent=worn?'Je porte déjà cette tenue !':'J’essaie la tenue « '+fitting.name+' ».';
    }
    refreshSelection=sync;
    for(const look of outfits){
      const option=button('','atelier-sample',()=>{
        fitting=look;++visit;
        sync();
        say((!MimiFamily.allowed() && familyLook(look)?'Essai · '+look.name:look.line),'welcome',false);
        requestAnimationFrame(()=>{
          if(fitting===look && option.isConnected)option.scrollIntoView({block:'nearest'});
        });
      });
      const pic=make('canvas',{'aria-hidden':'true'});
      option.dataset.look=look.id;
      option.setAttribute('aria-pressed',String(look===fitting));
      const badge=make('span',{class:'atelier-family-badge'},'Famille');
      badge.prepend(MimiFamily.lock());
      option.append(pic,make('span',{},look.name),badge);rail.append(option);
      cards.push([look,option,badge]);portrait(pic,look);
    }
    const selected=cards.find(([look])=>look===fitting);
    if(selected)selected[1].click();
    else {sync();status.textContent='Touche une tenue pour l’essayer.';}
  }
  function showThemes(panel){
    const back=button('‹ Décorer la chambre','dress-back',()=>MimiDressing.open('room'));
    const title=make('h3',{class:'dress-object-title',tabindex:'-1'},'Les ambiances');
    const options=make('div',{class:'atelier-themes',role:'group','aria-label':'Ambiance de la chambre'});
    const status=make('p',{class:'atelier-status',role:'status'});
    panel.append(back,title,options,status);
    let lastPick=0;
    for(const theme of MimiRoomThemes.options){
      const item=button('','atelier-sample',async()=>{
        const ticket=++lastPick;
        if(!mimiCanStore())return;
        if(MimiRoomThemes.locked(theme.id)){
          MimiDressing.tryOn('roomTheme',theme.id,theme.label,item);
          return;
        }
        if(theme.family){
          const allowed=await MimiFamily.refresh(true);
          if(!item.isConnected || lastPick!==ticket || allowed!=='allowed' || !mimiCanStore())return;
        }
        MimiDressing.clearSample();
        prefs.roomTheme=theme.id;
        const saved=save('roomTheme');
        for(const b of options.children)b.setAttribute('aria-pressed',String(b===item));
        drawRoom();say(theme.message,'happy',false);chime([660,784]);
        status.textContent=theme.label+(saved?'':' · Pour cette visite');
      });
      if(MimiRoomThemes.locked(theme.id)){
        item.append(MimiFamily.lock());
        item.setAttribute('aria-label',theme.label+' · Essayer · Collection Famille');
      }
      item.dataset.theme=theme.id;
      item.setAttribute('aria-pressed',String(prefs.roomTheme===theme.id));
      const art=make('canvas',{width:64,height:48,'aria-hidden':'true'});MimiScenery.themeSample(art,theme.id);
      item.append(art,make('span',{},theme.label));options.append(item);
    }

  }
  return {reset,pieces,showOutfits,showThemes,refresh};
})();
