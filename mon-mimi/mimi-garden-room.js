/* The garden scene is loaded only in Mimi's room. */
(function (world) {
  'use strict';
  const {createGarden,seeds,borders,ornaments}=world.MimiGardenData;
  const model=createGarden({storage:mimiStorage,current:mimiCanStore,scope:mimiProfile?.scope,locks:navigator.locks,
    changed:(kind,id,at)=>{
      document.dispatchEvent(new CustomEvent('mimi-garden-change',{detail:{kind,id,at}}));
      if(kind==='bloomed') document.dispatchEvent(new CustomEvent('mimi-garden-bloom',{detail:{id,at}}));
    }
  });
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label!==undefined)node.textContent=label;
    return node;
  };
  function button(cls,label,handler) {
    const b=el('button',cls,label);b.type='button';b.onclick=handler;return b;
  }
  const plants = {
    rose:['....ddd....','..ddlldd...','.dlmmmlldd.','.dmmdddmld.','ddmmdlldmd.','dmmddmmmd..','.ddmmmdd...','...dddd....'],
    bleuet:['.dl..dl..ld','dlmddlldml.','.dmmmllmld.','ddmmddmmdd.','.lmmdydmml.','..ddmmdld..','.dllmmdml..','..dld..dd..'],
    tournesol:['...dl.dl...','.dllllmlld.','..lmdddlm..','dllmdydmlld','dllmdydmlld','..lmdddlm..','.dlllmllld.','...dl.dl...']
  };
  Object.assign(plants,{
    paquerette:['....ll.....','..llmll.l..','.lmmllmll..','lllmymmmll.','.lmyyymlll.','..llmllm...','..lml.lll..','...l...l...'],
    lavande:['.....dd....','....dlm....','..dmmd.....','..dlmdld...','...dmldm...','..dlmdd....','...dmld....','....dd.....'],
    cosmos:['.dll...lld.','dllmd.dmlld','.llmm.mmll.','..dmmyymd..','.lmmyyyml..','dllmd.dmll.','.dld...dld.','..d.....d..'],
    tulipe:['.d...d...d.','.ld.dld.dm.','.lmmlmmmlm.','.dllmmmmd..','..dlmmmd...','...dmmd....','....dd.....','...........'],
    coquelicot:['..lll..dd..','.lmmldlmmd.','dlmmmlmmmd.','dmmmmmlmmmd','.dmmdddmmmd','..dmdddmmd.','...dmmmmd..','....ddd....'],
    aster:['.l..m..l...','..l.m.ll.m.','m.llmll.l..','.mmmymmmll.','lllyyymmmm.','..lmyml.l..','.ll.m.ll.l.','...lm...l..'],
    perceneige:['.....gggg..','....go..go.','...og...ogo','..dld...ogo','.dllmd..og.','dlmllmd.og.','ldlmlml.go.','..d.d...g..']
  });
  const leaf = {o:'#386853',g:'#62a980',h:'#a4d5a0',s:'#88c19a'};
  function pixels(ctx,rows,ox,oy,palette) {
    rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
      if(palette[ch]) {ctx.fillStyle=palette[ch];ctx.fillRect(x+ox,y+oy,1,1);}
    }));
  }
  function flower(ctx,id,x,y) {
    const [d,m,l]=seeds[id].petals;
    pixels(ctx,plants[id],x,y,{d,m,l,y:'#ce914b',...leaf});
  }
  function sprig(id) {
    const canvas=el('canvas','garden-pixel');
    canvas.width=16;canvas.height=22;canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(ctx){
      pixels(ctx,['....og....','....og....','oh..og....','.oh.og....','..ogog..go','...oog.ggo','....ogogo.','....ogg...','....og....','....og....'],3,9,leaf);
      flower(ctx,id,3,2);
    }
    return canvas;
  }
  function art(id,stage) {
    const canvas=el('canvas','garden-pixel');canvas.width=30;canvas.height=34;canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');if(!ctx)return canvas;
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const [d,m,l]=seeds[id].petals;
    const draw=(rows,x,y,palette)=>pixels(ctx,rows,x,y,palette);
    const leaves=leaf;
    if(stage>=1){
      rect(14,stage===1?16:9,2,stage===1?8:15,leaves.o);
      draw(['oo....','ogo...','.ohgo.','..oggo','....oo'],9,stage===1?17:13,leaves);
      draw(['....oo','..ohoo','.oggo.','oggo..','oo....'],15,stage===1?15:16,leaves);
      if(stage===2)draw(['..dd..','.dlmd.','dlmmmd','.dmmmd','..ooo.'],12,5,{d,m,l,...leaves});
      if(stage===3)flower(ctx,id,10,2);
    }
    draw(['.ooooooooooooooooo.','oqqqqqqqqqqqqqqqqqo','orrrssrrrrrrrrrrruo','.ooooooooooooooooo.',
      '..ohrrrrrrrrrrruo..','..ohrrrrrrrrrrruo..','...ohrrrrrrrruuo...','...ohrrrrrrrruuo...','....orrruuuuuuo....','....ooooooooooo....'],
      5,22,MimiProps.potPalette());
    return canvas;
  }
  function bouquetArt(ids) {
    const canvas=el('canvas','garden-bouquet-art');
    canvas.width=32;canvas.height=27;canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(!ctx)return canvas;
    const palette={g:leaf.o,p:'#f6c6d0',l:'#fff0df',d:'#b47d85'};
    pixels(ctx,['g.......g','.g.....g.','..g...g..','...g.g...','....g....'],10,9,palette);
    ids.forEach((id,i)=>flower(ctx,id,4+12*i,3-i*2));
    pixels(ctx,['dlllllppppppd','.dllllpppppd.','..dlllppppd..','...dllpppd...','....dpppd....','...ppddpp....','.....dd......','.....dg......'],9,13,palette);
    return canvas;
  }
  const ornamentsArt={
    noeud:['dd.....dd','dppd.dppd','dpppdpppd','.ddpppdd.','..dp.dp..','..p...p..'],
    moulin:['..gg....p','..gsg..pp','...gsgppp','ppppod...','ppp.dds..','p..ddss..','....d....','....d....','....d....'],
    coeur:['.dd.dd.','dppdppd','dplpppd','.dpppd.','..dpd..','...d...'],
    etoile:['....y....','...yyy...','yyyyyyyyy','.yylyyy..','..yyyyy..','..yy.yy..','.y.....y.'],
    lune:['...yyyy..','..yyl....','.yyl.....','.yy......','.yyl.....','..yyll..y','...yyyyy.'],
    arrosoir:['...ggg...','..g...g..','..ggggg.d','..gsssggd','gggsssg.d','.ggsssgg.','..ggggg..'],
    coccinelle:['...oo....','..oppo...','.dopppd..','dppdpppd.','dopdpopd.','.dpdppd..','..dddd...'],
    feuille:['......ggg','...gggssg','..gsssgsg','.gsssgsg.','.gssgsg..','..gggg...','.gg......'],
    marguerite:['...lll...','.lllllll.','.lllylll.','lllyyylll','.lllylll.','.lllllll.','...lll...'],
    fraise:['..g.gg...','..ggggg..','.dpppppd.','dpplpplpd','dplpppppd','.dpplppd.','..dpppd..','...ddd...'],
    papillon:['dd.....dd','dpp...ppd','dppl.lppd','.dpsdspd.','..pdodp..','.pss.ssp.','..d...d..'],
    nichoir:['....d....','...dpd...','..dpppd..','.dpppppd.','ddddddddd','..sllls..','..slods..','..slods..','..sssss..','....d....'],
    lanterne:['...ddd...','..d...d..','..ddddd..','.dllllld.','.dslllsd.','.dslylsd.','.dsyyysd.','..ddddd..','....p....']
  };
  function ornamentArt(id) {
    const c=el('canvas','garden-ornament');c.width=12;c.height=12;c.setAttribute('aria-hidden','true');
    const ctx=c.getContext('2d');
    if(ctx && ornamentsArt[id])pixels(ctx,ornamentsArt[id],1,1,{d:'#886575',o:'#665165',p:'#eaa4b6',s:'#c4d6bd',g:'#729581',l:'#fff0d4',y:'#eab86c'});
    return c;
  }
  function greeting(s=model.summary()) {
    if(s.stage===1)return s.ready?'Regarde cette pousse ! Tu lui donnes un peu d’eau ?':'Notre petite graine est à l’abri dans son pot.';
    if(s.stage===2)return s.ready?'Le bouton va s’ouvrir. Viens voir ses pétales !':'Un petit bouton ! On pourra le voir éclore dès demain.';
    return s.flowers>=2?'Tu me composerais un bouquet avec nos fleurs ?':s.flowers?'Il reste une place au soleil. Quelle graine plante-t-on ?':'J’ai trouvé des graines. Laquelle veux-tu planter ?';
  }
  function card() {
    const s=model.summary();
    const b=button('mimi-garden-card',undefined,()=>openSection('garden'));
    b.id='mimi-garden-link';
    const copy=el('span','garden-card-copy');
    copy.append(el('strong','','Jardin'),el('span','',s.hint));
    b.append(art(s.color,s.stage),copy,el('span','garden-arrow','›'));b.lastChild.setAttribute('aria-hidden','true');return b;
  }
  const seasons={printemps:'Printemps',été:'Été',automne:'Automne',hiver:'Hiver'};
  const stageOf=p=>!p?0:p.bloomed!==null?3:p.watered!==null?2:1;
  let screen=null, view='bed', picked=[], decorGroup='border';

  function shelf(s,decor,effect) {
    const bed=el('div','garden-bed');
    bed.dataset.border=decor.border;
    const header=el('div','garden-season');
    header.append(el('span','',seasons[s.season]));
    if(decor.ornament!=='simple'){
      const label=el('span','garden-ornament-wrap');
      label.setAttribute('role','img');label.setAttribute('aria-label',ornaments[decor.ornament].name);
      label.append(ornamentArt(decor.ornament));header.append(label);
    }
    const pots=el('div','garden-pots');pots.setAttribute('role','list');pots.setAttribute('aria-label','Sur ton étagère');
    const visible=s.pots.slice(-3);
    const growing=s.pots.find(p=>p.bloomed===null);
    if(growing && !visible.includes(growing))visible[0]=growing;
    for(let i=0;i<3;i++){
      const p=visible[i],stage=stageOf(p);
      const tile=el('div','garden-tile'+(p?'':' is-empty'));
      tile.setAttribute('role','listitem');
      const name=p?seeds[p.id].name:'Pot libre';
      if(p)tile.setAttribute('aria-label',name+', '+['','graine plantée','en bouton','en fleur'][stage]);
      if(p && effect?.id===p.id)tile.classList.add('garden-'+effect.kind);
      if(p && stage===2 && s.ready && s.color===p.id){
        const blossom=button('garden-blossom',undefined,()=>grow(p.id,'bloomed'));
        blossom.setAttribute('aria-label','Faire éclore '+name);blossom.append(art(p.id,stage));tile.append(blossom);
      }else tile.append(art(p?.id || 'rose',stage));
      tile.append(el('span','garden-plant-name',name));pots.append(tile);
    }
    bed.append(header,pots);return bed;
  }
  function option(label,action,selected=false) {
    const b=button('garden-seed',label,action);
    b.setAttribute('aria-pressed',String(selected));return b;
  }
  function go(next) {
    if(!screen?.isConnected || screen.dataset.pending)return;
    view=next;picked=[];paint();
    screen.querySelector('.garden-heading')?.focus({preventScroll:true});
  }
  function heading(board,title) {
    const h=el('h3','garden-heading',title);h.tabIndex=-1;board.append(h);
  }
  function links(board,items) {
    const bar=el('div','garden-links');
    items.forEach(([label,target])=>bar.append(button('garden-secondary',label,()=>go(target))));
    board.append(bar);
  }
  function overview(board,s) {
    const growing=s.stage===1 || s.stage===2;
    board.append(el('p','garden-hint',s.hint));
    if(growing) {
      const steps=el('ol','garden-steps');steps.setAttribute('aria-label','Étapes de la fleur');
      ['Planter','Arroser','Faire éclore'].forEach((label,i)=>{
        const step=el('li',i<s.stage?'done':'',label);
        if(i===s.stage)step.setAttribute('aria-current','step');
        steps.append(step);
      });
      board.append(steps);
      if(s.ready)board.append(button('garden-action',s.action,()=>grow(s.color,s.stage===1?'watered':'bloomed')));
    } else board.append(button('garden-action',s.action,()=>go(s.flowers>=2?'bouquet':'seeds')));
    const items=[];
    if(!growing && s.flowers>=2 && s.free.length)items.push(['Semer une graine','seeds']);
    if(growing && s.flowers>=2)items.push(['Composer un bouquet','bouquet']);
    if(s.flowers)items.push(['Mon herbier','herbarium']);
    items.push(['Décorer','decor']);links(board,items);
  }
  function seedPicker(board,s) {
    heading(board,'Mes graines');
    const list=el('div','garden-seed-grid');
    const ids=[...s.free].sort((a,b)=>Number(b===s.seasonal)-Number(a===s.seasonal));
    for(const id of ids){
      const pick=button('garden-seed-packet',undefined,()=>grow(id,'planted'));
      pick.setAttribute('aria-label','Planter la graine de '+seeds[id].name.toLocaleLowerCase('fr'));
      pick.append(art(id,3),el('strong','',seeds[id].name));
      if(id===s.seasonal)pick.append(el('small','','De saison'));
      list.append(pick);
    }
    board.append(list);
    if(s.flowers<3)board.append(el('p','garden-caption','À trois fleurs écloses, tu peux choisir les graines de toutes les saisons.'));
  }
  function herbarium(board,s) {
    heading(board,'Mon herbier');
    board.append(el('p','garden-caption',s.flowers+' / '+Object.keys(seeds).length+' variétés en fleur'));
    const list=el('ul','garden-flower-grid');
    s.blooms.forEach(p=>{
      const li=el('li','');li.append(art(p.id,3),el('span','',seeds[p.id].name));list.append(li);
    });
    board.append(list);
    const next=Object.values(seeds).find(seed=>seed.after===s.flowers+1);
    if(next)board.append(el('p','garden-caption','Après la prochaine floraison, tu trouveras une nouvelle graine de '+next.name.toLocaleLowerCase('fr')+'.'));
    if(s.free.length && s.stage===3)links(board,[['Semer une graine','seeds']]);
  }
  function decorate(board,decor,count) {
    heading(board,'Décorer mon jardin');
    const tabs=el('div','dress-spaces');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Élément du jardin');
    for(const [key,title] of [['border','Bordure'],['ornament','Ornement']]){
      const tab=option(title,()=>{decorGroup=key;paint();screen.querySelector('[data-decor-group="'+key+'"]').focus({preventScroll:true});},key===decorGroup);
      tab.dataset.decorGroup=key;tabs.append(tab);
    }
    board.append(tabs);
    const group=decorGroup,choices=group==='border'?borders:ornaments;
    const field=el('div','garden-decor-options');
    field.setAttribute('role','group');field.setAttribute('aria-label',group==='border'?'Bordures':'Ornements');
      for(const [id,value] of Object.entries(choices)){
        if(value.after>count)continue;
        const b=option(value.name||value,()=>commit(()=>model.decorate(group,id),'Décoration enregistrée.',{focus:group+'-'+id}),decor[group]===id);
        b.dataset.choice=group+'-'+id;
        if(group==='border'){const swatch=el('i','garden-swatch');swatch.dataset.border=id;b.prepend(swatch);}
        else if(id!=='simple')b.prepend(ornamentArt(id));
        field.append(b);
      }
    board.append(field);
  }
  const pairLabel=ids=>ids.map(id=>seeds[id].name).join(' + ');
  function bouquets(board,s,saved) {
    heading(board,'Mon atelier de bouquets');
    const dayIndex=Math.floor(Date.parse(s.today+'T00:00:00Z')/86400000);
    const muse=s.blooms[dayIndex%s.blooms.length].id;
    board.append(el('p','garden-caption','L’idée du jour de '+MimiNames.bird()+' : '+seeds[muse].name+' et une fleur de ton choix.'));
    const field=el('fieldset','garden-field');
    field.append(el('legend','','Choisis deux fleurs'));
    const preview=el('div','garden-bouquet-preview');
    const tie=button('garden-action','Nouer le bouquet',()=>{
      const [a,b]=picked;
      const note=result=>result.surprise ? 'Une surprise pour ton jardin ! Découvre le décor « '+result.surprise+' ».'
        : picked.includes(muse) ? 'Tu as choisi ma fleur du jour ! Merci pour le bouquet.' : 'Ton bouquet est prêt ! Tes fleurs sont toujours dans leurs pots.';
      return commit(()=>model.compose(a,b),note,{next:'bouquet',clear:true});
    });
    function update(){
      for(const b of field.querySelectorAll('button')){
        b.setAttribute('aria-pressed',String(picked.includes(b.dataset.flower)));
        b.disabled=picked.length===2 && !picked.includes(b.dataset.flower);
      }
      tie.disabled=picked.length!==2;
      const ids=picked.length?picked:saved[0]?.ids;
      preview.replaceChildren();
      if(ids)preview.append(bouquetArt(ids),el('span','',pairLabel(ids)));
      else preview.append(el('span','','Ton bouquet prendra forme ici.'));
    }
    for(const p of s.blooms){
      const b=option(seeds[p.id].name,()=>{
        picked=picked.includes(p.id)?picked.filter(id=>id!==p.id):[...picked,p.id];
        update();
      });
      b.dataset.flower=p.id;field.append(b);
    }
    board.append(preview,field,tie);update();
    if(saved.length){
      const details=el('details','garden-keepsakes');
      details.append(el('summary','','Mes bouquets ('+saved.length+')'));
      const list=el('ul','garden-flower-grid');
      saved.forEach(entry=>{const li=el('li','');li.append(bouquetArt(entry.ids),el('span','',pairLabel(entry.ids)));list.append(li);});
      details.append(list);board.append(details);
      links(board,[['Décorer mon jardin','decor']]);
    }
  }
  async function commit(change,note,{next=view,clear=false,focus,effect}={}) {
    const host=screen;
    if(!host?.isConnected || host.dataset.pending)return;
    host.dataset.pending='1';
    let ok=false;
    try{ok=await change();}catch{}
    delete host.dataset.pending;
    if(!host.isConnected || host!==screen)return;
    const message=ok?(typeof note==='function'?note(ok):note):'Le jardin n’a pas pu enregistrer ce choix. Tu peux réessayer.';
    if(ok){view=next;if(clear)picked=[];}
    say(message,ok?'happy':'gentle',ok);
    if(ok && effect){chime(effect.kind==='bloomed'?[523,659,784]:[523,659]);if(effect.kind==='bloomed')sparkle();}
    paint(message,ok?effect:null);
    const target=focus && host.querySelector('[data-choice="'+focus+'"]');
    (target || host.querySelector('.garden-status')).focus({preventScroll:true});
  }
  function grow(id,kind){
    const text=kind==='planted'?'La graine est en terre !':kind==='watered'?'Quelques gouttes et voilà un bouton !':seeds[id].name+' en fleur ! Retrouve-la dans ton herbier.';
    return commit(()=>model.act(id,kind),text,{next:'bed',effect:{id,kind}});
  }
  function state() {
    const s=model.summary(),saved=model.collection(s.blooms),decor=model.decor(saved.length);
    return {s,saved,decor};
  }
  function paint(note='',effect=null,data=state()) {
    const {s,saved,decor}=data;
    if(view==='bouquet' && s.flowers<2 || view==='seeds' && (s.stage===1 || s.stage===2 || !s.free.length))view='bed';
    const board=el('div','garden-board');
    if(view==='bed' || view==='decor')board.append(shelf(s,decor,effect));
    if(view==='bed')overview(board,s);
    if(view==='seeds')seedPicker(board,s);
    if(view==='bouquet')bouquets(board,s,saved);
    if(view==='herbarium')herbarium(board,s);
    if(view==='decor')decorate(board,decor,saved.length);
    const status=el('p','garden-status',note);status.setAttribute('role','status');status.tabIndex=-1;
    const back=view==='bed'?button('garden-back','Revenir dans la chambre',()=>openSection('home')):button('garden-back','Retour au jardin',()=>go('bed'));
    const end=el('div','garden-footer');end.append(status,back);board.append(end);
    screen.replaceChildren(board);
    screen.dataset.gardenState=JSON.stringify(data);
    if(view==='bed') {const h=screen.querySelector('.garden-hint');h.classList.add('garden-heading');h.tabIndex=-1;}
  }
  function mount(panel) {
    view='bed';picked=[];screen=el('div','mimi-garden');panel.append(screen);paint();
  }
  function refresh() {
    if(document.hidden)return;
    const link=document.getElementById('mimi-garden-link');
    if(link && link.querySelector('.garden-card-copy span').textContent!==model.summary().hint){
      const focused=document.activeElement===link;const next=card();link.replaceWith(next);if(focused)next.focus({preventScroll:true});
    }
    if(screen?.isConnected && !screen.dataset.pending){
      const data=state();
      if(screen.dataset.gardenState!==JSON.stringify(data))paint('',null,data);
    }
  }
  window.addEventListener('storage',e=>{
    if(e.key===null || mimiLogicalKey(e.key)?.startsWith('garden.')){
      refresh();document.dispatchEvent(new CustomEvent('mimi-garden-change',{detail:{kind:'sync'}}));
    }
  });
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  setInterval(()=>{if(screen?.isConnected || document.getElementById('mimi-garden-link'))refresh();},60000);
  function pot() {const s=model.summary();return art(s.color,s.stage);}
  world.MimiGarden={summary:model.summary,collection:model.collection,bouquetArt,card,mount,greeting,pot,sprig};
})(globalThis);
