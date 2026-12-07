/* Each pot belongs to the current Mimi profile and keeps its flower once it blooms. */
(function (world) {
  'use strict';
  const seeds = {
    rose: {name:'Rose', petals:['#943d63','#de7194','#ffb9c9']},
    bleuet: {name:'Bleuet', petals:['#455c99','#82a2e3','#c3d6fa']},
    tournesol: {name:'Tournesol', petals:['#965c2c','#edab42','#ffe693']}
  };
  const names = Object.keys(seeds);
  const key = id => 'garden.pot.v1.'+id;
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const calendars = new Map();
  function day(at, timezone) {
    if (!calendars.has(timezone)) calendars.set(timezone, new Intl.DateTimeFormat('en-CA', {
      timeZone:timezone, calendar:'gregory', numberingSystem:'latn', year:'numeric', month:'2-digit', day:'2-digit'
    }));
    const parts = Object.fromEntries(calendars.get(timezone).formatToParts(new Date(at)).map(p=>[p.type,p.value]));
    return parts.year+'-'+parts.month+'-'+parts.day;
  }
  function createGarden({storage, now=Date.now, timezone=zone, current=()=>true, locks, scope='', changed=()=>{}}) {
    function read(id) {
      let pot;
      try {
        pot = JSON.parse(storage.getItem(key(id)));
        if (!pot || !Number.isFinite(pot.planted) || !pot.zone) return null;
        day(pot.planted,pot.zone);
      } catch {return null;}
      const watered = Number.isFinite(pot.watered) && pot.watered>=pot.planted ? pot.watered : null;
      const bloomed = watered!==null && Number.isFinite(pot.bloomed) && pot.bloomed>=watered ? pot.bloomed : null;
      return {id,zone:pot.zone,planted:pot.planted,watered,bloomed};
    }
    function summary() {
      const pots = names.map(read).filter(Boolean).sort((a,b)=>a.planted-b.planted);
      const blooms = pots.filter(p=>p.bloomed!==null);
      const free = names.filter(id=>!pots.some(p=>p.id===id));
      const pot = pots.find(p=>p.bloomed===null);
      const base = {pots,free,flowers:blooms.length,firstBloomAt:blooms.length?Math.min(...blooms.map(p=>p.bloomed)):null};
      if (!pot) {
        const filled=free.length===0;
        return {...base,stage:blooms.length?3:0,color:blooms.at(-1)?.id||'rose',ready:!filled,
          hint:filled?'Tes trois fleurs ont éclos.':blooms.length?'Il reste de la place pour une graine.':'Choisis ta première graine.',
          action:filled?'Admire tes fleurs':blooms.length?'Une nouvelle graine':'Planter une graine'};
      }
      const stage=pot.watered===null?1:2;
      const last=stage===1?pot.planted:pot.watered;
      const time=now();
      const ready=time>=last && day(time,pot.zone)>day(last,pot.zone);
      return {...base,stage,color:pot.id,ready,
        hint:stage===1?(ready?'Ta pousse attend un peu d’eau.':'Ta graine est plantée. Arrose-la dès demain.'):
          (ready?'Ton bouton est prêt à éclore.':'Un bouton se forme. Il pourra éclore dès demain.'),
        action:stage===1?'Arroser la pousse':'Faire éclore la fleur'};
    }
    function act(id, expected) {
      const update = () => {
        if (!current() || !Object.hasOwn(seeds,id)) return false;
        const s=summary();
        let pot=read(id);
        const t=now();
        if (expected==='planted' && !pot && s.free.includes(id) && (s.stage===0 || s.stage===3)) {
          pot={id,zone:timezone(),planted:t,watered:null,bloomed:null};
        } else if (pot && s.color===id && s.ready &&
              (expected==='watered' && s.stage===1 || expected==='bloomed' && s.stage===2)) {
          pot[expected]=t;
        } else return false;
        try { storage.setItem(key(id),JSON.stringify(pot)); }
        catch {return false;}
        changed(expected,id,t);
        return true;
      };
      return locks?.request ? locks.request('mon-mimi-garden:'+scope,update) : Promise.resolve(update());
    }
    return {summary,act};
  }
  if (typeof module!=='undefined' && module.exports) module.exports={createGarden};
  if (typeof document==='undefined') return;

  // The Today card needs only a passive read and may be loaded before Mimi's room scripts.
  if (!/^\/mon-mimi(?:\/|$)/.test(window.location.pathname)) {
    const profile=world.KMActivityProgress;
    const storage=world.KMMimiProfileStore?.storage || {
      getItem(item) {
        return profile?.scope && profile.isCurrent()
          ? localStorage.getItem('kmw.monmimi.profile:'+profile.scope+':'+item) : null;
      }
    };
    world.MimiGarden={summary:createGarden({storage}).summary};
    return;
  }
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
  function art(id,stage) {
    const canvas=el('canvas','garden-pixel');canvas.width=30;canvas.height=34;canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');if(!ctx)return canvas;
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const [d,m,l]=seeds[id].petals;
    function draw(rows,ox,oy,palette) {
      rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(palette[ch])rect(x+ox,y+oy,1,1,palette[ch]);}));
    }
    const leaves={o:'#386853',g:'#62a980',h:'#a4d5a0',s:'#88c19a'};
    if(stage>=1){
      rect(14,stage===1?16:9,2,stage===1?8:15,leaves.o);
      draw(['oo....','ogo...','.ohgo.','..oggo','....oo'],9,stage===1?17:13,leaves);
      draw(['....oo','..ohoo','.oggo.','oggo..','oo....'],15,stage===1?15:16,leaves);
      if(stage===2)draw(['..dd..','.dlmd.','dlmmmd','.dmmmd','..ooo.'],12,5,{d,m,l,...leaves});
      if(stage===3)draw(plants[id],10,2,{d,m,l,y:'#ce914b'});
    }
    draw(['.ooooooooooooooooo.','oqqqqqqqqqqqqqqqqqo','orrrssrrrrrrrrrrruo','.ooooooooooooooooo.',
      '..ohrrrrrrrrrrruo..','..ohrrrrrrrrrrruo..','...ohrrrrrrrruuo...','...ohrrrrrrrruuo...','....orrruuuuuuo....','....ooooooooooo....'],
      5,22,MimiProps.potPalette());
    return canvas;
  }
  function greeting(s=model.summary()) {
    if(s.stage===1)return s.ready?'Regarde cette pousse ! Tu lui donnes un peu d’eau ?':'Notre graine est sous la terre. On viendra l’arroser ensemble !';
    if(s.stage===2)return s.ready?'Un bouton ! Touche-le pour découvrir notre fleur !':'Je vois un petit bouton. Quelle tête aura notre fleur ?';
    return s.flowers===3?'Trois fleurs, et on les a toutes fait pousser ensemble !':s.flowers?'Il reste une place au soleil. Quelle graine plante-t-on ?':'J’ai gardé trois graines pour notre jardin. Tu en choisis une ?';
  }
  function card() {
    const s=model.summary();
    const b=button('mimi-garden-card',undefined,()=>openSection('garden'));
    b.id='mimi-garden-link';
    b.append(art(s.color,s.stage));
    const copy=el('span','garden-card-copy');
    copy.append(el('strong','','Le jardin de Mimi'),el('span','',s.hint));
    b.append(copy,el('span','garden-arrow','›'));b.lastChild.setAttribute('aria-hidden','true');return b;
  }

  let screen=null;
  function paint(host,note='',effect='') {
    const s=model.summary();
    const board=el('div','garden-board');
    const pots=el('div','garden-pots');pots.setAttribute('role','list');pots.setAttribute('aria-label','Tes pots');
    for(let i=0;i<3;i++){
      const p=s.pots[i];const stage=!p?0:p.bloomed!==null?3:p.watered!==null?2:1;
      const tile=el('div','garden-tile'+(p?'':' is-empty'));
      tile.setAttribute('role','listitem');
      const name=p?seeds[p.id].name:'Pot libre';
      const status=['','graine plantée','en bouton','en fleur'][stage];
      if(p)tile.setAttribute('aria-label',name+', '+status);
      if(p && effect && p.id===effect.id)tile.classList.add('garden-'+effect.kind);
      if(p&&stage===2&&s.ready && s.color===p.id){
        const blossom=button('garden-blossom',undefined,()=>perform(p.id,'bloomed'));
        blossom.setAttribute('aria-label','Faire éclore '+name);
        blossom.append(art(p.id,stage));tile.append(blossom);
      }else tile.append(art(p?.id || 'rose',stage));
      tile.append(el('span','garden-plant-name',name));pots.append(tile);
    }
    board.append(pots);
    const instruction=el('p','garden-hint',s.hint);board.append(instruction);
    if(s.stage===0 || s.stage===3 && s.free.length){
      const picks=el('div','garden-picks');
      s.free.forEach(id=>{
        const pick=button('garden-seed',undefined,()=>perform(id,'planted'));
        pick.setAttribute('aria-label','Planter la graine de '+seeds[id].name.toLocaleLowerCase('fr'));
        const dot=el('span','garden-seed-color');
        dot.style.setProperty('--petal',seeds[id].petals[1]);
        pick.append(dot,document.createTextNode(seeds[id].name));
        picks.append(pick);
      });board.append(picks);
    }else if(s.stage===1 || s.stage===2){
      const steps=el('ol','garden-steps');steps.setAttribute('aria-label','Étapes de la fleur');
      ['Planter','Arroser','Faire éclore'].forEach((label,i)=>{
        const step=el('li',i<s.stage?'done':'',label);
        if(i===s.stage) step.setAttribute('aria-current','step');
        steps.append(step);
      });board.append(steps);
      if(s.ready)board.append(button('garden-action',s.action,()=>perform(s.color,s.stage===1?'watered':'bloomed')));
    }
    const end=el('div','garden-footer');
    const back=button('garden-back','Revenir dans la chambre',()=>openSection('home'));
    const feedback=el('p','garden-status',note);feedback.setAttribute('role','status');
    end.append(feedback,back);board.append(end);
    host.replaceChildren(board);
    host.dataset.gardenState=JSON.stringify([s.stage,s.color,s.ready,s.flowers]);
    async function perform(id,kind){
      if(host.dataset.pending==='1')return;
      host.dataset.pending='1';
      let ok=false;
      try{ok=await model.act(id,kind);}catch{}
      delete host.dataset.pending;
      if(!host.isConnected)return;
      const text=!ok?'Le jardin a changé ou n’a pas pu être enregistré. Tu peux réessayer.':
        kind==='planted'?'La graine est en terre !':kind==='watered'?'Quelques gouttes et voilà un bouton !':'Notre '+seeds[id].name.toLocaleLowerCase('fr')+' a fleuri !';
      say(text,ok?'happy':'gentle',ok);
      if(ok){chime(kind==='bloomed'?[523,659,784]:[523,659]);if(kind==='bloomed')sparkle();}
      paint(host,text,ok?{kind,id}:'');
      const status=host.querySelector('.garden-status');status.tabIndex=-1;status.focus({preventScroll:true});
    }
  }
  function mount(panel) {
    screen=el('div','mimi-garden');panel.append(screen);paint(screen);
  }
  function refresh() {
    if(document.hidden)return;
    const s=model.summary();
    const link=document.getElementById('mimi-garden-link');
    if(link && link.querySelector('.garden-card-copy span').textContent!==s.hint) {
      const focus=document.activeElement===link;const next=card();link.replaceWith(next);if(focus)next.focus({preventScroll:true});
    }
    if(screen?.isConnected && !screen.dataset.pending && screen.dataset.gardenState!==JSON.stringify([s.stage,s.color,s.ready,s.flowers]))paint(screen);
  }
  window.addEventListener('storage',e=>{
    if(e.key===null || mimiLogicalKey(e.key)?.startsWith('garden.pot.v1.')){
      refresh();document.dispatchEvent(new CustomEvent('mimi-garden-change',{detail:{kind:'sync'}}));
    }
  });
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  setInterval(()=>{if(screen?.isConnected || document.getElementById('mimi-garden-link'))refresh();},60000);
  function pot() {const s=model.summary();return art(s.color,s.stage);}
  world.MimiGarden={summary:model.summary,card,mount,greeting,pot};
})(globalThis);
