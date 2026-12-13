(function () {
  "use strict";

  // The shared picture reader owns its complete pointer sequence.
  if (document.documentElement.hasAttribute("data-picture-reader")) return;
  var multiTouchGesture = false;

  document.addEventListener("touchstart", function (event) {
    if (event.touches.length > 1) multiTouchGesture = true;
  }, { capture: true, passive: true });

  document.addEventListener("touchmove", function (event) {
    if (event.touches.length > 1) multiTouchGesture = true;
  }, { capture: true, passive: true });

  document.addEventListener("touchend", function (event) {
    if (!multiTouchGesture) return;
    event.stopImmediatePropagation();
    if (event.touches.length === 0) {
      window.setTimeout(function () { multiTouchGesture = false; }, 0);
    }
  }, { capture: true, passive: true });

  document.addEventListener("touchcancel", function () {
    multiTouchGesture = false;
  }, { capture: true, passive: true });
})();

(function () {
  "use strict";

  if (window.KMReadingProgress || document.querySelector('script[src*="km-reading-progress.js"]')) return;
  var script = document.createElement("script");
  script.src = "/km-reading-progress.js?v=leaf-1";
  script.defer = true;
  document.head.appendChild(script);
})();

/* Shared controls for the library, its book frames and the PDF reader. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (!root.hasAttribute('data-picture-reader')) return;
  let libraryFrame = false, presentationFrame = false;
  try {
    libraryFrame = window.frameElement?.id === 'bookFrame';
    presentationFrame = Boolean(window.frameElement?.classList.contains('sample-real-reader'));
  } catch {}
  if (window.KM_BOOK_EMBED && !libraryFrame && !presentationFrame) return;

  const styles = document.createElement('link');
  styles.rel = 'stylesheet';
  styles.href = '/books/reader-controls.css?v=iphone-dock-1';
  // AppPresentation checks this ID at document end. This reader already supplies
  // its settings and pagination, so the iOS app can skip its old Options toolbar.
  if (window.webkit?.messageHandlers?.kmShell || window.KMApple) styles.id = 'km-iphone-presentation';
  document.head.append(styles);

  function createLandscapeControls({book, dock, home, pages, mode, settings, offer, guardTaps}) {
    const viewport = document.createElement('km-book-viewport');
    const cover = book.querySelector('#coverStage');
    const open = cover.querySelector('#openBtn');
    viewport.classList.toggle('native-exit', home.hidden);
    const shadow = viewport.attachShadow({mode:'open'});
    shadow.innerHTML = `
      <style>
        :host {
          position:absolute!important; inset:0 auto auto 0!important; display:block!important;
          width:var(--km-reader-width)!important; height:var(--km-reader-height)!important;
          margin:0!important; padding:0!important; border:0!important; z-index:15;
          background:#b8cec5; color:#25483d; font:700 12px/1.15 system-ui,sans-serif;
        }
        .layout {
          box-sizing:border-box; width:100%; height:100%; overflow:hidden;
          --rail:68px;
          display:grid; grid-template-columns:var(--rail) minmax(0,1fr) var(--rail);
          grid-template-rows:minmax(0,1fr) 52px; gap:8px 7px;
          padding:calc(var(--safe-top) + 7px) calc(var(--safe-right) + 7px)
            calc(var(--safe-bottom) + 7px) calc(var(--safe-left) + 7px);
        }
        .art { position:relative; grid-area:1/2; min-width:0; min-height:0; display:grid; place-items:center;
          overflow:hidden; overflow:clip; isolation:isolate; }
        .rail { position:relative; grid-area:1/1; min-width:0; min-height:0; overflow:auto;
          display:flex; flex-direction:column; align-items:stretch; overscroll-behavior:contain; }
        .tools { margin-block:auto; display:grid; align-items:start; gap:4px; }
        /* Both states use the same fixed row. The book never jumps during a turn. */
        .bottom {grid-area:2/1/3/-1; display:grid; place-items:center; min-width:0;
          padding-inline:calc(var(--rail) + 7px); grid-template-columns:minmax(0,1fr)}
        .bottom slot {display:contents}
        :host(.settings-open) .layout {grid-template-columns:min(162px,32%) minmax(0,1fr) 0}
        @media (orientation:landscape) {
          :host(.native-exit) .rail {margin-top:52px}
        }
        ::slotted([slot=open]) {
          display:flex!important; position:static!important; justify-content:center!important; align-items:center!important;
          transform:none!important; opacity:1!important; width:auto!important; height:44px!important;
          border-radius:22px!important; padding:0 20px!important; gap:9px!important; margin:0!important;
          color:white!important; background:#923a62!important; box-shadow:0 2px 0 #71284a!important;
          font:850 15px/1.1 Nunito,system-ui,sans-serif!important; touch-action:manipulation;
        }
        ::slotted([slot=art]) {
          box-sizing:border-box!important; display:block!important; position:relative!important;
          inset:auto!important; margin:0!important; padding:0!important; min-width:0!important; min-height:0!important;
          width:var(--apple-spread)!important; height:var(--apple-height)!important;
          max-width:none!important; max-height:none!important; align-self:center!important; justify-self:center!important;
        }
        ::slotted([slot=art]:not([aria-busy=true])) { transform:none!important; }
        ::slotted([slot=bottom]) {
          position:static!important; display:grid!important; inset:auto!important; transform:none!important;
          grid-area:1/1!important; width:min(100%,460px)!important; min-width:0!important; max-width:100%!important;
          margin:0!important; align-self:center!important;
        }
        ::slotted([slot=tool]) {
          box-sizing:border-box!important; position:static!important; inset:auto!important; transform:none!important;
          width:100%!important; max-width:100%!important; min-width:0!important; height:auto!important;
          margin:0!important; pointer-events:auto!important;
        }
        ::slotted(.home),::slotted(#gridBtn),::slotted(#readerMode) {
          display:grid!important; place-content:center!important; justify-items:center!important; gap:1px!important;
          min-height:44px!important; padding:2px!important; color:#25483d!important; background:#fffdf5!important;
          border:1px solid #91aaa0!important; border-radius:12px!important;
          font:700 11px/1.1 system-ui,sans-serif!important; text-decoration:none!important;
        }
        :host(.settings-open) ::slotted(:is(.home,#gridBtn,#readerMode,.preview-end)),
        :host(.closed) ::slotted([slot=bottom]), :host(:not(.closed)) ::slotted([slot=open]),
        ::slotted(.home[hidden]), ::slotted(.preview-end[hidden]) { display:none!important; }
      </style>
      <div class="layout">
        <div class="rail"><div class="tools"><slot name="tool"></slot></div></div>
        <div class="art"><slot name="art"></slot></div>
        <div class="bottom"><slot name="open"></slot><slot name="bottom"></slot></div>
      </div>`;
    const art = shadow.querySelector('.art');
    const parts = [[book,'art'],[home,'tool'],[pages,'tool'],[mode,'tool'],[settings,'tool'],[open,'open'],[dock,'bottom']];
    if (offer) parts.push([offer,'tool']);
    function fitSettings() {
      viewport.classList.toggle('settings-open', settings.open);
    }
    settings.addEventListener('toggle', fitSettings);
    const origins = new Map();
    let active = false;
    const syncCover = () => viewport.classList.toggle('closed', !cover.hidden);
    dock.querySelector('#progress').addEventListener('km-reader-position', syncCover);
    // The full cover stays tappable after its button moves into the footer.
    cover.addEventListener('click', () => {
      if (active && !book.hasAttribute('aria-busy')) open.click();
    });
    function size() {
      if (!active || !art.clientWidth || !art.clientHeight) return;
      const width = Math.min(art.clientWidth, viewport.clientWidth * .85);
      const height = Math.min(art.clientHeight, viewport.clientHeight * .85);
      const ratio = Number(book.dataset.pageRatio) * (book.classList.contains('single-page') ? 1 : 2);
      viewport.style.setProperty('--apple-spread', Math.min(width, height * ratio) + 'px');
      viewport.style.setProperty('--apple-height', Math.min(height, width / ratio) + 'px');
      viewport.style.setProperty('--apple-cover-size', Math.max(0, Math.min(width, height) - 8) + 'px');
    }
    const observer = window.ResizeObserver ? new ResizeObserver(size) : null;
    function keepTapOnPage(event) {
      if (!active || !event.target.closest?.('.paper') || event.target.closest('button,a,input')) return;
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
    }
    if (guardTaps) {
      book.addEventListener('click', keepTapOnPage, true);
      book.addEventListener('dblclick', keepTapOnPage, true);
    }
    return enabled => {
      if (enabled !== active) {
        active = enabled;
        if (active) {
          document.body.append(viewport);
          for (const [node, slot] of parts) {
            const marker = document.createComment('reader control');
            node.before(marker); origins.set(node, marker);
            node.slot = slot; viewport.append(node);
          }
          root.classList.add('km-landscape-controls');
          fitSettings();
          syncCover();
          observer?.observe(art);
        } else {
          observer?.disconnect();
          for (const [node, marker] of origins) {
            node.removeAttribute('slot'); marker.replaceWith(node);
          }
          origins.clear(); viewport.remove(); root.classList.remove('km-landscape-controls');
        }
      }
      size();
    };
  }

  function mount() {
    const byId = id => document.getElementById(id);
    const book = byId('book'), toolbar = document.querySelector('.topbar');
    if (!book || !toolbar || root.classList.contains('km-reader-clean')) return;
    root.classList.remove('embed-book');
    root.classList.add('km-reader-clean');
    const nativeHost = Boolean(window.webkit?.messageHandlers?.kmShell || window.KMApple);
    root.classList.toggle('km-adaptive', !nativeHost);
    const icon = path => '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';

    const home = toolbar.querySelector('.home');
    // The top-level native reader, or its colouring wrapper, already offers an exit.
    let nativeReader = window === window.top;
    if (libraryFrame) {
      try {
        nativeReader ||= window.parent === window.top &&
          /^\/LivreColoriage\.dc(?:\.html)?\/?$/i.test(window.parent.location.pathname);
      } catch {}
    }
    if (nativeReader && /\biPhone\b/i.test(navigator.userAgent) &&
        window.webkit?.messageHandlers?.kmShell?.postMessage) {
      home.hidden = true;
    }
    home.innerHTML = icon('M20 12H4m7-7-7 7 7 7') + 'Retour';
    home.title = 'Retour à la bibliothèque';
    if (libraryFrame || presentationFrame) {
      home.target = '_parent';
      if (presentationFrame || new URLSearchParams(location.search).get('guest') === '1') home.search = '?guest=1';
    }
    const pages = byId('gridBtn');
    pages.innerHTML = icon('M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z') + 'Pages';
    pages.title = 'Choisir une page';
    pages.setAttribute('aria-controls', 'drawer');
    pages.setAttribute('aria-expanded', 'false');
    const mode = document.createElement('button');
    mode.id = 'readerMode'; mode.type = 'button';
    const choices = new Map();
    const ratio = Number(book.dataset.pageRatio) || 1;
    let orientation, columns;
    mode.onclick = () => {
      choices.set(orientation, columns === 1 ? 2 : 1);
      fit();
      mode.focus({preventScroll:true});
    };
    toolbar.append(pages, mode);
    const title = toolbar.querySelector('.title');
    toolbar.append(title);

    const settings = document.createElement('details');
    settings.className = 'reader-settings';
    settings.innerHTML = '<summary aria-label="Réglages du lecteur"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h6m4 0h8M3 17h11m4 0h3"/><circle cx="11" cy="7" r="2"/><circle cx="16" cy="17" r="2"/></svg>Réglages</summary>';
    const actions = toolbar.querySelector('.actions');
    if (nativeHost) document.body.append(settings);
    else {
      const tools = document.createElement('div');
      tools.className = 'reader-tools';
      const zoom = document.createElement('div');
      zoom.className = 'reader-zoom';
      zoom.setAttribute('role','group'); zoom.setAttribute('aria-label','Zoom');
      zoom.append(byId('zoomOut'), byId('zoomBtn'), byId('zoomIn'));
      tools.append(zoom, settings);
      document.body.append(tools);
    }
    // Move the remaining actions only after the zoom buttons have been found in the document.
    settings.append(actions);
    const sound = byId('soundBtn'), full = byId('fullscreenBtn');
    sound.title = 'Son des pages';
    sound.setAttribute('aria-pressed', 'true');
    const updateSound = () => {
      const on = sound.getAttribute('aria-pressed') === 'true';
      sound.title = on ? 'Couper le son' : 'Activer le son';
      sound.setAttribute('aria-label', sound.title);
      sound.innerHTML = icon('M3 9h4l5-4v14l-5-4H3z ' + (on ? 'M16 8q4 4 0 8 M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'));
    };
    updateSound();
    sound.addEventListener('click', () => queueMicrotask(updateSound));
    full.innerHTML = icon('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
    const summary = settings.querySelector('summary');
    function closeSettings() { settings.open = false; }
    document.addEventListener('pointerdown', event => {
      if (settings.open && !settings.contains(event.target)) closeSettings();
    });
    document.addEventListener('focusin', event => {
      if (settings.open && !settings.contains(event.target)) closeSettings();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && settings.open) { closeSettings(); summary.focus(); }
    });
    byId('zoomBtn').addEventListener('click', closeSettings);

    const dock = document.createElement('nav');
    dock.className = 'reader-dock'; dock.setAttribute('aria-label', 'Navigation dans le livre');
    const progress = document.querySelector('.progress-wrap');
    const label = byId('pageLabel'), range = byId('progress'), total = byId('totalLabel');
    byId('prevBtn').innerHTML = icon('M15 5l-7 7 7 7');
    byId('nextBtn').innerHTML = icon('M9 5l7 7-7 7');
    dock.append(byId('prevBtn'), progress, byId('nextBtn'));
    document.body.append(dock);

    // Keep the original subscription action and any guest-specific handler.
    const offer = byId('previewEnd');
    if (offer) {
      const link = offer.querySelector('a');
      if (offer.hasAttribute('data-discovery')) link.addEventListener('click', event => {
        if (window.KMDiscovery) { event.preventDefault(); window.KMDiscovery.openUnlock(); }
      });
      dock.append(offer);
    }
    function syncPage() {
      range.setAttribute('aria-valuetext', label.textContent + ' · ' + total.textContent);
      const max = Number(range.max);
      range.style.setProperty('--read', (max > 0 ? Number(range.value) / max * 100 : 0) + '%');
      book.classList.toggle('is-open', byId('coverStage').hidden);
      dock.classList.toggle('has-offer', Boolean(offer && !offer.hidden));
    }
    new MutationObserver(syncPage).observe(label, {childList:true, characterData:true, subtree:true});
    syncPage();

    const stage = document.querySelector('.reader');
    function measureStage() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      const aspect = ratio * (book.classList.contains('single-page') ? 1 : 2);
      const width = Math.min(w, h * aspect);
      const style = root.style;
      style.setProperty('--km-stage-height', h + 'px');
      style.setProperty('--page-fit-width', width + 'px');
      style.setProperty('--page-fit-height', width / aspect + 'px');
      style.setProperty('--cover-fit', Math.min(w, h - 42) + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(measureStage).observe(stage);
    styles.addEventListener('load', measureStage, {once:true});
    // A reader inside the library does not inherit native CSS safe-area values
    // from the outer window. Intersect its frame with the device's safe area.
    let hostWindow = null, edgeProbe = null;
    function releaseHost() {
      edgeProbe?.remove(); edgeProbe = null;
      if (!hostWindow) return;
      hostWindow.removeEventListener('resize', queueFit);
      hostWindow.visualViewport?.removeEventListener('resize', queueFit);
      hostWindow.visualViewport?.removeEventListener('scroll', queueFit);
      hostWindow = null;
    }
    function readHostEdges() {
      if (window === window.top || presentationFrame) return;
      try {
        const frames = [];
        let current = window;
        while (current !== current.top) {
          const frame = current.frameElement;
          if (!frame || !(frame.id === 'bookFrame' || frame.classList.contains('km-app-view'))) break;
          frames.push(frame);
          current = current.parent;
        }
        if (!frames.length || !current.document.body) return;
        if (!edgeProbe) {
          hostWindow = current;
          edgeProbe = current.document.createElement('span');
          edgeProbe.setAttribute('aria-hidden', 'true');
          edgeProbe.style.cssText = 'position:fixed;inset:0 auto auto 0;visibility:hidden;pointer-events:none';
          for (const side of ['top','right','bottom','left']) {
            edgeProbe.style.setProperty('padding-'+side, 'max(env(safe-area-inset-'+side+', 0px), var(--km-safe-'+side+', 0px))');
          }
          current.document.body.append(edgeProbe);
          current.addEventListener('resize', queueFit);
          current.visualViewport?.addEventListener('resize', queueFit);
          current.visualViewport?.addEventListener('scroll', queueFit);
        }
        const viewport = current.visualViewport;
        if (viewport && Math.abs(viewport.scale - 1) >= .01) return;
        const x = viewport?.offsetLeft || 0, y = viewport?.offsetTop || 0;
        const edges = current.getComputedStyle(edgeProbe);
        const safe = {left:x+parseFloat(edges.paddingLeft), top:y+parseFloat(edges.paddingTop),
          right:x+(viewport?.width || current.innerWidth)-parseFloat(edges.paddingRight),
          bottom:y+(viewport?.height || current.innerHeight)-parseFloat(edges.paddingBottom)};
        let left = 0, top = 0;
        for (const frame of frames) {
          const rect = frame.getBoundingClientRect(); left += rect.left + frame.clientLeft; top += rect.top + frame.clientTop;
        }
        const bounds = frames[0].getBoundingClientRect();
        const physical = {left:safe.left-left, top:safe.top-top,
          right:left+bounds.width-safe.right, bottom:top+bounds.height-safe.bottom};
        // The coloring footer and its iframe rotate together in the parent.
        const parentTurned = libraryFrame && window.parent.document.documentElement.classList.contains('km-landscape-page')
          && window.parent.matchMedia('screen and (orientation: portrait)').matches
          && !document.fullscreenElement && !document.webkitFullscreenElement;
        const insets = parentTurned
          ? {left:physical.top, top:physical.right, right:physical.bottom, bottom:physical.left}
          : physical;
        for (const side of Object.keys(insets)) {
          const distance = Math.max(0, Math.ceil(insets[side]) || 0)+'px';
          if (root.style.getPropertyValue('--reader-host-'+side)!==distance) root.style.setProperty('--reader-host-'+side, distance);
        }
      } catch { releaseHost(); }
    }
    window.addEventListener('pagehide', releaseHost);
    const appleDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
      Boolean(window.webkit?.messageHandlers?.kmShell || window.KMApple);
    const landscapeControls = nativeHost && window.Element?.prototype.attachShadow
      ? createLandscapeControls({book, dock, home, pages, mode, settings, offer, guardTaps:appleDevice}) : null;
    let fitFrame = 0, fitLater = 0;
    function fit() {
      const viewport = window.visualViewport;
      const unzoomed = viewport && Math.abs(viewport.scale - 1) < .01;
      const w = Math.round(unzoomed ? viewport.width : innerWidth);
      const h = Math.round(unzoomed ? viewport.height : innerHeight);
      if (!w || !h) return;
      root.style.setProperty('--km-view-x', (unzoomed ? viewport.offsetLeft || 0 : 0) + 'px');
      root.style.setProperty('--km-view-y', (unzoomed ? viewport.offsetTop || 0 : 0) + 'px');
      readHostEdges();
      const {phone, turned, width, height, columns: preferred} = readerViewport(w, h, ratio, presentationFrame);
      root.classList.toggle('km-reader-turned', turned);
      orientation = phone ? 'phone' : w > h ? 'wide' : 'tall';
      const next = choices.get(orientation) || preferred;
      if (next !== columns) {
        columns = next;
        book.dispatchEvent(new CustomEvent('km-reader-layout', {detail:{columns}}));
        const label = columns === 1 ? '2 pages' : '1 page';
        mode.innerHTML = (columns === 1
          ? icon('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14')
          : icon('M5 3h14v18H5z M9 8h6M9 12h6M9 16h4')) + label;
        mode.title = columns === 1 ? 'Afficher deux pages' : 'Afficher une seule page';
        mode.setAttribute('aria-label', mode.title);
      }
      root.classList.toggle('km-reader-wide', nativeHost && width > height && width >= 500);
      root.classList.toggle('compact-rails', width > height && height <= 540 && width >= 480);
      root.style.setProperty('--km-reader-width', width + 'px');
      root.style.setProperty('--km-reader-height', height + 'px');
      full.hidden = !(document.fullscreenEnabled || root.webkitRequestFullscreen);
      landscapeControls?.(width > height && width >= 430);
      measureStage();
    }
    function queueFit() {
      cancelAnimationFrame(fitFrame);
      clearTimeout(fitLater);
      fitFrame = requestAnimationFrame(fit);
      fitLater = setTimeout(fit, 250);
    }
    async function toggleFullscreen(event) {
      event.preventDefault(); event.stopImmediatePropagation(); closeSettings();
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
        else if (root.requestFullscreen) await root.requestFullscreen();
        else root.webkitRequestFullscreen?.();
      } catch {}
      queueFit();
    }
    function fullscreenChanged() {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      full.title = active ? 'Quitter le plein écran' : 'Plein écran';
      full.setAttribute('aria-label', full.title);
      full.setAttribute('aria-pressed', String(active));
      queueFit();
    }
    full.addEventListener('click', toggleFullscreen, true);
    document.addEventListener('fullscreenchange', fullscreenChanged);
    document.addEventListener('webkitfullscreenchange', fullscreenChanged);
    screen.orientation?.addEventListener?.('change', queueFit);
    window.addEventListener('orientationchange', queueFit);
    window.addEventListener('pageshow', queueFit);
    window.addEventListener('resize', queueFit);
    window.visualViewport?.addEventListener('resize', queueFit);
    window.visualViewport?.addEventListener('scroll', queueFit);

    fit();
  }
  document.addEventListener('km-reader-ready', mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
  else mount();
})();
