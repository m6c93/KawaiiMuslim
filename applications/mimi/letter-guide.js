(() => {
  'use strict';
  const letters = window.ReadArabic?.letters;
  const column = document.querySelector('.game-column');
  if (!letters?.length || !column) return;

  const guide = document.createElement('aside');
  guide.className = 'flight-letter-guide';
  guide.hidden = true;
  guide.innerHTML = `<span class="flight-glyph" lang="ar" dir="rtl"></span>
    <span class="flight-copy"><small></small><strong></strong></span>
    <button type="button" class="flight-listen">Écouter</button>
    <span class="flight-replay" hidden></span>
    <button type="button" class="flight-practice" aria-label="Défis de lettres">Défis</button>
    <span class="flight-audio-status" role="status"></span>`;
  const glyph = guide.querySelector('.flight-glyph');
  const label = guide.querySelector('small');
  const name = guide.querySelector('strong');
  const listen = guide.querySelector('button');
  const practice = guide.querySelector('.flight-practice');
  const audioStatus = guide.querySelector('[role=status]');
  const replay = guide.querySelector('.flight-replay');
  const audio = new Audio();
  let sounding;
  function stopSound() {
    audio.pause();
    sounding?.removeAttribute('data-playing');
    sounding = null;
    audioStatus.textContent = '';
  }
  audio.addEventListener('ended', stopSound);
  function hear(index, control) {
    stopSound();
    sounding = control;
    control.dataset.playing = 'true';
    audio.src = '/brand/books/colorie-ecris-apprends/audio/letter-' + String(index + 1).padStart(2, '0') + '.mp3';
    audio.play().catch(error => {
      if (error.name === 'AbortError' || sounding !== control) return;
      stopSound();
      audioStatus.textContent = 'Son indisponible';
    });
  }
  const requested = new URLSearchParams(location.search).get('mode') === 'letters';
  let pendingLetters = requested;
  const standalone = () => document.documentElement.classList.contains('km-mimi-layout');
  function adaptReturn() {
    const back = document.getElementById('kmGameExit');
    if (!requested || !back) return;
    const url = new URL(back.href);
    if (url.pathname !== '/Applications.dc.html') return;
    url.hash = 'mon-coin-arabe';
    back.href = url.href;
    back.setAttribute('aria-label','Revenir à mon coin d’arabe');
  }
  document.addEventListener('DOMContentLoaded',adaptReturn,{once:true});
  let lastState = '', letterIndex = 0, caught = 0;
  const recent = [];

  // Use only this game's pickups. Reading storage on a timer also counted other tabs.
  window.addEventListener('mimi-fly-caught', event => {
    if (lastState !== 'running') return;
    const index = event.detail;
    if (!Number.isInteger(index) || !letters[index]) return;
    caught++;
    recent.push(index);
    if (recent.length > 5) recent.shift();
    label.textContent = caught === 1 ? '1 lettre' : caught + ' lettres';
    glyph.textContent = recent.map(i => letters[i][0]).join(' ');
    guide.hidden = false;
  });
  function nextLetter() {
    try {
      const index = Number(JSON.parse(localStorage.getItem('mimi-fly-alphabet'))?.index);
      return Number.isInteger(index) && letters[index] ? index : 0;
    } catch { return 0; }
  }
  function render() {
    const review = lastState === 'over' && recent.length > 0;
    letterIndex = review ? recent.at(-1) : nextLetter();
    guide.hidden = false;
    replay.replaceChildren();
    replay.hidden = !review || recent.length < 2;
    guide.classList.toggle('has-replay', !replay.hidden);
    if (!replay.hidden) {
      for (const index of recent) {
        const button = document.createElement('button');
        button.type = 'button';
        button.lang = 'ar';
        button.dir = 'rtl';
        button.textContent = letters[index][0];
        button.setAttribute('aria-label', 'Écouter la lettre ' + letters[index][1]);
        button.onclick = () => {
          letterIndex = index;
          hear(index, button);
        };
        replay.append(button);
      }
    }
    const [arabic, nickname] = letters[letterIndex];
    glyph.textContent = arabic;
    name.textContent = nickname;
    label.textContent = review ? 'Tu as attrapé' : 'Attrape la lettre';
    listen.setAttribute('aria-label', 'Écouter la lettre ' + nickname);
  }
  function sync() {
    const frame = column.querySelector('.game-frame');
    const mode = column.querySelector('.mode-picker .letters');
    // The exported game sets the canvas width in its mounting effect, after binding the mode controls.
    // Leave the server-rendered React tree intact until hydration completes.
    if (!frame?.querySelector('canvas[width]') || !mode) return;
    if (pendingLetters) {
      pendingLetters = false;
      if (frame.classList.contains('status-ready') && !mode.classList.contains('active')) { mode.click(); return; }
    }
    for (const button of column.querySelectorAll('.mode-picker button')) {
      button.setAttribute('aria-pressed',String(button.classList.contains('active')));
    }
    if (guide.parentNode !== frame) frame.append(guide);
    let state = 'normal';
    if (mode.classList.contains('active')) {
      state = frame.classList.contains('status-running') ? 'running' : frame.classList.contains('status-over') ? 'over' : 'ready';
    }
    // Both entry points start on the arcade. Lessons are strictly opt-in.
    practice.hidden = !standalone() || !window.MimiLetterSchool;
    if (state === lastState) return;
    stopSound();
    lastState = state;
    guide.dataset.phase = state;
    if (state !== 'over') {
      caught = 0;
      recent.length = 0;
      replay.hidden = true;
      replay.replaceChildren();
      guide.classList.remove('has-replay');
    }
    guide.hidden = state === 'normal' || state === 'running';
    if (!guide.hidden) render();
  }
  // Space activates the focused mode button. Flight shortcuts belong to the game itself.
  column.addEventListener('keydown', event => {
    if (event.target.closest('.mode-picker button') && ['Space','ArrowUp','ArrowDown'].includes(event.code)) {
      event.stopPropagation();
    }
  });
  for (const type of ['pointerdown', 'pointerup', 'keydown']) {
    guide.addEventListener(type, event => event.stopPropagation());
  }
  practice.addEventListener('click', () => {
    stopSound();
    window.MimiLetterSchool?.open(practice, recent.length ? letters[letterIndex][0] : null);
  });
  listen.addEventListener('click', () => hear(letterIndex, listen));
  new MutationObserver(sync).observe(column, {subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'width']});
  window.addEventListener('pagehide', stopSound);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSound(); });
  document.addEventListener('DOMContentLoaded',sync,{once:true});
  window.addEventListener('pageshow', sync);
  sync();
})();
