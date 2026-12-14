/* Ready-to-try outfits only replace the pieces they contain. Trying one stays local to the fitting room. */
const MimiAtelier = (() => {
  const outfits = [
    {id:'pique-nique', name:'Pique-nique', line:'Mon panier est prêt pour le pique-nique !',
      pieces:{scarf:'pastel-corail',crest:'pastel-petale',accessory:'pastel-tilleul',satchel:'pastel-miel',ribbons:'aucun'}},
    {id:'lune', name:'Nuit étoilée', line:'Tu as vu ma petite lune ?',
      pieces:{scarf:'pastel-iris',crest:'pastel-iris',accessory:'pastel-iris',satchel:'pastel-iris',ribbons:'pastel-bleu'}},
    {id:'courrier', name:'Courrier d’Aya', line:'Une lettre pour Aya ! Je la glisse dans mon sac.',
      pieces:{scarf:'pastel-tilleul',crest:'nature',accessory:'pastel-petale',satchel:'pastel-caramel',ribbons:'pastel-corail'}}
  ];
  let fitting=null,refreshSelection=null,visit=0;
  function reset(){fitting=null;refreshSelection=null;++visit;}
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
    return !MimiDressing.legacy() && Object.entries(look.pieces).some(([key,id])=>MimiFinishes.needsFamily(key,id));
  }
  async function wear(look,status,apply){
    const companion=prefs.companion,ticket=visit;
    if(!look || fitting!==look || !mimiCanStore())return;
    if(familyLook(look)){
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
    panel.append(back,title,rail,status,apply,parent);
    function sync(){
      if(!apply.isConnected)return;
      const allowed=MimiFamily.allowed();
      for(const [entry,card,badge] of cards){
        card.setAttribute('aria-pressed',String(entry===fitting));
        badge.hidden=allowed || !familyLook(entry);
      }
      parent.replaceChildren();
      apply.hidden=!fitting;
      if(!fitting){apply.disabled=true;return;}
      const locked=!allowed && familyLook(fitting);
      const worn=Object.entries(fitting.pieces).every(([key,id])=>visibleStyle(key)===id);
      apply.disabled=locked || worn;
      apply.textContent=locked?'Tenue Famille':worn?'Tenue portée':keepLabel;
      if(locked)apply.prepend(MimiFamily.lock());
      if(locked)parent.append(MimiFamily.parentAction());
      status.textContent=worn?'Je porte déjà cette tenue !':'J’essaie la tenue « '+fitting.name+' ».';
    }
    refreshSelection=sync;
    for(const look of outfits){
      const option=button('','atelier-sample',()=>{
        fitting=look;++visit;
        sync();
        say(look.line,'welcome',false);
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
    for(const theme of MimiRoomThemes.options){
      const item=button('','atelier-sample',()=>{
        if(!mimiCanStore())return;
        if(MimiRoomThemes.locked(theme.id))return;
        prefs.roomTheme=theme.id;
        const saved=save('roomTheme');
        for(const b of options.children)b.setAttribute('aria-pressed',String(b===item));
        drawRoom();say(theme.message,'happy',false);chime([660,784]);
        status.textContent=theme.label+(saved?'':' · Pour cette visite');
      });
      item.disabled=MimiRoomThemes.locked(theme.id);
      if(item.disabled)item.append(MimiFamily.lock());
      item.dataset.theme=theme.id;
      item.setAttribute('aria-pressed',String(prefs.roomTheme===theme.id));
      const art=make('canvas',{width:64,height:48,'aria-hidden':'true'});MimiRoomThemes.preview(art,theme.id);
      item.append(art,make('span',{},theme.label));options.append(item);
    }
    if(!MimiFamily.allowed())panel.append(MimiFamily.parentAction());
  }
  return {reset,pieces,showOutfits,showThemes,refresh};
})();
