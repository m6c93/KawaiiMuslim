const byId=id=>document.getElementById(id);
const effects=[
  ['plain','Uni'],['glitter','Paillettes'],['gradient','Dégradé'],['water','Aquarelle'],
  ['checks','Vichy'],['flowers','Sakura'],['stars','Étoiles'],['hearts','Cœurs']
];
const basic=new Map();
const colorHex=/^#[0-9a-f]{6}$/i;
export function studio({getColor,setEffect}){
  const main=byId('editorApp'), panel=byId('moreOptions'), palette=byId('palette');
  const pencils=[...palette.querySelectorAll('[data-color]')];
  let recents=[];
  const setSwatch=(el,color,name)=>{
    el.style.setProperty('--color',color);
    el.dataset.color=color; el.title=name;
    el.setAttribute('aria-label',name);
    el.setAttribute('aria-pressed',String(color===getColor()));
  };
  function row(id,entries){
    byId(id).replaceChildren(...entries.map(([value,name])=>{
      const b=document.createElement('button');
      b.type='button'; b.className='color';setSwatch(b,value,name);return b;
    }));
  }
  row('pastelRow',[['#ffaac8','Rose sakura'],['#c6adef','Lilas'],['#92cff6','Ciel'],
    ['#93dfca','Menthe'],['#ffe28a','Vanille'],['#ffbf95','Abricot']]);
  row('skinRow',[['#ffe1c7','Ivoire'],['#efbf9e','Sable'],['#da996e','Miel'],
    ['#b47250','Caramel'],['#864829','Châtaigne'],['#552f28','Ébène']]);
  for(const el of main.querySelectorAll('[data-color]'))basic.set(el.dataset.color,el.title);
  const recentBox=byId('recentBox');
  function remember(value){
    if(!colorHex.test(value) || recents[0]===value)return;
    recents=[value,...recents.filter(hex=>hex!==value)].slice(0,6);
    recentBox.hidden=false;
    row('recentRow',recents.map(hex=>[hex,basic.get(hex)||'Ma couleur']));
  }
  function pick(value,name){
    if(!colorHex.test(value))return;
    if(!pencils.some(p=>p.dataset.color===value)){
      const slot=pencils.find(p=>p.dataset.extra) || pencils.at(-1);
      slot.dataset.extra='1';
      setSwatch(slot,value,name);
    }
    byId('customColor').value=value;
  }
  // The main strip always has six pencils. All original colours remain available.
  const classic=document.querySelector('#skinRow + h3 + .paint-row');
  for(const pencil of pencils)classic.append(pencil.cloneNode());
  function restore(strokes){
    const used=new Set();
    for(let i=strokes.length-1;i>=0 && used.size<6;i--){
      const s=strokes[i];
      if(!s.eraser && colorHex.test(s.color))used.add(s.color);
    }
    [...used].reverse().forEach(remember);
  }
  const effectButton=byId('paintEffects');
  for(const [id,title] of effects){
    const b=document.createElement('button');
    b.type='button';b.dataset.effect=id;b.className='paint-option';
    const swatch=document.createElement('canvas');
    swatch.width=160;swatch.height=76;swatch.setAttribute('aria-hidden','true');
    b.append(swatch,title); byId('effectGrid').append(b);
    b.onclick=()=>setEffect(id);
  }
  const sakura=byId('stickers').querySelector('canvas').getContext('2d');
  sakura.fillStyle='#ffb5ce';KMPaint.blossom(sakura,25,25,47,true);
  function sync(effect,tool,erase){
    const visible=!erase && tool!=='sticker' && effect!=='plain';
    effectButton.classList.toggle('active',visible);
    const current=effects.find(([id])=>id===effect)[1];
    effectButton.querySelector('span').textContent=visible?current:'Motifs';
    effectButton.setAttribute('aria-label','Motifs · '+current);
    for(const button of byId('effectGrid').children){
      const ctx=button.firstChild.getContext('2d');
      ctx.clearRect(0,0,160,76);
      ctx.fillStyle=KMPaint.paint(ctx,{color:getColor(),effect:button.dataset.effect});
      ctx.fillRect(0,0,160,76);
      const active=effect===button.dataset.effect;
      button.setAttribute('aria-pressed',String(active));button.classList.toggle('active',active);
    }
    const secondary=main.querySelector('#paintExtraTools [data-tool="'+tool+'"]');
    byId('paintMore').classList.toggle('active',!erase && !!secondary);
    byId('paintMore').lastChild.textContent=secondary&&!erase?(tool==='sticker'?'Tampon':secondary.textContent):'Plus';
  }
  byId('customColor').addEventListener('change',()=>panel.close());
  byId('caseToggle').onclick=event=>{
    const collapsed=main.classList.toggle('case-closed');
    const toggle=event.currentTarget;
    toggle.title=collapsed?'Ouvrir la trousse':'Ranger la trousse';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-expanded',String(!collapsed));
    byId('paintCase').hidden=collapsed;
  };
  function celebrate(preview,gallery,book,ribbon){
    const dialog=byId('bravo');
    byId('finishedPreview').src=preview;
    byId('openGallery').href=gallery.href;
    if(book){byId('returnBook').href=book.href;byId('returnBook').hidden=false;}
    if(ribbon){
      byId('bowNote').textContent=ribbon.message;
      byId('bowNote').hidden=false;byId('tryBow').hidden=!ribbon.ready;
    }
    dialog.oncancel=e=>{e.preventDefault();location.assign(gallery.href);};
    dialog.showModal();
  }
  return {sync,restore,pick,remember,celebrate};
}

// Reuse the transparent silhouette of the actual template as the cut line.
// Only the small ribbon cutout, never a child's full drawing, enters the wardrobe.
export function saveRibbon(base,drawing,child){
  try{
    const profile=window.KMActivityProgress;
    if(!profile?.isCurrent() || !child || !['child:'+child,'parent:'].some(s=>
        s==='parent:'?profile.scope?.startsWith(s):profile.scope===s))
      return {message:'Ton dessin est dans ta galerie. Ouvre ton profil enfant pour créer un nœud à porter.'};
    const mini=document.createElement('canvas');
    mini.width=mini.height=256;
    const ctx=mini.getContext('2d');
    ctx.drawImage(base,0,0,256,256);ctx.drawImage(drawing,0,0,256,256);
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(document.getElementById('ribbonCut'),0,0,256,256);
    const prefix='kmw.monmimi.profile:child:'+child+':';
    localStorage.setItem(prefix+'atelier.ribbon.v1',mini.toDataURL('image/png'));
    localStorage.removeItem(prefix+'companion.portrait.v1');
    const ready=profile.scope==='child:'+child;
    return {ready,message:ready?'Ton nœud est dans le dressing de Mimi sur cet appareil.':'Retrouve ce nœud avec le profil de l’enfant sur cet appareil.'};
  }catch{return {message:'Ton dessin est dans ta galerie. Le dressing manque de place sur cet appareil.'};}
}
