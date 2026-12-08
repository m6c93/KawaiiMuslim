/* A prayer invitation belongs in the room only while Mimi and the child are there. */
const MimiRoomPrayer = (() => {
  const opening = 20 * 60 * 1000;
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

  function display(slot) {
    if (shown === slot.id) return;
    shown = slot.id;
    const mat=get('mimi-prayer-mat');
    mat.setAttribute('aria-label','Ouvrir la prière de '+slot.name+' sur le tapis');
    mat.hidden=false;
    get('mimi-prayer-later').hidden=false;
    MimiRoom.callToPrayer(slot.name);
  }

  function checkAtBoundary(now,active,next) {
    clearTimeout(boundaryTimer);
    const end=active ? Math.min(active.endsAt,active.startsAt+opening) : 0;
    const boundary=Math.min(end>now ? end : Infinity,next?.startsAt ?? Infinity);
    if(Number.isFinite(boundary) && boundary>now){
      boundaryTimer=setTimeout(check,Math.ceil(boundary-now));
    }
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
        if (slot && timestamp - slot.startsAt < opening && !mimiProgress.has(slot) && slot.id !== dismissed) {
          meeting.schedule=schedule;
          display(slot);
        } else clear();
        checkAtBoundary(timestamp,slot,upcoming);
      } catch { if(meeting.place===place)clear(); }
    })();
    try { await flight; } finally {
      flight = null;
      if(meeting.place!==place && eligible())check();
    }
  }

  function bind() {
    get('mimi-prayer-mat').onclick=()=>openSection('pray');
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
