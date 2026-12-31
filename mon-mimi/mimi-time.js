/* Horaires de Mon Mimi. Instants en millisecondes, dates civiles dans la ville choisie. */
(function (scope) {
  'use strict';
  const frenchSuggestions = [["93066","Saint-Denis","93",2.3657,48.9378,149077,["93200","93210","93380"]],["75056","Paris","75",2.347,48.8589,2103778,["75001","75002","75003","75004","75005","75006","75007","75008","75009","75010","75011","75012","75013","75014","75015","75016","75017","75018","75019","75020","75116"]],["93029","Drancy","93",2.4446,48.925,72390,["93700"]],["93027","La Courneuve","93",2.3986,48.9341,47167,["93120"]],["93001","Aubervilliers","93",2.3886,48.9128,88365,["93300"]],["93008","Bobigny","93",2.4432,48.9073,56927,["93000"]],["94028","Créteil","94",2.4523,48.7845,93397,["94000"]],["92050","Nanterre","92",2.2018,48.8974,97783,["92000"]],["69123","Lyon","69",4.8351,45.758,519127,["69001","69002","69003","69004","69005","69006","69007","69008","69009"]],["13055","Marseille","13",5.3806,43.2803,886040,["13001","13002","13003","13004","13005","13006","13007","13008","13009","13010","13011","13012","13013","13014","13015","13016"]],["59350","Lille","59",3.0468,50.6311,238246,["59000","59160","59260","59777","59800"]],["31555","Toulouse","31",1.4328,43.6007,514819,["31000","31100","31200","31300","31400","31500"]],["67482","Strasbourg","67",7.7621,48.5691,293771,["67000","67100","67200"]],["33063","Bordeaux","33",-0.5848,44.8624,267991,["33000","33100","33200","33300","33800"]],["44109","Nantes","44",-1.5603,47.2382,327734,["44000","44100","44200","44300"]],["06088","Nice","06",7.2528,43.7032,357737,["06000","06100","06200","06300"]],["97411","Saint-Denis","974",55.4444,-20.9434,155634,["97400","97417","97490"]]];
  const departments = {"01":"Ain","02":"Aisne","03":"Allier","04":"Alpes-de-Haute-Provence","05":"Hautes-Alpes","06":"Alpes-Maritimes","07":"Ardèche","08":"Ardennes","09":"Ariège","10":"Aube","11":"Aude","12":"Aveyron","13":"Bouches-du-Rhône","14":"Calvados","15":"Cantal","16":"Charente","17":"Charente-Maritime","18":"Cher","19":"Corrèze","21":"Côte-d'Or","22":"Côtes-d'Armor","23":"Creuse","24":"Dordogne","25":"Doubs","26":"Drôme","27":"Eure","28":"Eure-et-Loir","29":"Finistère","2A":"Corse-du-Sud","2B":"Haute-Corse","30":"Gard","31":"Haute-Garonne","32":"Gers","33":"Gironde","34":"Hérault","35":"Ille-et-Vilaine","36":"Indre","37":"Indre-et-Loire","38":"Isère","39":"Jura","40":"Landes","41":"Loir-et-Cher","42":"Loire","43":"Haute-Loire","44":"Loire-Atlantique","45":"Loiret","46":"Lot","47":"Lot-et-Garonne","48":"Lozère","49":"Maine-et-Loire","50":"Manche","51":"Marne","52":"Haute-Marne","53":"Mayenne","54":"Meurthe-et-Moselle","55":"Meuse","56":"Morbihan","57":"Moselle","58":"Nièvre","59":"Nord","60":"Oise","61":"Orne","62":"Pas-de-Calais","63":"Puy-de-Dôme","64":"Pyrénées-Atlantiques","65":"Hautes-Pyrénées","66":"Pyrénées-Orientales","67":"Bas-Rhin","68":"Haut-Rhin","69":"Rhône","70":"Haute-Saône","71":"Saône-et-Loire","72":"Sarthe","73":"Savoie","74":"Haute-Savoie","75":"Paris","76":"Seine-Maritime","77":"Seine-et-Marne","78":"Yvelines","79":"Deux-Sèvres","80":"Somme","81":"Tarn","82":"Tarn-et-Garonne","83":"Var","84":"Vaucluse","85":"Vendée","86":"Vienne","87":"Haute-Vienne","88":"Vosges","89":"Yonne","90":"Territoire de Belfort","91":"Essonne","92":"Hauts-de-Seine","93":"Seine-Saint-Denis","94":"Val-de-Marne","95":"Val-d'Oise","971":"Guadeloupe","972":"Martinique","973":"Guyane","974":"La Réunion","976":"Mayotte"};
  const overseasZones = {'971':'America/Guadeloupe','972':'America/Martinique','973':'America/Cayenne','974':'Indian/Reunion','976':'Indian/Mayotte'};
  const gmpDepartments = new Set(['75','92','93','94']);
  const names = {Fajr:'Fajr',Dhuhr:'Dhuhr',Asr:'Asr',Maghrib:'Maghrib',Isha:'Isha'};
  const fields = ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
  const calculatedSource = 'Horaires calculés · Ligue islamique mondiale';
  const formatters = new Map();
  const dayRequests = new Map();
  const citiesUrl = '/data/prayer-fr-cities.json';
  let catalogRequest;

  function normalize(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
      .replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\bst\b/g,'saint').replace(/\bste\b/g,'sainte');
  }
  function french(row) {
    return {id:'fr:'+row[0],label:row[1]+' ('+row[2]+')',city:row[1],country:'France',timezone:overseasZones[row[2]] || 'Europe/Paris',longitude:row[3],latitude:row[4],official:gmpDepartments.has(row[2])};
  }
  const international = [
    ['Casablanca','Maroc','Africa/Casablanca',33.59,-7.60],['Rabat','Maroc','Africa/Casablanca',34.02,-6.84],
    ['Marrakech','Maroc','Africa/Casablanca',31.63,-8.00],['Fès','Maroc','Africa/Casablanca',34.03,-5.00],
    ['Tanger','Maroc','Africa/Casablanca',35.76,-5.83],['Alger','Algérie','Africa/Algiers',36.75,3.04],
    ['Oran','Algérie','Africa/Algiers',35.70,-0.63],['Tunis','Tunisie','Africa/Tunis',36.81,10.18],
    ['Dakar','Sénégal','Africa/Dakar',14.69,-17.45],['Bruxelles','Belgique','Europe/Brussels',50.85,4.35],
    ['Genève','Suisse','Europe/Zurich',46.20,6.14],['Montréal','Canada','America/Toronto',45.50,-73.57]
  ].map(([city,country,timezone,latitude,longitude])=>({id:'ville:'+normalize(city)+':'+normalize(country),city,country,label:city+' · '+country,timezone,latitude,longitude,official:false}));
  const places = frenchSuggestions.map(french).concat(international);

  function validZone(zone) {
    if (typeof zone!=='string' || !zone || zone.length>80) return false;
    try { formatter(zone); return true; } catch { return false; }
  }
  function formatter(zone) {
    if (!formatters.has(zone)) {
      if (formatters.size>40) formatters.clear();
      formatters.set(zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
    }
    return formatters.get(zone);
  }
  function parts(zone,ms) {
    return Object.fromEntries(formatter(zone).formatToParts(new Date(ms)).filter(item=>item.type!=='literal').map(item=>[item.type,item.value]));
  }
  function localDate(zone,ms) {
    const p=parts(zone,ms);
    return p.year+'-'+p.month+'-'+p.day;
  }
  function shift(date,n) {
    return new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
  }
  function zoneOffset(zone,instant) {
    const p=parts(zone,instant);
    return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute)-Math.floor(instant/60000)*60000;
  }
  function civilEpoch(zone,date,hhmm) {
    const wall=Date.parse(date+'T'+hhmm+':00Z');
    // Sampling either side includes both offsets on DST transition days.
    for(const offset of new Set([zoneOffset(zone,wall-86400000),zoneOffset(zone,wall+86400000)])) {
      const ms=wall-offset, p=parts(zone,ms);
      if (p.year+'-'+p.month+'-'+p.day===date && p.hour.padStart(2,'0')+':'+p.minute===hhmm) return ms;
    }
    return NaN; // A nonexistent local time cannot open a reward window.
  }
  function validCoordinates(place) {
    return place && Number.isFinite(place.latitude) && Math.abs(place.latitude)<=90 && Number.isFinite(place.longitude) && Math.abs(place.longitude)<=180;
  }
  function fromKmw(p) {
    if (!p || typeof p.label!=='string' || typeof p.city!=='string') return null;
    const zone=validZone(p.timeZone)?p.timeZone:null;
    const coordinates=validCoordinates(p);
    if (!zone) return null;
    return {id:typeof p.cityId==='string'?p.cityId:'manual:'+p.label,label:p.label,
      city:p.city,timezone:zone,...(coordinates?{latitude:p.latitude,longitude:p.longitude}:{})};
  }
  function defaultPlace() {
    try {
      const store=scope.localStorage;
      const mode=store.getItem('km-prayer-location-mode:v1');
      if(mode && mode!=='manual') return null;
      const p=JSON.parse(store.getItem('km-prayer-place:v1'));
      if (!p || p.version!==1 || p.kind!=='manual') return null;
      const byId=places.find(x=>x.id===p.cityId);
      if(byId) return byId;
      if(validCoordinates(p) && /^fr:[0-9A-Z]{5}$/.test(p.cityId || '') && typeof p.label==='string' && p.label.length<=200) {
        const code=p.cityId.slice(3);
        const dep=code.startsWith('97')?code.slice(0,3):code.slice(0,2);
        return {id:p.cityId,label:p.label,city:p.city,country:'France',latitude:p.latitude,longitude:p.longitude,timezone:overseasZones[dep] || 'Europe/Paris',official:gmpDepartments.has(dep)};
      }
      const exact=places.filter(x=>normalize(x.label)===normalize(p.label));
      return exact.length===1 ? exact[0] : fromKmw(p);
    } catch { return null; }
  }
  async function getJSON(url,local=false) {
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),9000);
    try {
      const response=await fetch(url,{headers:{Accept:'application/json'},credentials:local?'same-origin':'omit',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!response.ok) throw new Error('Horaires ou ville indisponibles.');
      return await response.json();
    } finally { clearTimeout(timer); }
  }
  async function catalog() {
    if (!catalogRequest) {
      catalogRequest=getJSON(citiesUrl,true).then(data=>{
        if(!Array.isArray(data.cities)) throw new Error('Catalogue indisponible.');
        return data.cities.map(row=>({row,name:normalize(row[1]),department:normalize(departments[row[2]])}));
      }).catch(e=>{catalogRequest=null;throw e;});
    }
    return catalogRequest;
  }
  async function search(query) {
    const q=normalize(query);
    if(!q) return places.slice(0,12);
    if(q.length<2) return [];
    let list;
    try { list=await catalog(); } catch { list=frenchSuggestions.map(row=>({row,name:normalize(row[1]),department:normalize(departments[row[2]])})); }
    const scored=[];
    for (const {row,name,department} of list) {
      const withCode=name+' '+row[2], withDepartment=name+' '+department;
      let rank;
      if(q===name || q===withCode || q===row[2].toLowerCase() || row[6].includes(q)) rank=0;
      else if(name.startsWith(q) || withCode.startsWith(q) || withDepartment.startsWith(q) || (q.length>=3 && row[6].some(c=>c.startsWith(q)))) rank=1;
      else if(name.includes(' '+q)) rank=2;
      if(rank!==undefined) scored.push({rank,pop:row[5] || 0,place:french(row)});
    }
    for (const place of international) {
      const title=normalize(place.label);
      if(title.includes(q)) scored.push({rank:normalize(place.city)===q?0:1,pop:100000,place});
    }
    scored.sort((a,b)=>a.rank-b.rank || b.pop-a.pop || a.place.label.localeCompare(b.place.label,'fr'));
    return scored.slice(0,16).map(item=>item.place);
  }

  function buildDay(date,zone,source,timings) {
    const events={};
    let previous=-Infinity;
    for(const key of fields) {
      const raw=timings[key];
      const match=typeof raw==='string' && /^(\d{1,2}):(\d{2})(?:\s+\([A-Za-z0-9+:\- ]{1,20}\))?$/.exec(raw);
      if(!match || Number(match[1])>23 || Number(match[2])>59) throw new Error('Horaire incomplet.');
      const label=match[1].padStart(2,'0')+':'+match[2];
      let at=civilEpoch(zone,date,label);
      // At some northern latitudes a returned Isha for a solar day is after midnight.
      if(key==='Isha' && Number.isFinite(at) && at<=previous && Number(match[1])<6) at=civilEpoch(zone,shift(date,1),label);
      if(!Number.isFinite(at) || at<=previous) throw new Error('Horaires incohérents.');
      events[key]={at,label}; previous=at;
    }
    return {date,zone,source,events};
  }

  function checkedPayload(payload,date,expectedZone) {
    const d=payload?.data;
    if(Number(payload?.code)!==200 || d?.date?.gregorian?.date!==date.split('-').reverse().join('-') || !validZone(d?.meta?.timezone)) throw new Error('Horaires non confirmés.');
    // Provider aliases may differ (e.g. Toronto and Montreal); accept only clocks
    // agreeing at local noon and on either side of the requested date.
    if(expectedZone && expectedZone!==d.meta.timezone) {
      const noon=Date.parse(date+'T12:00:00Z');
      if([-1,0,1].some(day=>zoneOffset(expectedZone,noon+day*86400000)!==zoneOffset(d.meta.timezone,noon+day*86400000))) throw new Error('Fuseau de la ville à vérifier.');
    }
    return {data:d,day:buildDay(date,d.meta.timezone,calculatedSource,d.timings || {})};
  }
  async function post(url,body) {
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),15000);
    try {
      const response=await fetch(url,{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{Accept:'application/json','Content-Type':'application/json'},
        body:JSON.stringify(body),signal:controller.signal});
      if(!response.ok) throw new Error('Horaires ou ville indisponibles.');
      return await response.json();
    } finally {clearTimeout(timer);}
  }
  function requestBody(place,date){
    const query={date,includeSunrise:true};
    if(validCoordinates(place)){
      query.latitude=place.latitude; query.longitude=place.longitude;
      if(/^fr:[0-9A-Z]{5}$/i.test(place.id)) query.cityId=place.id;
    }else query.city=place.city;
    return query;
  }
  function requestDay(place,date) {
    const query=requestBody(place,date), key=JSON.stringify(query);
    if(!dayRequests.has(key)){
      if(dayRequests.size>35)dayRequests.clear();
      const request=async()=>{
        // The dashboard also consults the MWL times when the mosque only has a poster.
        const payload=await post('/api/prayer-times',{...query,method:'mwl'});
        const checked=checkedPayload(payload,date,place.timezone);
        checked.day.source=payload.data.meta.source?.label || calculatedSource;
        return checked.day;
      };
      dayRequests.set(key,request().catch(error=>{dayRequests.delete(key);throw error}));
    }
    return dayRequests.get(key);
  }
  async function findInternational(city,country,ms) {
    city=String(city??'').trim();country=String(country??'').trim();
    if(!city || !country || city.length+country.length>115) throw new Error('Indique une ville et un pays.');
    const response=await post('/api/prayer-cities',{query:city+', '+country,scope:'world'});
    const results=(response.results || []).filter(p=>validCoordinates(p) && typeof p.label==='string').slice(0,8);
    return results.map(p=>({id:p.id,label:p.label,city:p.label,latitude:p.latitude,longitude:p.longitude,timezone:null}));
  }
  async function withTimezone(place,ms){
    if(validZone(place.timezone)) return place;
    const date=new Date(ms).toISOString().slice(0,10);
    const data=await post('/api/prayer-times',{...requestBody(place,date),method:'mwl'});
    if(!validZone(data.data?.meta?.timezone)) throw new Error('Fuseau de la ville à vérifier.');
    return {...place,timezone:data.data.meta.timezone};
  }
  async function load(place,ms) {
    if((!validCoordinates(place) && (typeof place?.city!=='string'||!place.city.trim())) || !validZone(place.timezone) || !Number.isFinite(ms)) throw new Error('Choisis ta ville pour connaître les horaires.');
    const date=localDate(place.timezone,ms), dates=[shift(date,-1),date,shift(date,1)];
    const results=await Promise.allSettled(dates.map(d=>requestDay(place,d)));
    if(results[1].status!=='fulfilled') throw results[1].reason;
    const days=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]), windows=[];
    for(const d of days) {
      const following=days.find(x=>x.date===shift(d.date,1));
      for(const [key,end] of [['Fajr','Sunrise'],['Dhuhr','Asr'],['Asr','Maghrib'],['Maghrib','Isha'],['Isha','Fajr']]) {
        const startEvent=d.events[key], endEvent=key==='Isha'?following?.events.Fajr:d.events[end];
        if(!endEvent || endEvent.at<=startEvent.at) continue;
        const endSource=key==='Isha'?following.source:d.source;
        const source=d.source===endSource?d.source:'Début : '+d.source+' ; fin : '+endSource;
        windows.push({key,name:names[key],id:d.date+':'+key,date:d.date,startsAt:startEvent.at,endsAt:endEvent.at,startLabel:startEvent.label,endLabel:endEvent.label,source});
      }
    }
    windows.sort((a,b)=>a.startsAt-b.startsAt);
    // Next prayer may be known even when its own final boundary is unavailable.
    const starts=days.flatMap(d=>Object.keys(names).map(key=>({key,name:names[key],date:d.date,startsAt:d.events[key].at,startLabel:d.events[key].label,source:d.source}))).sort((a,b)=>a.startsAt-b.startsAt);
    return {date,zone:place.timezone,placeId:place.id,source:results[1].value.source,windows,starts};
  }
  function current(schedule,ms) {
    if(!Number.isFinite(ms) || !schedule) return {active:null,next:null,source:'',date:''};
    const date=localDate(schedule.zone,ms);
    const active=schedule.windows.find(w=>w.startsAt<=ms && ms<w.endsAt) || null;
    const next=schedule.starts.find(w=>w.startsAt>ms) || null;
    return {active,next,source:active?.source || next?.source || schedule.source,date};
  }
  async function reminderTimes(place,now) {
    const today=localDate(place.timezone,now);
    const times=[];
    // Include yesterday's Isha when it falls after midnight in the selected city.
    for(let offset=-1;offset<12;offset++){
      const date=shift(today,offset);
      let day;
      try { day=await requestDay(place,date); }
      catch(error){
        if(offset<0)continue;
        if(!times.length)throw error;
        break;
      }
      for(const key of Object.keys(names)){
        const at=day.events[key].at;
        if(at>now)times.push({id:date+'.'+key,at});
      }
    }
    return times.sort((a,b)=>a.at-b.at).slice(0,60);
  }
  scope.MimiTime=Object.freeze({places,defaultPlace,search,findInternational,withTimezone,localDate,load,current,reminderTimes});
})(globalThis);
