/* Mimi keeps her nap when the child leaves her room. */
const MimiBedtime = (() => {
  const key = 'care.sleep.v1';
  let resting = read();
  function read() {
    try { return mimiStorage.getItem(key) === '1'; }
    catch { return false; }
  }
  function set(value) {
    if (mimiProfile && !mimiProfile.isCurrent()) return false;
    if (resting && !value) MimiCare.recordWake();
    resting = value;
    try { mimiStorage.setItem(key, value ? '1' : '0'); } catch {}
    return true;
  }
  function night() {
    const hour = new Date().getHours();
    return hour >= 19 || hour < 6;
  }
  function restingMessage() {
    return night() ? 'Zzz… Je dors bien derrière mon rideau.' : 'Zzz… Je suis bien au chaud sur mon coussin.';
  }
  function prepare() {
    if (resting) {
      phase = 'asleep';
      say(restingMessage(), 'sleepy', false);
    } else {
      say(night() ? 'Je bâille… Tu fermes mon rideau pour la nuit ?' : 'Mon coussin est tout doux. On fait une petite sieste ?', 'gentle', false);
    }
  }
  function birdName() {
    return typeof MimiNames !== 'undefined' ? MimiNames.bird() : 'Mimi';
  }
  function syncBird() {
    const wakeable = resting && (section === 'sleep' || section === 'home');
    get('bird').setAttribute('aria-label', (wakeable ? 'Réveiller doucement ' : 'Caresser ')+birdName());
  }
  function begin() {
    if (!set(true)) return;
    syncBird();
    step('asleep', night() ? 'Bonne nuit… À demain, incha Allah.' : 'Les rideaux sont tirés… À tout à l’heure !', 'sleepy', [523,392]);
    get('panel').querySelector('.choice')?.focus({preventScroll:true});
  }
  function beginAutoNap(readingLater = false) {
    if (resting || section !== 'home' || document.hidden ||
        MimiRoomPrayer.visible() || document.querySelector('.view.is-playing')) return false;
    const needs = MimiCare.peekState();
    const request = MimiCare.needRequest(readingLater ? {...needs, wantsQuran: false} : needs);
    if (request?.to !== 'sleep' || !set(true)) return false;
    syncBird();
    return true;
  }
  function wake() {
    if (!resting || !set(false)) return;
    const greeting = new Date().getHours() < 12 ? 'Salam ! Je m’étire… On commence la journée ensemble ?' : 'Salam ! Je m’étire doucement… On fait quoi ensemble ?';
    if (section === 'home') {
      openSection('home');
      chime([587,740]);
      get('bird').focus({preventScroll:true});
    } else {
      step('awake', greeting, 'happy', [587,740]);
      get('panel').querySelector('.choice')?.focus({preventScroll:true});
    }
    syncBird(); sparkle();
  }
  function select(destination) {
    if (resting && destination !== 'home' && destination !== 'sleep') set(false);
  }
  function wakeButton() {
    const button = choose('Réveiller doucement '+birdName(), wake, true);
    button.classList.add('mimi-wake');
    return button;
  }
  function sleepPanel(box) {
    if (phase === 'start') box.append(choose('Fermer le rideau', begin, true));
    else if (resting) box.append(wakeButton());
    else box.append(choose('Revenir dans sa chambre', () => openSection('home'), true));
  }
  // Another tab may have tucked Mimi in while this room was in the background.
  window.addEventListener('storage', event => {
    if (event.key !== null && mimiLogicalKey(event.key) !== key) return;
    const next = read();
    if (next === resting) return;
    resting = next;
    if (section === 'home' || section === 'sleep') openSection(section);
  });
  return {asleep: () => resting, restingMessage, begin, beginAutoNap, prepare, select, wake, wakeButton, sleepPanel, syncBird};
})();
