/* Aya's picnic is saved on the same child profile as Mimi's room. */
(function (world) {
  'use strict';
  const key = 'letter.aya.picnic.v1';
  const fruits = {fraise:'Fraise', poire:'Poire', myrtilles:'Myrtilles'};
  const validFruit = id => Object.hasOwn(fruits, id);
  const imageURL = value => typeof value === 'string' && value.length < 750000 &&
    /^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+=*$/.test(value);
  function cleanBasket(value) {
    return Array.isArray(value) ? [...new Set(value.filter(validFruit))].slice(0,2) : [];
  }
  function cleanPhoto(value) {
    if (!value || !Number.isSafeInteger(value.at) || value.at <= 0 ||
        !imageURL(value.mimi) || cleanBasket(value.basket).length !== 2) return null;
    const photo={at:value.at, mimi:value.mimi, basket:cleanBasket(value.basket)};
    if(typeof value.name==='string' && value.name)photo.name=value.name.slice(0,80);
    if(typeof value.companion==='string')photo.companion=value.companion;
    return photo;
  }
  function createLetter({storage, scope='', current=()=>true, now=Date.now, locks, notify=()=>{}}) {
    function read() {
      let raw;
      if (current()) {
        try {raw=JSON.parse(storage.getItem(key));} catch {}
      }
      const first=cleanPhoto(raw?.first);
      const stage=raw?.stage === 'picnic' && first ? 'picnic' :
        raw?.stage === 'packing' ? 'packing' : 'sealed';
      const latest=first ? cleanPhoto(raw?.latest) : null;
      const shared=Object.keys(fruits).filter(id=>first && (first.basket.includes(id) ||
        latest?.basket.includes(id) || (Array.isArray(raw?.shared) && raw.shared.includes(id))));
      const snackTurn=Number.isSafeInteger(raw?.snackTurn)?raw.snackTurn:0;
      return {stage,basket:cleanBasket(raw?.basket),first,latest,shared,snackTurn,noteRead:raw?.noteRead===true,pinned:cleanPhoto(raw?.pinned)};
    }
    function summary() {
      const {stage,basket,first,snackTurn}=read();
      return {stage,basket,completed:!!first,firstAt:first?.at ?? null,snackTurn};
    }
    function change(action, value) {
      function write() {
        if (!current()) return false;
        const state=read();
        let kind=action;
        if(action==='readNote' && state.first){
          state.noteRead=true;
        } else if(action==='pin'){
          const photo=[state.latest,state.first].find(p=>p && p.at===value?.at && p.mimi===value.mimi && p.basket.join()===value.basket?.join());
          if(!photo)return false;
          state.pinned=photo;
        } else if(action==='snack' && validFruit(value?.fruit) && Number.isSafeInteger(value.turn) && value.turn>state.snackTurn){
          // Keep the child's unfinished basket when returning from another activity.
          if(state.stage!=='packing' || !state.basket.length)state.basket=[value.fruit];
          state.stage='packing';state.snackTurn=value.turn;
        } else if ((action==='accept' && state.stage==='sealed') || (action==='replay' && state.stage==='picnic')) {
          state.stage='packing';state.basket=[];
        } else if (action==='toggle' && state.stage==='packing' && validFruit(value)) {
          if (state.basket.includes(value)) state.basket=state.basket.filter(id=>id!==value);
          else if (state.basket.length<2) state.basket.push(value);
          else return false;
        } else if (action==='finish' && state.stage==='packing' && state.basket.length===2 &&
            value && value.basket?.join('|')===state.basket.join('|') && imageURL(value.mimi)) {
          const photo=cleanPhoto({...value,at:now(),basket:[...state.basket]});
          state.shared=[...new Set([...state.shared,...photo.basket])];
          if (!state.first) {state.first=photo;kind='first';}
          else state.latest=photo;
          state.stage='picnic';
        } else return false;
        try {storage.setItem(key,JSON.stringify(state));} catch {return false;}
        notify(kind,state.first?.at);
        return true;
      }
      return locks?.request ? locks.request('mon-mimi-letter:'+scope,write) : Promise.resolve(write());
    }
    function photo(firstOnly) {
      const state=read();
      return firstOnly ? state.first : state.latest || state.first;
    }
    function hasNote(visitBegan){
      const state=read();
      return state.stage==='picnic' && !!state.first && !state.noteRead && state.first.at<visitBegan;
    }
    return {summary,change,photo,hasNote,pinned:()=>read().pinned,sharedFruit:id=>read().shared.includes(id)};
  }
  if (typeof module!=='undefined' && module.exports) module.exports={createLetter};
  if (typeof document==='undefined') return;

  const model=createLetter({storage:mimiStorage,scope:mimiProfile?.scope,current:mimiCanStore,locks:navigator.locks,
    notify:(kind,at)=>{
      if (kind==='first') document.dispatchEvent(new CustomEvent('mimi-letter-finish',{detail:{at}}));
    }
  });
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label!==undefined)node.textContent=label;
    return node;
  };
  function action(label,id,fn,primary=false) {
    const b=el('button',primary?'aya-letter-primary':'aya-letter-link',label);
    b.type='button';b.dataset.letterAction=id;b.onclick=fn;return b;
  }
  function fruitArt(id) {
    const canvas=el('canvas','aya-fruit');
    canvas.setAttribute('aria-hidden','true');
    MimiFoodArt.draw(canvas,id);
    return canvas;
  }
  function photoFigure(record) {
    if(!record)return null;
    const scene=el('div','aya-picnic-photo');
    scene.setAttribute('role','img');
    scene.setAttribute('aria-label','Aya et son compagnon sur la nappe de pique-nique avec les fruits du panier');
    const setting=el('img','aya-picnic-setting');setting.alt='';setting.src='picnic-aya.webp';setting.width=600;setting.height=400;
    const bird=el('img','aya-picnic-bird');bird.alt='';bird.src=record.mimi;
    const treats=el('span','aya-picnic-treats');record.basket.forEach(id=>treats.append(fruitArt(id)));
    scene.append(setting,bird,treats);
    return scene;
  }
  function mount(panel,callbacks) {
    const host=el('section','aya-mail');
    host.setAttribute('aria-label','Le courrier d’Aya');panel.append(host);
    let busy=false;
    let message='';
    function focus(target) {
      const current=host.querySelector(target);
      current?.focus({preventScroll:true});
      if(!current)return;
      const rect=current.getBoundingClientRect();
      if(rect.top<get('room-back').getBoundingClientRect().bottom || rect.bottom>innerHeight)current.scrollIntoView({block:'nearest'});
    }
    async function perform(id,value,focusAfter) {
      if(busy)return;
      MimiMailVoice.stop();
      busy=true;message='';host.setAttribute('aria-busy','true');
      let changed=false;
      try {
        if(id==='finish'){
          const basket=model.summary().basket;
          const mimi=await callbacks.captureMimi();
          if(!host.isConnected)return;
          changed=await model.change(id,{mimi,basket,name:MimiNames.bird(),companion:prefs.companion});
        } else changed=await model.change(id,value);
      } catch {}
      finally {busy=false;host.removeAttribute('aria-busy');}
      if(!host.isConnected)return;
      if(changed && id==='readNote' && value==='play'){openSection('scarf');return;}
      if(changed && id==='pin'){callbacks.onFrame();return;}
      if(!changed)message='Ton panier n’a pas pu être enregistré. Tu peux réessayer.';
      if(changed && id==='accept')callbacks.onMood?.('Choisis deux fruits pour Aya.','happy');
      if(changed && id==='toggle'){
        const count=model.summary().basket.length;
        callbacks.onMood?.(['Choisis deux fruits.','Encore un fruit !','Le panier est prêt, on y va ?'][count],'happy');
      }
      if(changed && id==='finish')callbacks.onMood?.('Salam Aya ! On a apporté de quoi partager !','happy');
      if(changed && id==='replay')callbacks.onMood?.('Qu’est-ce qu’on emporte cette fois ?','welcome');
      draw();
      if(changed && id!=='toggle')window.scrollTo(0,0);
      focus(focusAfter || '.aya-letter-title');
    }
    function draw() {
      const s=model.summary();
      const content=el('div','aya-letter-content');
      const status=el('p','aya-letter-status',message);status.setAttribute('role','status');
      const title=el('h3','aya-letter-title');
      title.tabIndex=-1;
      if(model.hasNote(MimiRoom.visitStartedAt())){
        const first=model.photo(true);
        const fruit=first.basket.map(id=>({fraise:'la fraise',poire:'la poire',myrtilles:'les myrtilles'})[id]).join(' et ');
        title.textContent='Le petit mot d’Aya';
        const note=el('article','aya-letter-note');
        note.append(title,el('p',null,'Salam !'),el('p',null,'Merci pour '+fruit+' au pique-nique. Je vous ai gardé un foulard tout doux pour jouer ensemble !'),el('span','aya-signature','Aya'));
        content.append(note,action('Jouer avec le foulard','readNote',()=>perform('readNote','play'),true),
          action('Revoir le pique-nique','readNote',()=>perform('readNote','photo')));
      }else if(s.stage==='sealed'){
        const note=el('article','aya-letter-note');
        title.textContent='Une invitation au pique-nique';
        note.append(title,el('p',null,'Salam !'),el('p',null,'J’ai étalé ma nappe dans le jardin. Vous venez pique-niquer avec moi ? Apportez deux fruits à partager, j’ai gardé une place pour vous !'),el('span','aya-signature','Aya'));
        const accept=action('Préparer le panier','accept',()=>perform('accept'),true);
        accept.prepend(MimiRoom.prop('snack'));
        content.append(note,accept);
      }else if(s.stage==='packing'){
        title.textContent='Le panier pour Aya';
        const basket=el('div','aya-basket');basket.setAttribute('aria-label','Panier');
        const items=el('div','aya-basket-fruits');
        s.basket.forEach(id=>items.append(fruitArt(id)));
        for(let i=s.basket.length;i<2;i++)items.append(el('span','aya-empty-slot',''));
        basket.append(items);
        const counter=el('p','aya-basket-count',s.basket.length+' / 2');
        counter.setAttribute('aria-live','polite');
        counter.setAttribute('aria-label',s.basket.length+' fruits sur 2');
        const picks=el('div','aya-fruit-picks');
        Object.entries(fruits).forEach(([id,label])=>{
          const selected=s.basket.includes(id);
          const b=action('', 'fruit',()=>perform('toggle',id,'[data-fruit="'+id+'"]'));
          b.dataset.fruit=id;b.className='aya-fruit-pick';
          b.setAttribute('aria-pressed',String(selected));
          b.disabled=!selected && s.basket.length===2;
          b.append(fruitArt(id),el('span',null,label));picks.append(b);
        });
        const depart=action('Partir au pique-nique','picnic',()=>perform('finish'),true);
        depart.prepend(icon('heart'));
        depart.disabled=s.basket.length!==2;
        title.append(counter);
        content.append(title,basket,picks,depart);
      }else{
        title.textContent='Le pique-nique avec Aya';
        const moment=model.photo(false);
        const picture=photoFigure(moment);
        content.append(title);
        if(picture)content.append(picture);
        const thanks={fraise:'la fraise',poire:'la poire',myrtilles:'les myrtilles'};
        const treats=moment.basket.map(id=>thanks[id]).join(' et ');
        content.append(el('p','aya-letter-intro','« Bismillah ! Merci pour '+treats+' ! On partage ? » — Aya'));
        content.append(action('Accrocher la photo dans ma chambre','pin',()=>perform('pin',moment),true));
        if(callbacks.onAlbum)content.append(action('Voir notre souvenir','album',callbacks.onAlbum));
        content.append(action('Préparer un autre panier','replay',()=>perform('replay')));
      }
      content.append(status);
      host.replaceChildren(content);
      paintIcons(host);
    }
    draw();
    live={host,draw};
  }
  let live=null;
  window.addEventListener('storage',e=>{
    if((e.key===null || mimiLogicalKey(e.key)===key) && live?.host.isConnected) live.draw();
  });
  world.MimiLetter=Object.freeze({
    mount,summary:model.summary,sharedFruit:model.sharedFruit,
    spokenText:()=>Array.from(document.querySelectorAll('.aya-mail .aya-letter-note p, .aya-mail .aya-signature'),node=>node.textContent).join(' '),
    packSnack:snack=>model.change('snack',snack),
    hasNote:model.hasNote, pinned:model.pinned, wallPhoto:()=>photoFigure(model.pinned()),
    memoryPhoto:()=>photoFigure(model.photo(true))
  });
})(globalThis);

