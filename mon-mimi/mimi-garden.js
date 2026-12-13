/* The room and the Today invitation read the same profile-scoped, permanent pots. */
(function (world) {
  'use strict';
  const seeds = {
    rose:      {name:'Rose',       petals:['#943d63','#de7194','#ffb9c9']},
    bleuet:    {name:'Bleuet',     petals:['#455c99','#82a2e3','#c3d6fa']},
    tournesol: {name:'Tournesol',  petals:['#965c2c','#edab42','#ffe693']},
    paquerette:{name:'Pâquerette', petals:['#847881','#f5e5e3','#fffaf0'], after:1},
    lavande:   {name:'Lavande',    petals:['#685281','#a790ca','#d9c9eb'], after:2},
    cosmos:    {name:'Cosmos',     petals:['#995269','#eda3ab','#ffd7cd'], after:3},
    tulipe:    {name:'Tulipe',     petals:['#9c5567','#e391a0','#ffd3ce'], season:'printemps'},
    coquelicot:{name:'Coquelicot', petals:['#995650','#ea8e7c','#ffc3a0'], season:'été'},
    aster:     {name:'Aster',      petals:['#776086','#bd9dc8','#e6d5eb'], season:'automne'},
    perceneige:{name:'Perce-neige',petals:['#6a8b7b','#d6e8d8','#fffdf1'], season:'hiver'}
  };
  const names = Object.keys(seeds);
  const borders = {creme:'Crème', vichy:'Vichy rose', sauge:'Lin sauge',pois:'Petits pois',lilas:'Rayures lilas',bleu:'Vichy bleu',abricot:'Lin abricot',miel:'Ruban miel',menthe:'Confettis menthe',peche:'Velours pêche'};
  const ornaments = {
    simple:{name:'Sans ornement'}, noeud:{name:'Petit nœud'}, moulin:{name:'Moulin à vent'},
    coeur:{name:'Cœur'}, etoile:{name:'Étoile'}, lune:{name:'Lune'}, arrosoir:{name:'Arrosoir'},
    coccinelle:{name:'Coccinelle'}, feuille:{name:'Feuille'}, marguerite:{name:'Marguerite'}, fraise:{name:'Fraise'},
    papillon:{name:'Papillon', after:1}, nichoir:{name:'Nichoir', after:3}, lanterne:{name:'Lanterne', after:6}
  };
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
  function createGarden({storage, now=Date.now, timezone=zone, current=()=>true, locks, scope='', changed=()=>{}, family=()=>false}) {
    function item(k) {
      try { return JSON.parse(storage.getItem(k)); } catch { return null; }
    }
    function write(k, value) {
      try { storage.setItem(k, JSON.stringify(value)); return true; } catch { return false; }
    }
    function edit(fn) {
      const update = () => current() && fn();
      return locks?.request ? locks.request('mon-mimi-garden:'+scope,update) : Promise.resolve(update());
    }
    function read(id) {
      const pot = item(key(id));
      if (!pot || !Number.isFinite(pot.planted) || !pot.zone) return null;
      try { day(pot.planted,pot.zone); } catch { return null; }
      const watered = Number.isFinite(pot.watered) && pot.watered>=pot.planted ? pot.watered : null;
      const bloomed = watered!==null && Number.isFinite(pot.bloomed) && pot.bloomed>=watered ? pot.bloomed : null;
      return {id,zone:pot.zone,planted:pot.planted,watered,bloomed};
    }
    function readyToTend(pot){
      if(!pot || pot.bloomed!==null)return false;
      const last=pot.watered??pot.planted, at=now();
      return at>=last && day(at,pot.zone)>day(last,pot.zone);
    }
    function summary() {
      const pots = names.map(read).filter(Boolean).sort((a,b)=>a.planted-b.planted);
      const blooms = pots.filter(p=>p.bloomed!==null);
      const flowers = blooms.length;
      const today = day(now(),timezone());
      const month = Number(today.slice(5,7));
      const season = ['hiver','printemps','été','automne'][Math.floor(month%12/3)];
      const seasonal = names.find(id=>seeds[id].season===season);
      const growing=pots.filter(p=>p.bloomed===null);
      const full=family();
      const capacity=full?names.length:1;
      const free = names.filter(id => {
        if(growing.length>=capacity || (!full && !['rose','bleuet','tournesol'].includes(id)))return false;
        if (pots.some(p=>p.id===id)) return false;
        const seed = seeds[id];
        return seed.season ? id===seasonal || flowers>=3 : flowers>=(seed.after || 0);
      });
      const pot = pots.find(p=>p.bloomed===null);
      const base = {pots, blooms, flowers, free, today, season, seasonal, growing, capacity,
        firstBloomAt:flowers ? Math.min(...blooms.map(p=>p.bloomed)) : null};
      if (!pot) {
        const hint = flowers>=2 ? 'Quelles fleurs veux-tu réunir en bouquet ?'
          : flowers ? 'Une nouvelle graine t’attend.' : 'Choisis ta première graine.';
        return {...base,stage:flowers?3:0,color:blooms.at(-1)?.id||'rose',ready:true,hint,
          action:flowers>=2?'Composer un bouquet':'Choisir une graine'};
      }
      const stage=pot.watered===null?1:2;
      const last=stage===1?pot.planted:pot.watered;
      const ready=now()>=last && day(now(),pot.zone)>day(last,pot.zone);
      return {...base,stage,color:pot.id,ready,
        hint:stage===1?(ready?'Ta pousse attend un peu d’eau.':'Ta graine est plantée. Arrose-la dès demain.'):
          (ready?'Ton bouton est prêt à éclore.':'Un bouton se forme. Il pourra éclore dès demain.'),
        action:stage===1?'Arroser la pousse':'Faire éclore la fleur'};
    }
    function act(id, expected) {
      return edit(() => {
        if (!Object.hasOwn(seeds,id)) return false;
        const s=summary();
        let pot=read(id);
        const t=now();
        if (expected==='planted' && !pot && s.free.includes(id)) {
          pot={id,zone:timezone(),planted:t,watered:null,bloomed:null};
        } else if (readyToTend(pot) &&
              (expected==='watered' && pot.watered===null || expected==='bloomed' && pot.watered!==null)) {
          pot[expected]=t;
        } else return false;
        if (!write(key(id),pot)) return false;
        changed(expected,id,t);
        return true;
      });
    }
    // A separate record per pair preserves two different creations even without Web Locks.
    const pairKey = ids => 'garden.bouquet.v1.'+ids.join('.');
    function bouquetRecord(ids) {
      const value = item(pairKey(ids));
      return Number.isFinite(value?.first) && Number.isFinite(value?.last) && value.last>=value.first
        ? {ids,first:value.first,last:value.last} : null;
    }
    function collection(blooms=summary().blooms) {
      const ids=blooms.map(p=>p.id).sort();
      const saved=[];
      for(let i=0;i<ids.length;i++) {
        for(const second of ids.slice(i+1)) {
          const record=bouquetRecord([ids[i],second]);
          if(record) saved.push(record);
        }
      }
      return saved.sort((a,b)=>b.last-a.last);
    }
    function compose(left,right) {
      return edit(() => {
        const ids=[left,right].sort();
        if(left===right || !ids.every(id=>Object.hasOwn(seeds,id) && read(id)?.bloomed!=null)) return false;
        const old=bouquetRecord(ids);
        const known=old ? null : collection().length;
        const at=now();
        if(!write(pairKey(ids),{first:old?.first??at,last:Math.max(at,old?.last??at)})) return false;
        changed('bouquet',ids,at);
        const surprise=old ? null : Object.values(ornaments).find(x=>x.after===known+1);
        return {surprise:surprise?.name || null};
      });
    }
    function decor(count) {
      const border=item('garden.decor.v1.border');
      const ornament=item('garden.decor.v1.ornament');
      return {
        border:Object.hasOwn(borders,border)?border:'creme',
        ornament:Object.hasOwn(ornaments,ornament) && count>=(ornaments[ornament].after||0)?ornament:'simple'
      };
    }
    function decorate(group,id) {
      return edit(() => {
        if(group==='border') {
          if(!Object.hasOwn(borders,id)) return false;
        } else if(group==='ornament') {
          if(!Object.hasOwn(ornaments,id) || (ornaments[id].after||0)>collection().length) return false;
        } else return false;
        if(!write('garden.decor.v1.'+group,id)) return false;
        changed('decor',id,now());
        return true;
      });
    }
    return {summary,act,collection,compose,decor,decorate,readyToTend};
  }
  if (typeof module!=='undefined' && module.exports) module.exports={createGarden,seeds,borders,ornaments};
  if (typeof document==='undefined') return;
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
  world.MimiGardenData={createGarden,seeds,borders,ornaments};
})(globalThis);
