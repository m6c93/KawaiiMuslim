/* Only a native app able to deliver reminders exposes this bridge. */
const MimiPrayerReminders = (() => {
  const bridge=window.webkit?.messageHandlers?.kmMimiPrayer;
  let state=null, revision=0, busy=false, error='', row=null;
  const day=86400000;
  const cityKey=place=>place ? JSON.stringify([place.id,place.timezone,place.latitude,place.longitude]) : '';
  const send=(action,body={})=>bridge.postMessage({action,...body});

  function render(){
    if(!row?.isConnected)return;
    row.replaceChildren();
    if(!state && !error)return;
    const button=(label,fn,availableWhileBusy=false)=>{
      const b=choose(label,fn);
      b.disabled=busy && !availableWhileBusy;
      row.append(b);
    };
    if(state?.enabled){
      button('Désactiver les rappels de '+MimiNames.bird(),()=>refresh('disable'),true);
    } else if(state?.permission!=='denied' && meeting.place && state){
      button('Activer les rappels de '+MimiNames.bird(),()=>refresh('enable'));
    }
    if(state?.permission==='denied')button('Autoriser dans les réglages de l’app',()=>refresh('settings'));
    let line=error;
    if(!line && state?.enabled && state.permission==='allowed' && state.until>Date.now()){
      line='Rappels prévus jusqu’au '+new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',timeZone:meeting.place?.timezone}).format(state.until)+'.';
    }
    if(!line && busy && state?.enabled)line=MimiNames.bird()+' prépare tes rappels…';
    if(line)row.append(make('p',{class:'prayer-explain',role:'status'},line));
    if(error && !busy)button('Réessayer',()=>refresh());
  }

  async function refresh(action='status'){
    if(!bridge || document.hidden)return;
    const ticket=++revision, place=meeting.place, city=cityKey(place);
    const current=()=>ticket===revision && meeting.place===place && (!mimiProfile || mimiProfile.isCurrent());
    busy=true;error='';render();
    try{
      const answer=await send(action,{city});
      if(!current())return;
      state=answer;
      render();
      if(!place || !state.enabled || state.permission!=='allowed' || action==='settings')return;
      if(state.city!==city){
        const switched=await send('city',{city});
        if(!current())return;
        state=switched;
      }
      if(state.until>Date.now()+2*day && Date.now()-state.updated<day)return;
      const now=MimiClock.estimate() ?? await MimiClock.refresh();
      const slots=await MimiTime.reminderTimes(place,now);
      if(!current())return;
      if(!slots.length)throw Error('schedule unavailable');
      const saved=await send('schedule',{city,slots});
      if(current())state=saved;
    } catch {
      if(current())error='Les rappels n’ont pas pu être mis à jour.';
    } finally {
      if(current()){busy=false;render();}
    }
  }

  function start(){
    if(!bridge)return;
    refresh();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
    window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
    setInterval(()=>{if(!busy && !document.hidden && state?.enabled)refresh()},6*3600000);
  }
  function mount(panel){
    if(!bridge)return;
    row=make('div',{class:'choices'});panel.append(row);render();
  }
  return {start,mount,refresh};
})();

