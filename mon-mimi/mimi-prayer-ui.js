const prayerPlaceKey = 'kmw.monmimi.place.v2';
function previousMimiPlace() {
  try {
    const city = JSON.parse(mimiStorage.getItem(prayerPlaceKey));
    if (city && typeof city.id === 'string' && typeof city.label === 'string' && typeof city.timezone === 'string') return city;
  } catch {}
  return null;
}
const meeting = {
  place: previousMimiPlace() || MimiTime.defaultPlace(), schedule: null, request: 0, visit: 0,
  choosing: false, pending: false, error: false, viewId: '', message: '',
  fromMat: false, startTimer: null, reminder: null, reminderSlot: ''
};
function resetPrayerView() {
  clearTimeout(meeting.startTimer);
  meeting.visit++;
  meeting.choosing = !meeting.place;
  meeting.message = '';
  meeting.pending = false;
  meeting.viewId = '';
}
function setPrayerPlace(place) {
  if (!place) return;
  meeting.request++;
  meeting.place = place;
  meeting.schedule = null;
  meeting.pending = false;
  meeting.error = false;
  meeting.choosing = false;
  try { mimiStorage.setItem(prayerPlaceKey, JSON.stringify(place)); } catch {}
  clearTimeout(meeting.reminder);
  meeting.reminderSlot = '';
  MimiPrayerReminders.refresh();
  openSection('pray');
}
function pickPrayerCity(panel) {
  const hint = make('p',{class:'prayer-explain'},'Choisis ta ville pour retrouver le créneau de chaque prière.');
  const field = make('label',{class:'mimi-field'},'Ta ville ou ton code postal');
  const input = make('input',{type:'search',placeholder:'Ex. Saint-Denis, Lyon, Rabat',autocomplete:'off',maxlength:100});
  field.append(input);
  const results = make('div',{class:'place-results','aria-live':'polite'});
  const more = make('details',{class:'city-more'});
  more.append(make('summary',{},'Chercher une autre ville dans le monde'));
  const country = make('input',{type:'text','aria-label':'Pays',placeholder:'Pays (ex. Sénégal)',maxlength:80});
  const lookup = choose('Chercher avec le pays',async () => {
    const query=input.value.trim(), nation=country.value.trim();
    if (!query || !nation) { results.textContent='Écris le nom de la ville et du pays.'; return; }
    const token=++searchId;
    results.textContent='Recherche en cours…';
    try {
      const now = MimiClock.estimate() ?? await MimiClock.refresh();
      const places = await MimiTime.findInternational(query,nation,now);
      if (token!==searchId || !results.isConnected) return;
      showPlaces(places);
    } catch { if(token===searchId) results.textContent='Ville indisponible. Vérifie le nom ou réessaie.'; }
  });
  more.append(country,lookup);
  panel.append(hint,field,results,more);
  if (meeting.place) {
    const cancel=choose('Garder ma ville',()=>{meeting.choosing=false;drawPanel()});
    panel.append(cancel);
  }
  let searchId=0;
  function showPlaces(list) {
    results.replaceChildren();
    if (!list.length) { results.textContent='Aucun résultat ici. Essaie le code postal ou la recherche avec le pays.'; return; }
    list.slice(0,8).forEach(city=>results.append(choose(city.label,async()=>{
      if(city.timezone) {setPrayerPlace(city);return;}
      const token=++searchId;
      results.textContent='Je retrouve le fuseau horaire de ta ville…';
      try {
        const now=MimiClock.estimate()??await MimiClock.refresh();
        const place=await MimiTime.withTimezone(city,now);
        if(token===searchId && results.isConnected)setPrayerPlace(place);
      } catch {
        if(token===searchId) results.textContent='Horaires indisponibles. Essaie une autre recherche.';
      }
    })));
  }
  const offered = meeting.place || MimiTime.defaultPlace() || MimiTime.places[0];
  showPlaces(offered ? [offered] : []);
  input.addEventListener('input',async()=>{
    const query=input.value.trim(), token=++searchId;
    if (!query) { showPlaces(offered ? [offered] : []); return; }
    if(query.length<2){results.textContent='Écris au moins deux lettres.';return;}
    results.textContent='Recherche…';
    try {
      const hits=await MimiTime.search(query);
      if (token===searchId && results.isConnected) showPlaces(hits);
    } catch { if(token===searchId) results.textContent='La liste des villes est indisponible.'; }
  });
}
async function refreshPrayerTimetable(forceClock = false) {
  if (!meeting.place || meeting.choosing || section !== 'pray') return;
  const place=meeting.place, token=++meeting.request;
  if (!meeting.schedule && !meeting.error) {
    meeting.pending=true; drawPanel();
  }
  try {
    const now = forceClock ? await MimiClock.refresh() : MimiClock.estimate() ?? await MimiClock.refresh();
    const day = MimiTime.localDate(place.timezone,now);
    const schedule = meeting.schedule && meeting.schedule.date===day ? meeting.schedule : await MimiTime.load(place,now);
    if(token!==meeting.request || meeting.place!==place) return;
    if (!schedule) throw Error('Horaires indisponibles');
    meeting.schedule=schedule; meeting.error=false;
  } catch {
    if(token!==meeting.request || meeting.place!==place) return;
    meeting.error=true;
  }
  if(token!==meeting.request) return;
  meeting.pending=false;
  if(section==='pray' && !meeting.choosing && phase!=='saving') drawPanel();
}
function actualPrayerNow() {
  const now=MimiClock.estimate();
  if (!Number.isFinite(now) || !meeting.schedule || meeting.error) return null;
  return MimiTime.current(meeting.schedule,now);
}
function creditButton(expected) {
  return choose('Oui, j’ai fait '+expected.name, async()=>{
    const visit=meeting.visit, place=meeting.place;
    const validView=()=>section==='pray' && meeting.visit===visit && meeting.place===place && !meeting.choosing && phase==='saving';
    phase='saving'; drawPanel();
    const result=await mimiProgress.credit({
      expected, getNow:MimiClock.refresh,
      resolveActive:time=>MimiTime.current(meeting.schedule,time).active,
      isCurrent:validView
    });
    if(!validView()) return;
    if(result.status==='earned') {
      mirrorMimiPrayer(expected);
      clearTimeout(meeting.reminder); meeting.reminderSlot='';
      const labels=newlyUnlockedAt(result.count);
      meeting.message=labels.length ? 'Nouveau dans ton dressing · '+labels.join(', ')+' !' : 'Ta prière est enregistrée.';
      step('done','Qu’Allah accepte ta prière !','happy',[659,831,988]);sparkle();
    } else if(result.status==='already') {
      meeting.message='Tu as déjà validé cette prière.';phase='done';drawPanel();
    } else if(result.status==='expired') {
      meeting.message='Le créneau a changé. Regarde les horaires du moment.';phase='start';
      await refreshPrayerTimetable(true);
    } else {
      meeting.message='La validation n’a pas pu être enregistrée. Vérifie la connexion et autorise la sauvegarde dans ce navigateur.';
      phase='start';drawPanel();
    }
  },true);
}
function setGentleReminder(slot) {
  clearTimeout(meeting.reminder);
  meeting.reminderSlot=slot.id;
  meeting.reminder=setTimeout(async()=>{
    const place=meeting.place;
    try {
      const time=await MimiClock.refresh();
      if(place!==meeting.place || !meeting.schedule || document.hidden) return;
      const active=MimiTime.current(meeting.schedule,time).active;
      if(active?.id!==slot.id || mimiProgress.has(active)) return;
      openSection('pray');
      say('Petit rappel pour '+slot.name+'. Tu as pu faire ta prière ?','gentle');
    } catch {} finally { meeting.reminderSlot=''; }
  },60000);
  step('waiting','Je te fais signe dans une minute si ma chambre reste ouverte.','gentle');
}
function prayerPanel(panel,box) {
  if (!meeting.place || meeting.choosing) {
    pickPrayerCity(panel);
    if(!meeting.place)MimiPrayerReminders.mount(panel);
    return;
  }
  const city=make('div',{class:'prayer-city'});
  city.append(make('b',{},meeting.place.label),choose('Changer de ville',()=>{
    meeting.visit++; meeting.choosing=true; drawPanel();
  }));
  panel.append(city);
  MimiPrayerReminders.mount(panel);
  if(meeting.error) {
    box.append(make('p',{class:'prayer-explain'},MimiNames.bird()+' attend des horaires et une heure vérifiés pour valider ta prière.'));
    box.append(choose('Réessayer',()=>refreshPrayerTimetable(true),true)); return;
  }
  const state=actualPrayerNow();
  if(!state) {
    box.append(make('p',{class:'prayer-explain',role:'status'},meeting.pending?'Je regarde les horaires de ta ville…':'Les horaires se mettent à jour…'));
    if(!meeting.pending) box.append(choose('Actualiser',()=>refreshPrayerTimetable(true)));
    return;
  }
  const now=MimiClock.estimate();
  const cue=meeting.fromMat && MimiPrayerCue.at(now,state.active,state.next);
  if(cue && cue.phase==='soon' && phase==='start'){
    const next=cue.slot, id='soon:'+next.date+':'+next.key;
    if(meeting.viewId!==id){
      meeting.viewId=id;
      say(cue.line,'prayer',false);
    }
    box.append(make('p',{class:'prayer-explain'},next.name+' à '+next.startLabel+' · On prépare le tapis ensemble ?'));
    if(state.active) box.append(choose('Voir le créneau de '+state.active.name,()=>openSection('pray')));
    clearTimeout(meeting.startTimer);
    meeting.startTimer=setTimeout(updateMimiPrayerUI,Math.ceil(next.startsAt-now));
    return;
  }
  const slot=state.active, viewId=slot?.id||'gap';
  if(meeting.viewId!==viewId) {
    if(meeting.viewId) {phase='start';meeting.message='';}
    meeting.viewId=viewId;
    if(slot && !mimiProgress.has(slot)) say(cue && cue.phase==='now' ? cue.line : 'Ton tapis est prêt pour '+slot.name+'. Tu as pu faire ta prière ?','prayer',false);
    else if(!slot) say('On se retrouve à la prochaine prière.','welcome',false);
  }
  if(meeting.message) box.append(make('p',{class:'prayer-message',role:'status'},meeting.message));
  if(!slot) {
    const next=state.next;
    box.append(make('p',{class:'prayer-explain'},next?'Prochaine prière · '+next.name+' à '+next.startLabel:'Aucun créneau disponible pour le moment.'));
  } else {
    const head=make('div',{class:'prayer-window'});
    head.append(make('strong',{},slot.name),make('span',{},slot.startLabel+' – '+slot.endLabel));
    box.append(head);
    if(phase==='saving') box.append(make('p',{class:'prayer-explain',role:'status'},'Je vérifie le créneau…'));
    else if(mimiProgress.has(slot)) {
      box.append(make('p',{class:'prayer-explain'},'✓ Prière validée pour ce créneau.'),choose('Ouvrir mon dressing',()=>openSection('dress'),true));
    } else if(phase==='later') {
      box.append(choose('Rappelle-moi dans une minute',()=>setGentleReminder(slot),true),choose('Revenir à la prière',()=>{phase='start';drawPanel()}));
    } else {
      box.append(creditButton(slot));
      if(phase!=='waiting') box.append(choose('Pas encore',()=>step('later','D’accord. Tu veux un rappel ?','gentle')));
    }
  }
  if(state.source) box.append(make('small',{class:'prayer-source'},'Horaires · '+state.source));
}
function updateMimiPrayerUI() {
  if (!document.hidden && section==='pray' && !meeting.choosing && phase!=='saving') refreshPrayerTimetable(true);
}
document.addEventListener('visibilitychange',updateMimiPrayerUI);
setInterval(updateMimiPrayerUI,60000);
window.addEventListener('storage',e=>{
  if(e.key!==null && !mimiProgress.isProgressKey(mimiLogicalKey(e.key)||''))return;
  if(section==='dress')MimiDressing.sync();
  if(section==='pray' && !meeting.choosing && phase!=='saving')drawPanel();
});
