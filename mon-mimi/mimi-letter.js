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
    return {at:value.at, mimi:value.mimi, basket:cleanBasket(value.basket)};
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
      return {stage,basket:cleanBasket(raw?.basket),first,latest,shared};
    }
    function summary() {
      const {stage,basket,first}=read();
      return {stage,basket,completed:!!first,firstAt:first?.at ?? null};
    }
    function change(action, value) {
      function write() {
        if (!current()) return false;
        const state=read();
        let kind=action;
        if ((action==='accept' && state.stage==='sealed') || (action==='replay' && state.stage==='picnic')) {
          state.stage='packing';state.basket=[];
        } else if (action==='toggle' && state.stage==='packing' && validFruit(value)) {
          if (state.basket.includes(value)) state.basket=state.basket.filter(id=>id!==value);
          else if (state.basket.length<2) state.basket.push(value);
          else return false;
        } else if (action==='finish' && state.stage==='packing' && state.basket.length===2 &&
            value && value.basket?.join('|')===state.basket.join('|') && imageURL(value.mimi)) {
          const photo={at:now(),mimi:value.mimi,basket:[...state.basket]};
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
    return {summary,change,photo,sharedFruit:id=>read().shared.includes(id)};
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
    function focus(target) {host.querySelector(target)?.focus({preventScroll:true});}
    async function perform(id,value,focusAfter) {
      if(busy)return;
      busy=true;message='';host.setAttribute('aria-busy','true');
      let changed=false;
      try {
        if(id==='finish'){
          const basket=model.summary().basket;
          const mimi=await callbacks.captureMimi();
          if(!host.isConnected)return;
          changed=await model.change(id,{mimi,basket});
        } else changed=await model.change(id,value);
      } catch {}
      finally {busy=false;host.removeAttribute('aria-busy');}
      if(!host.isConnected)return;
      if(!changed)message='Ton panier n’a pas pu être enregistré. Tu peux réessayer.';
      if(changed && id==='accept')callbacks.onMood?.('On prépare le panier pour Aya ?','happy');
      if(changed && id==='finish')callbacks.onMood?.('Salam Aya ! On a apporté de quoi partager !','happy');
      if(changed && id==='replay')callbacks.onMood?.('Qu’est-ce qu’on emporte cette fois ?','welcome');
      draw();focus(focusAfter || '.aya-letter-title');
    }
    function draw() {
      const s=model.summary();
      const content=el('div','aya-letter-content');
      const status=el('p','aya-letter-status',message);status.setAttribute('role','status');
      const title=el('h3','aya-letter-title');
      title.tabIndex=-1;
      if(s.stage==='sealed'){
        const note=el('article','aya-letter-note');
        title.textContent='Une invitation au pique-nique';
        note.append(title,el('p',null,'Salam !'),el('p',null,'J’ai étalé ma nappe dans le jardin. Vous venez pique-niquer avec moi ? Apportez deux fruits à partager, j’ai gardé une place pour vous !'),el('span','aya-signature','Aya'));
        content.append(note,action('Préparer le panier','accept',()=>perform('accept'),true));
      }else if(s.stage==='packing'){
        title.textContent='Le panier pour Aya';
        const basket=el('div','aya-basket');basket.setAttribute('aria-label','Panier');
        const items=el('div','aya-basket-fruits');
        s.basket.forEach(id=>items.append(fruitArt(id)));
        basket.append(items);
        const counter=el('p','aya-basket-count',s.basket.length+' / 2 fruits');
        counter.setAttribute('aria-live','polite');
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
        depart.disabled=s.basket.length!==2;
        content.append(title,el('p','aya-letter-intro','Choisis deux fruits différents à partager.'),basket,counter,picks,depart);
      }else{
        title.textContent='Le pique-nique avec Aya';
        const picture=photoFigure(model.photo(false));
        content.append(title);
        if(picture)content.append(picture);
        content.append(el('p','aya-letter-intro','« Bismillah ! Merci pour les fruits, on partage ? » — Aya'));
        if(callbacks.onAlbum)content.append(action('Voir notre souvenir','album',callbacks.onAlbum,true));
        content.append(action('Préparer un autre panier','replay',()=>perform('replay')));
      }
      content.append(status,action('Retour à la chambre','exit',callbacks.onExit));
      host.replaceChildren(content);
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
    memoryPhoto:()=>photoFigure(model.photo(true))
  });
})(globalThis);

