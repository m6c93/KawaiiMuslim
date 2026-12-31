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
  choosing: false, settingsOpen: false, pending: false, error: false, viewId: '', message: '',
  fromMat: false, startTimer: null, reminder: null, reminderSlot: ''
};
function resetPrayerView() {
  clearTimeout(meeting.startTimer);
  meeting.visit++;
  meeting.choosing = !meeting.place;
  meeting.settingsOpen = false;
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
  const field = make('label',{class:'mimi-field'},'Ville ou code postal');
  const input = make('input',{type:'search',placeholder:'Ex. Saint-Denis, Lyon, Rabat',autocomplete:'off',maxlength:100});
  field.append(input);
  const results = make('div',{class:'place-results','aria-live':'polite'});
  const more = make('details',{class:'city-more'});
  more.append(make('summary',{},'Préciser le pays'));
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
  panel.append(field,results,more);
  if (meeting.place) {
    const cancel=choose('Garder ma ville',()=>openSection('pray',meeting.fromMat));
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
  const button=choose('Oui, j’ai fait '+expected.name, async()=>{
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
      meeting.message=labels.length ? 'Nouveau dans ton dressing · '+labels.join(', ')+' !' : '';
      step('done','Qu’Allah accepte ta prière !','happy',[659,831,988]);sparkle();
    } else if(result.status==='already') {
      meeting.message='';phase='done';drawPanel();
    } else if(result.status==='expired') {
      meeting.message='L’heure a changé. Regarde la prière en cours.';phase='start';
      await refreshPrayerTimetable(true);
    } else {
      meeting.message='Je n’ai pas pu enregistrer ta prière. Demande à un grand de vérifier la connexion et la sauvegarde.';
      phase='start';drawPanel();
    }
  },true);
  button.classList.add('prayer-yes');
  button.prepend(make('span',{'aria-hidden':'true',class:'prayer-check'}));
  return button;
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
  step('waiting','Garde mon écran ouvert. Je te rappelle dans une minute.','gentle');
}
function prayerSettings(box,source){
  const settings=make('details',{class:'prayer-city'});
  const summary=make('summary');
  summary.append(make('b',{},meeting.place.label),make('span',{},'Réglages'));
  settings.open=meeting.settingsOpen;
  settings.ontoggle=()=>{
    if(settings.isConnected)meeting.settingsOpen=settings.open;
  };
  settings.append(summary,choose('Changer de ville',()=>{
    meeting.visit++;
    meeting.choosing=true;
    if(phase==='saving')phase='start';
    say('Choisis ta ville avec un grand.','welcome',false);
    drawPanel();
    get('panel').querySelector('.mimi-field input').focus();
  }));
  box.append(settings);
  MimiPrayerReminders.mount(settings);
  if(source)settings.append(make('small',{class:'prayer-source'},source));
}
function prayerWindow(slot,label,upcoming=false){
  const card=make('div',{class:'prayer-window'});
  const name=make('div');
  name.append(make('span',{},label),make('strong',{},slot.name));
  const time=upcoming?'À '+slot.startLabel:slot.startLabel+' – '+slot.endLabel;
  const night=['Fajr','Isha','Maghrib'].includes(slot.key);
  const sky=night?icon('sleep'):make('canvas',{class:'pixel',width:16,height:16,'aria-hidden':'true'});
  if(night)card.classList.add('prayer-night');
  else {
    const sun=[
      '.......oo.......','..oo...yy...oo..','..oy........yo..','...y..oooo..y...',
      '....ooyyyyoo....','....oywwyyyo....','...oywyyyyyyo...','oy.oyyyyyyyyo.yo',
      'oy.oyyyyyyyyo.yo','...oyyyyyyyyo...','....oyyyyyyo....','....ooyyyyoo....',
      '...y..oooo..y...','..oy........yo..','..oo...yy...oo..','.......oo.......'
    ];
    drawStylePixels(sky.getContext('2d'),[sun,{o:'#875136',y:'#ffcb54',w:'#fff4cf'}],0,0,1);
  }
  card.append(sky,name,make('span',{class:'prayer-time'},time));
  return card;
}
function prayerPanel(panel,box) {
  if (!meeting.place || meeting.choosing) {
    pickPrayerCity(panel);
    if(!meeting.place)MimiPrayerReminders.mount(panel);
    return;
  }
  box.classList.add('prayer-actions');
  if(meeting.error) {
    if(meeting.viewId!=='error'){
      meeting.viewId='error';
      say('On réessaie ensemble ?','gentle',false);
    }
    box.append(make('p',{class:'prayer-explain',role:'status'},'Je n’arrive pas à vérifier l’heure de la prière.'));
    box.append(choose('Réessayer',()=>refreshPrayerTimetable(true),true));
    prayerSettings(box);
    return;
  }
  const state=actualPrayerNow();
  if(!state) {
    box.append(make('p',{class:'prayer-explain',role:'status'},meeting.pending?'Je regarde les horaires de ta ville…':'Les horaires se mettent à jour…'));
    if(!meeting.pending) box.append(choose('Actualiser',()=>refreshPrayerTimetable(true)));
    prayerSettings(box);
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
    box.append(prayerWindow(next,'Bientôt',true));
    if(state.active)box.append(choose('Voir la prière en cours · '+state.active.name,()=>openSection('pray')));
    prayerSettings(box,next.source || state.source);
    clearTimeout(meeting.startTimer);
    meeting.startTimer=setTimeout(updateMimiPrayerUI,Math.ceil(next.startsAt-now));
    return;
  }
  const slot=state.active, done=slot && mimiProgress.has(slot);
  const viewId=slot?.id||'gap';
  if(meeting.viewId!==viewId) {
    if(meeting.viewId) {phase='start';meeting.message='';}
    meeting.viewId=viewId;
    if(done)say('Tu as déjà fait '+slot.name+'. Qu’Allah accepte ta prière !','happy',false);
    else if(slot)say(cue && cue.phase==='now' ? cue.line : 'Tu as fait '+slot.name+' ?','prayer',false);
    else say('On se retrouve à la prochaine prière.','welcome',false);
  }
  if(!slot) {
    const next=state.next;
    box.append(next?prayerWindow(next,'Prochaine prière',true):make('p',{class:'prayer-explain'},'Les prochains horaires ne sont pas encore disponibles.'));
  } else {
    box.append(prayerWindow(slot,done?'Prière faite ✓':'Maintenant'));
    if(meeting.message)box.append(make('p',{class:'prayer-message',role:'status'},meeting.message));
    if(phase==='saving') box.append(make('p',{class:'prayer-explain',role:'status'},'Je vérifie l’heure…'));
    else if(done) {
      const dressing=choose('Ouvrir mon dressing',()=>MimiDressing.open('mimi'),true);
      dressing.prepend(icon('dress'));
      box.append(dressing);
    } else if(phase==='later') {
      const remind=choose('Rappelle-moi dans 1 minute',()=>setGentleReminder(slot),true);
      remind.prepend(make('span',{'aria-hidden':'true',class:'prayer-clock'}));
      box.append(remind,choose('Revenir à la prière',()=>{
        phase='start';meeting.viewId='';drawPanel();
      }));
    } else {
      box.append(creditButton(slot));
      if(phase!=='waiting') {
        const later=choose('Pas encore',()=>step('later','D’accord. Tu veux un rappel ?','gentle'));
        later.prepend(make('span',{'aria-hidden':'true',class:'prayer-clock'}));
        box.append(later);
      }
    }
  }
  prayerSettings(box,state.source);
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
