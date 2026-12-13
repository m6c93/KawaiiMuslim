import {outfits,sprite} from './adventure-art.mjs?v=family-1';
import {medals,METRE} from './flight-engine.mjs?v=6';

const key='mimi-fly.costumes.v1';
export function inventory(raw) {
  let data;
  try {data=JSON.parse(raw)}catch{}
  const owned=new Set([0]);
  if(Array.isArray(data?.owned)){
    for(const id of data.owned)if(Number.isInteger(id)&&outfits[id]&&!outfits[id].family)owned.add(id);
  }
  return {
    coins:Number.isSafeInteger(data?.coins)&&data.coins>=0?data.coins:0,
    owned:[...owned],active:owned.has(data?.active)?data.active:0
  };
}
export function equip(data,id) {
  const outfit=outfits[id];
  if(!outfit || outfit.family || !Number.isInteger(id))return false;
  if(!data.owned.includes(id)){
    if(data.coins<outfit.price)return false;
    data.coins-=outfit.price;
    data.owned.push(id);
  }
  data.active=id;
  return true;
}
export function wardrobe({sheet,read,save,draw,best,chime}){
  const $=id=>document.getElementById(id);
  const dialog=$('closet');
  let data=inventory(read(key)),selected=data.active;
  // A Family selection is a preference, never an item bought with coins.
  const preference='mimi-fly.family-sky.v1';
  let special=Number(read(preference));
  const member=()=>typeof KMFamilyAccess!=='undefined' && KMFamilyAccess.allowed();
  const active=()=>member() && outfits[special]?.family ? special : data.active;
  const sync=()=>{
    save(key,JSON.stringify(data));
    $('balance').textContent=data.coins;
  };
  const display=()=>{
    $('balance').textContent=$('purse').textContent=data.coins;
    $('costumes').replaceChildren();
    outfits.forEach(({name,price,family},i)=>{
      const tile=document.createElement('button');
      tile.setAttribute('aria-pressed',String(i===selected));
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=176;
      const ctx=canvas.getContext('2d');
      ctx.translate(88,86);
      sprite(ctx,sheet,true,4,i,178);
      const label=document.createElement('strong');
      label.textContent=name;
      const tag=document.createElement('span');
      if(i===active())tag.textContent='Portée';
      else if(family)tag.textContent=member()?'Avec décor':'Famille';
      else if(data.owned.includes(i))tag.textContent='À toi';
      else {
        tag.className='price';
        tag.textContent=price;
        tile.setAttribute('aria-label',name+', '+price+' pièces');
      }
      tile.append(canvas,label,tag);
      tile.onclick=()=>{selected=i;display();$('costumes').children[i].focus({preventScroll:true})};
      $('costumes').append(tile);
    });
    const owned=data.owned.includes(selected), price=outfits[selected].price;
    const short=price-data.coins;
    const family=outfits[selected].family;
    $('equip').disabled=selected===active()||(!family && !owned && short>0);
    $('equip').textContent=selected===active()?'Tenue portée':family?(member()?'Porter et changer de ciel':'Découvrir avec un parent'):owned?'Porter cette tenue':
      short>0?'Il te manque '+short+(short===1?' pièce':' pièces'):'Débloquer pour '+price+' pièces';
    $('medals').replaceChildren();
    for(const target of medals){
      const el=document.createElement('li');
      el.className=best()>=target*METRE?'won':'';
      el.setAttribute('aria-label',target+' mètres, '+(el.className?'obtenue':'à atteindre'));
      const icon=document.createElement('b');
      icon.textContent='★';
      el.append(icon,target+' m');
      $('medals').append(el);
    }
  };
  $('collection').onclick=()=>{
    selected=active();
    display();
    dialog.showModal();
    dialog.scrollTop=0;
  };
  $('close').onclick=()=>dialog.close();
  $('equip').onclick=()=>{
    if(outfits[selected].family){
      if(!member()){
        window.KMDiscovery?.openUnlock('flight');
        return;
      }
      special=selected;save(preference,special);
      display();draw();chime(587,784,1047);
    }else if(equip(data,selected)){
      special=0;save(preference,0);
      sync();display();draw();chime(587,784,1047);
    }
  };
  sheet.addEventListener('load',()=>{if(dialog.open)display()});
  addEventListener('storage',e=>{
    if(e.key===preference){special=Number(e.newValue);if(dialog.open)display();draw();}
    if(e.key===key){
      data=inventory(e.newValue);
      $('balance').textContent=data.coins;
      if(dialog.open)display();
      draw();
    }
  });
  $('balance').textContent=data.coins;
  document.addEventListener('km-family-access',()=>{if(dialog.open)display();draw()});
  return {get active(){return active()},earn(){data.coins++;sync()}};
}
