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
    <span class="flight-audio-status" role="status"></span>`;
  const glyph = guide.querySelector('.flight-glyph');
  const label = guide.querySelector('small');
  const name = guide.querySelector('strong');
  const listen = guide.querySelector('button');
  const audioStatus = guide.querySelector('[role=status]');
  const audio = new Audio();
  let pendingLetters = new URLSearchParams(location.search).get('mode') === 'letters';
  let lastState = '', startCount = 0, lastCount = -1, letterIndex = 0, timer;
  let sharedChange = false;

  // Mimi Fly saves its next letter and completed alphabet rounds after each pickup.
  function readCount() {
    try {
      const saved = JSON.parse(localStorage.getItem('mimi-fly-alphabet') || '{}');
      const index = Number(saved?.index), rounds = Number(saved?.rounds);
      if (!Number.isInteger(index) || index < 0 || index >= letters.length) return 0;
      return (Number.isSafeInteger(rounds) && rounds > 0 ? rounds : 0) * letters.length + index;
    } catch { return 0; }
  }
  function render(count) {
    lastCount = count;
    const caught = Math.max(0, count - startCount);
    if (lastState === 'running') {
      guide.hidden = caught === 0;
      if (!caught) return;
      label.textContent = caught === 1 ? '1 lettre attrapée' : caught + ' lettres attrapées';
      const recent = [];
      for (let n = count - Math.min(caught, 5); n < count; n++) recent.push(letters[n % letters.length][0]);
      glyph.textContent = recent.join(' ');
      return;
    }
    const replay = lastState === 'over' && caught > 0;
    letterIndex = (replay ? count - 1 : count) % letters.length;
    const [arabic, nickname] = letters[letterIndex];
    glyph.textContent = arabic;
    name.textContent = nickname;
    label.textContent = replay ? 'Tu as attrapé' : 'Attrape la lettre';
    listen.setAttribute('aria-label', 'Écouter la lettre ' + nickname);
    guide.hidden = false;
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
    if (state === lastState) return;
    clearInterval(timer);
    audio.pause();
    audioStatus.textContent = '';
    const previousState = lastState;
    lastState = state;
    guide.dataset.phase = state;
    if (state === 'normal') { guide.hidden = true; return; }
    const count = readCount();
    if (state === 'ready' || (state === 'running' && previousState !== 'ready')) {
      startCount = count;
      sharedChange = false;
    }
    if (sharedChange) { guide.hidden = true; return; }
    render(count);
    if (state === 'running') {
      // Same-tab writes have no storage event. Sample only during a visible flight.
      timer = setInterval(() => {
        if (document.hidden) return;
        const current = readCount();
        if (!sharedChange && current !== lastCount) render(current);
      }, 350);
    }
  }
  // Space activates the focused mode button. Flight shortcuts belong to the game itself.
  column.addEventListener('keydown', event => {
    if (event.target.closest('.mode-picker button') && ['Space','ArrowUp','ArrowDown'].includes(event.code)) {
      event.stopPropagation();
    }
  });
  for (const type of ['pointerdown', 'pointerup', 'keydown']) {
    listen.addEventListener(type, event => event.stopPropagation());
  }
  listen.addEventListener('click', event => {
    event.stopPropagation();
    audioStatus.textContent = '';
    audio.src = '/brand/books/colorie-ecris-apprends/audio/letter-' + String(letterIndex + 1).padStart(2, '0') + '.mp3';
    audio.play().catch(error => {
      if (error.name !== 'AbortError') audioStatus.textContent = 'Son indisponible';
    });
  });
  new MutationObserver(sync).observe(column, {subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'width']});
  // A second tab can play the same legacy game. Its pickups do not belong to this flight.
  window.addEventListener('storage', event => {
    if ((event.key === null || event.key === 'mimi-fly-alphabet') && lastState !== 'normal') {
      sharedChange = true;
      if (lastState === 'running') guide.hidden = true;
    }
  });
  window.addEventListener('pagehide', () => audio.pause());
  window.addEventListener('pageshow', sync);
  sync();
})();
