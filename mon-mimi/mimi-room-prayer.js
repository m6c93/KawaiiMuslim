/* A prayer invitation belongs in the room only while Mimi and the child are there. */
const MimiRoomPrayer = (() => {
  const dismissedKey = 'room.prayer.dismissed.v1';
  let lastDismissed = '';
  let schedule = null;
  let flight = null;
  let shown = '';
  let boundaryTimer;

  function dismiss(id) {
    lastDismissed = id;
    try { mimiStorage.setItem(dismissedKey, id); } catch {}
    clear();
    get('bird').focus({preventScroll:true});
    check();
  }

  function clear() {
    clearTimeout(boundaryTimer);
    const restoreSpeech = Boolean(shown) && section === 'home' && !document.querySelector('.view.is-playing') && !MimiBedtime.asleep();
    shown = '';
    get('mimi-prayer-mat').hidden=true;
    get('mimi-prayer-later').hidden=true;
    if (restoreSpeech) MimiRoom.enter();
  }

  function eligible() {
    return section === 'home' && !document.hidden && !MimiBedtime.asleep() && !document.querySelector('.view.is-playing');
  }

  function display(cue, id) {
    if (shown === id) return;
    shown = id;
    const mat=get('mimi-prayer-mat');
    mat.setAttribute('aria-label','Ouvrir le tapis de prière · '+cue.slot.name);
    mat.hidden=false;
    get('mimi-prayer-later').hidden=false;
    MimiRoom.callToPrayer(cue);
  }

  async function check(refreshClock=false) {
    const place = meeting.place;
    if (!place || !eligible()) { clear(); return; }
    if (flight) return flight;
    flight = (async () => {
      try {
        const now = refreshClock ? await MimiClock.refresh() : MimiClock.estimate() ?? await MimiClock.refresh();
        const date = MimiTime.localDate(place.timezone, now);
        const cached = [meeting.schedule, schedule].find(s => s?.date === date && s.placeId === place.id);
        const next = cached || await MimiTime.load(place, now);
        if (!eligible() || meeting.place !== place) return;
        schedule = next;
        const timestamp = MimiClock.estimate();
        const {active:slot,next:upcoming}=MimiTime.current(schedule, timestamp);
        let dismissed = lastDismissed;
        try { dismissed = mimiStorage.getItem(dismissedKey) || lastDismissed; } catch {}
        const cue=MimiPrayerCue.at(timestamp,slot && !mimiProgress.has(slot) ? slot : null,upcoming);
        // Dismissing an advance reminder still leaves the at-time reminder available.
        const id=cue && (cue.slot.date+':'+cue.slot.key+(cue.phase==='soon'?':soon':''));
        if (cue && id!==dismissed) {
          meeting.schedule=schedule;
          display(cue,id);
        } else clear();
        clearTimeout(boundaryTimer);
        const boundary=MimiPrayerCue.boundary(timestamp,slot,upcoming);
        if(Number.isFinite(timestamp) && Number.isFinite(boundary)) {
          boundaryTimer=setTimeout(check,Math.ceil(boundary-timestamp));
        }
      } catch { if(meeting.place===place)clear(); }
    })();
    try { await flight; } finally {
      flight = null;
      if(meeting.place!==place && eligible())check();
    }
  }

  function bind() {
    get('mimi-prayer-mat').onclick=openPrayerMat;
    get('mimi-prayer-later').onclick=()=>{if(shown)dismiss(shown)};
    window.addEventListener('pageshow', e=>check(e.persisted));
    document.addEventListener('visibilitychange', ()=>check(!document.hidden));
    window.addEventListener('storage', e => {
      const key = mimiLogicalKey(e.key);
      if (e.key === null || key === dismissedKey || (key && mimiProgress.isProgressKey(key))) check();
    });
    setInterval(() => { if (!document.hidden && section === 'home') check(); }, 60000);
  }
  return {bind, check, clear, visible: () => Boolean(shown)};
})();
