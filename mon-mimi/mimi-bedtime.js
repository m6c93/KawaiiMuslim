/* Mimi keeps her nap when the child leaves her room. */
const MimiBedtime = (() => {
  const key = 'care.sleep.v1';
  let resting = read();
  let curtain;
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
    return night() ? 'Zzz… Bonne nuit !' : 'Zzz… Je suis bien sur mon coussin.';
  }
  function prepare() {
    if (resting) {
      phase = 'asleep';
      say(restingMessage(), 'sleepy', false);
    } else {
      say('J’ai sommeil… Touche la lune pour fermer le rideau.', 'gentle', false);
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
    if (section!=='sleep' || resting || !set(true)) return;
    syncBird();
    step('asleep', night() ? 'Bonne nuit… À demain, incha Allah.' : 'Zzz… À tout à l’heure !', 'sleepy', [523,392]);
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
    const greeting = 'Salam ! J’ai bien dormi. On joue ?';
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
    curtain?.remove();
    if (resting && destination !== 'home' && destination !== 'sleep') set(false);
  }
  function wakeButton() {
    const button = choose('Réveiller doucement '+birdName(), wake, true);
    button.classList.add('mimi-wake');
    button.prepend(icon('heart'));
    return button;
  }
  function sleepPanel(box) {
    box.classList.add('mimi-bedtime');
    curtain?.remove();
    if (phase === 'start') {
      curtain=make('button',{type:'button',class:'mimi-curtain-target','aria-label':'Fermer le rideau de la fenêtre'});
      curtain.append(icon('sleep'));
      curtain.onclick=begin;
      get('bird').closest('.view').append(curtain);
      paintIcons(curtain);
      const close=choose('Fermer le rideau',begin,true);
      close.prepend(icon('sleep'));
      box.append(close);
    } else if (resting) {
      box.append(wakeButton());
    } else {
      const back=choose('Retour à la chambre',()=>openSection('home'),true);
      back.prepend(icon('home'));
      box.append(back);
    }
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
