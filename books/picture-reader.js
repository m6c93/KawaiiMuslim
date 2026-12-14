/* A source index identifies the same illustration in both layouts. Zero is the cover.
   Previous links and local bookmarks count spreads, including an optional blank leaf. */
function bookPagination(count, blankOpening, single) {
  const skip = Number(Boolean(blankOpening && count > 1));
  const last = single ? count - skip : Math.ceil(count / 2);
  const clamp = (n, max) => Math.max(0, Math.min(max, Math.floor(Number(n) || 0)));
  const bound = value => clamp(value, last);
  const leaf = value => clamp(value, count);
  const firstOnSpread = value => {
    const n = clamp(value, Math.ceil(count / 2));
    return n ? Math.max(skip + 1, n * 2 - 1) : 0;
  };
  const slot = index => !leaf(index) ? 0 : single ? Math.max(1, leaf(index) - skip) : Math.ceil(leaf(index) / 2);
  function indices(position) {
    const n = bound(position);
    if (!n) return [];
    if (single) return [n + skip];
    return n * 2 <= count ? [n * 2 - 1, n * 2] : [n * 2 - 1];
  }
  return {last, bound, slot, indices, firstOnSpread};
}

function readerColumns(width, height, ratio = 1) {
  // A square picture book needs more horizontal room than a portrait PDF.
  return width >= 530 && width >= height * Math.max(1.05, ratio * 1.14) ? 2 : 1;
}

// A phone always opens like a physical book, including when its host is portrait-only.
// Use the actual frame size so a landscape colouring wrapper is never turned twice.
function readerViewport(w, h, ratio, presentation = false) {
  const touch = window.navigator?.maxTouchPoints > 0 || window.matchMedia?.("(pointer: coarse)").matches;
  const phone = !presentation && Boolean(touch) && Math.min(w, h) <= 540;
  const turned = phone && h > w;
  const width = turned ? h : w, height = turned ? w : h;
  return {phone, turned, width, height, columns: phone || presentation ? 2 : readerColumns(w, h, ratio)};
}

function mountPictureReader(config) {
  const byId = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const embedded = Boolean(window.KM_BOOK_EMBED);
  if (config.discovery) document.documentElement.classList.add("preview-book");
  const slug = config.slug || location.pathname.split("/").pop().replace(/\.html$/, "");
  const limit = Math.max(0, Math.floor(Number(params.get("previewPages")) || 0));
  const pages = config.pages.slice();
  if (config.ending) pages.push(null);
  const offset = config.numberOffset || 0;
  let count = pages.length;
  if (embedded || (limit && !config.discovery)) {
    const cap = embedded ? Math.min(limit || 5, 5) : limit;
    count = Math.min(count, Math.max(0, cap - offset));
  }
  if (slug === "aya-armure-de-lumiere" && params.get("guest") === "1") count = Math.min(count, 4);
  const total = count + offset - (config.blankOpening ? 1 : 0);
  const pageNumber = index => index + offset - (config.blankOpening ? 1 : 0);
  const pageLabel = index => pageNumber(index) === 0 ? "Page blanche" : "Page " + pageNumber(index);
  const ratio = config.pageRatio || 1;
  const initialView = readerViewport(innerWidth, innerHeight, ratio,
    window.frameElement?.classList.contains("sample-real-reader"));
  let single = !embedded && initialView.columns === 1;
  let sequence = bookPagination(count, config.blankOpening, single);
  const indices = n => sequence.indices(n);
  const bound = n => sequence.bound(n);

  document.body.insertAdjacentHTML("beforeend", pictureReaderLayout);
  const book = byId("book"), cover = byId("coverStage"), spread = byId("spread");
  const range = byId("progress"), drawer = byId("drawer");
  range.dataset.readingSlug = config.progressSlug || slug;
  range.dataset.readingTitle = config.title;
  if (config.discovery) range.dataset.readingPreview = "true";
  const coverImage = cover.querySelector(".cover-image");
  let profileId = "parent";
  try { profileId = JSON.parse(localStorage.getItem("km-active-profile-v2"))?.id || profileId; } catch {}
  const key = "km-reading:" + slug + ":" + profileId + (limit ? ":preview-" + limit : "");
  let anchor = 0;
  if (!embedded) {
    try {
      const legacy = limit && slug === "tawakkul" ? "tawakkul_book_preview_" + limit : config.legacyKey;
      const previous = localStorage.getItem(key) ?? (legacy && localStorage.getItem(legacy));
      anchor = Number(localStorage.getItem(key + ":leaf")) || sequence.firstOnSpread(previous);
    } catch {}
  }
  if (params.has("page")) anchor = sequence.firstOnSpread(params.get("page"));
  if (params.has("leaf")) anchor = Number(params.get("leaf"));
  // A library tap is already an open request. Keep saved pages and explicit links intact.
  const startOpen = initialView.phone && sequence.last > 0 && (!embedded || window.frameElement?.id === "bookFrame");
  let position = sequence.slot(anchor) || (startOpen ? 1 : 0);
  book.classList.toggle("single-page", single);
  let sound = true;
  let drawerTrigger = null;

  document.querySelector(".title strong").textContent = config.title;
  coverImage.setAttribute("aria-label", "Couverture du livre " + config.title);
  // Clip only the back and binding of a printed wrap. Every presentation uses
  // the same front rectangle, with its original proportions inside the page.
  function coverArtwork(thumbnail = false) {
    const frame = document.createElement("span");
    frame.className = "cover-front";
    const clip = document.createElement("span");
    clip.className = "cover-front-clip";
    const image = new Image(); image.alt = ""; image.draggable = false;
    const front = config.coverFront;
    if (front) {
      const ratio = front.width / front.height;
      clip.style.width = Math.min(1, ratio) * 100 + "%";
      clip.style.height = Math.min(1, 1 / ratio) * 100 + "%";
      image.style.width = (front.left + front.width) / front.width * 100 + "%";
    } else if (config.wrap) {
      image.style.width = (config.wrapSize || 200) + "%";
    }
    if (config.loadImage) config.loadImage(image, 0, thumbnail);
    else image.src = config.cover;
    clip.append(image); frame.append(clip);
    return frame;
  }
  coverImage.append(coverArtwork());
  const home = document.querySelector(".home");
  if (config.discovery) home.search = "?guest=1";
  // In the colouring workspace the close button returns the whole view to the shelf.
  if (window.parent !== window) {
    try { if (window.frameElement?.id === "bookFrame") home.target = "_parent"; } catch {}
  }
  range.max = sequence.last;
  byId("totalLabel").textContent = total + (total === 1 ? " page" : " pages");
  const offer = config.discovery || (config.limitedMessage && window.KM_BOOK_PREVIEW);
  if (offer) {
    const end = document.createElement("aside");
    end.id = "previewEnd"; end.className = "preview-end"; end.hidden = true;
    if (config.discovery && !config.unlock) end.dataset.discovery = "";
    end.innerHTML = '<a href="/Compte.dc.html?abonnement=requis">Lire la suite</a>';
    const link = end.querySelector("a");
    if (config.unlock) link.href = config.unlock;
    if (config.limitedMessage) { link.href = home.href; link.textContent = "Bibliothèque"; }
    document.querySelector(".reader").append(end);
  }

  function imageFor(index, thumbnail = false) {
    if (!pages[index - 1] && config.ending && index === pages.length) {
      const end = document.createElement("div");
      end.className = "book-ending";
      end.innerHTML = '<strong>Fin 🌙</strong><p>Qu’Allah remplisse le cœur de votre enfant de confiance et de paix.</p><small>Avec tout notre amour,<br>l’équipe KawaiiMuslim 🤍</small><img src="/brand/assets/logo-kawaii-muslim.png" alt="KawaiiMuslim">';
      return end;
    }
    const img = new Image(); img.alt = pageLabel(index); img.draggable = false;
    if (thumbnail) img.loading = "lazy";
    if (config.loadImage) config.loadImage(img, index, thumbnail);
    else img.src = (thumbnail && config.thumbs?.[index - 1]) || pages[index - 1];
    return img;
  }
  const papers = [byId("leftPaper"), byId("rightPaper")];
  function showPaper(side, index) {
    const paper = papers[side];
    paper.hidden = !index && (single || !position);
    paper.replaceChildren();
    if (!index) return;
    const content = imageFor(index);
    content.id = side ? "rightPage" : "leftPage";
    content.dataset.pageIndex = index;
    content.dataset.pageNumber = pageNumber(index);
    paper.append(content);
    if (config.pageAction) {
      const button = document.createElement("button");
      button.type = "button"; button.className = "book-page-action";
      const coloring = config.pageAction === "color";
      let resume=false;
      if(coloring){
        try{resume=!!JSON.parse(localStorage.getItem("km-guest-coloring:discovery-coloring:hijabi:"+index))?.strokes?.length;}catch{}
      }
      button.textContent = coloring ? (resume?"✏️ Continuer":"🎨 Colorier") : "⇩";
      button.setAttribute("aria-label", (coloring ? (resume?"Continuer":"Colorier") : "Télécharger") + " · " + pageLabel(index));
      button.addEventListener("click", event => {
        event.stopPropagation();
        if (coloring) {
          const q = new URLSearchParams({guest:"1", src:"discovery-coloring:hijabi:" + index,
            title:"Hijabi Girls · Coloriage " + index, format:"image", return:"/books/hijabi-decouverte.html?guest=1&leaf="+index});
          location.assign("/Coloriage.dc.html?" + q);
        } else {
          const link = document.createElement("a"); link.href = pages[index - 1];
          link.download = slug + "-" + pageLabel(index).replace(/ /g, "-") + ".jpg"; link.click();
        }
      });
      paper.append(button);
    }
  }
  function render() {
    cover.hidden = position !== 0; spread.hidden = position === 0;
    const visible = indices(position);
    if (!visible.includes(anchor) || pageNumber(anchor) === 0) {
      anchor = visible.find(i => pageNumber(i) > 0) || visible[0] || 0;
    }
    const last = sequence.last;
    papers.forEach((_, side) => showPaper(side, visible[side]));
    range.max = last;
    range.value = position;
    range.dataset.readingIndex = anchor;
    range.dataset.readingCount = count;
    range.dataset.readingSpread = Math.ceil(anchor / 2);
    // The final spread presents both remaining pages. Keep the exact side locally.
    range.dataset.readingFinished = String(position === last);
    byId("prevBtn").disabled = byId("mobilePrevBtn").disabled = position === 0;
    byId("nextBtn").disabled = byId("mobileNextBtn").disabled = position >= last;
    byId("pageLabel").textContent = !position ? "Couverture" : visible.length === 1 ? pageLabel(visible[0])
      : pageNumber(visible[0]) === 0 ? "Page 1" : "Pages " + pageNumber(visible[0]) + "–" + pageNumber(visible[1]);
    if (offer) byId("previewEnd").hidden = position < last;
    if (!embedded) {
      try {
        localStorage.setItem(key, String(Math.ceil(anchor / 2)));
        localStorage.setItem(key + ":leaf", String(anchor));
        if (!limit && count) {
          const scope = config.discovery || params.get("guest") === "1" ? "guest" : "profile:" + profileId;
          // Only an identifier is remembered. The library resolves it against today's access rights.
          const shelfKey = "km-library-reading-v1:" + scope;
          const id = config.progressSlug || slug;
          if (position) {
            localStorage.setItem(shelfKey, JSON.stringify({
              id, title:config.title, page:pageNumber(anchor), total, finished:position === last
            }));
          } else if (JSON.parse(localStorage.getItem(shelfKey))?.id === id) {
            localStorage.removeItem(shelfKey);
          }
        }
      } catch {}
    }
    for (const thumb of byId("thumbs").children) {
      const active = sequence.slot(thumb.dataset.index) === position;
      thumb.classList.toggle("active", active);
      if (active) thumb.setAttribute("aria-current","page"); else thumb.removeAttribute("aria-current");
    }
    range.dispatchEvent(new Event("km-reader-position", {bubbles:true}));
    config.onPosition?.(position, last);
    if (!config.loadImage && position < last) {
      for (const i of indices(position + 1)) {
        if (pages[i - 1]) {
          const preload = new Image();
          preload.fetchPriority = "low"; preload.src = pages[i - 1];
        }
      }
    }
  }

  let audioContext;
  function rustle() {
    if (!sound) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const buffer = audioContext.createBuffer(1, audioContext.sampleRate * .06, audioContext.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) * .025;
      const node = audioContext.createBufferSource(); node.buffer = buffer; node.connect(audioContext.destination); node.start();
    } catch {}
  }
  const paper = window.KMPicturePaper?.attach({
    els: { book, cover, spread, leftPaper:papers[0], rightPaper:papers[1] },
    trimPages:Boolean(config.trimPages), coverFront:config.coverFront, wrapCover:Boolean(config.wrap),
    coverPlacement() {
      // Read in book coordinates even when the iPhone shell rotates the view.
      const hidden = cover.hidden;
      cover.hidden = false;
      const scale = book.clientWidth ? cover.offsetWidth / (book.clientWidth / 2) : 1;
      const offsetY = cover.offsetTop - book.clientHeight / 2;
      cover.hidden = hidden;
      return {scale:scale || 1, offsetY};
    },
    maxPosition:() => sequence.last,
    pagesFor:indices, render, pageSound:rustle, queueSteps:true,
    get position() { return position; },
    set position(value) { position = bound(value); },
    coverSource:() => config.pageSource ? config.pageSource(0) : config.cover,
    pageSrc:index => index && index <= count ? (config.pageSource ? config.pageSource(index) : pages[index - 1]) : "",
    paintSide:(side, index) => showPaper(side === "right" ? 1 : 0, index)
  });
  const zoomButton = byId("zoomBtn");
  const zoomStepButton = (text, label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon";
    button.textContent = text;
    button.title = label;
    button.setAttribute("aria-label", label);
    return button;
  };
  const zoomIn = zoomStepButton("+", "Agrandir");
  const zoomOut = zoomStepButton("−", "Réduire");
  zoomIn.id = "zoomIn"; zoomOut.id = "zoomOut";
  zoomButton.before(zoomOut, zoomIn);
  const gestures = bindBookGestures({book, cover, coverImage, spread, zoomButton, zoomIn, zoomOut,
    turn:direction => move(position + direction)});
  function move(value, animated = true, exact = 0) {
    const target = bound(value);
    if (target !== position || exact) gestures.reset();
    if (animated && !single && paper) { paper.turn(target); return; }
    paper?.finish();
    if (target === position && !exact) return;
    if (exact) anchor = exact;
    const forward = target > position;
    position = target;
    render();
    if (animated) {
      rustle();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        (position ? spread : coverImage).animate?.([
          {opacity:.55, translate:(forward ? 12 : -12) + "px 0"}, {opacity:1, translate:"0 0"}
        ], {duration:165, easing:"ease-out"});
      }
    }
  }
  function jump(index) { move(sequence.slot(index), false, index); }
  range.addEventListener("km-reader-restore", event => {
    const {position, total} = event.detail;
    jump(total === count ? position : sequence.firstOnSpread(position));
  });
  // Reflow only when the number of columns changes. The actual page survives rotation.
  book.addEventListener("km-reader-layout", event => {
    const nextSingle = event.detail.columns === 1;
    if (single === nextSingle) return;
    paper?.finish();
    gestures.reset();
    single = nextSingle;
    book.classList.toggle("single-page", single);
    sequence = bookPagination(count, config.blankOpening, single);
    position = sequence.slot(anchor);
    byId("thumbs").replaceChildren();
    render();
    if (!drawer.inert) buildThumbnails();
  });
  book.dataset.pageRatio = ratio;
  function closeDrawer() {
    drawer.classList.remove("open"); drawer.inert = true; drawer.setAttribute("aria-hidden", "true");
    byId("scrim").hidden = true;
    byId("gridBtn").setAttribute("aria-expanded", "false");
    drawerTrigger?.focus({preventScroll:true});
  }
  function buildThumbnails() {
    if (!byId("thumbs").childElementCount) {
      const fragment = document.createDocumentFragment();
      for (let i = 0; i <= count; i++) {
        const b = document.createElement("button"); b.type = "button"; b.className = "thumb";
        if (single && i && !pageNumber(i)) continue;
        const target = sequence.slot(i); b.dataset.index = i;
        const label = i ? pageLabel(i) : "Couverture"; b.setAttribute("aria-label", label);
        const badge = document.createElement("span"); badge.textContent = i ? pageNumber(i) || "Ouverture" : label;
        const art = i ? imageFor(i, true) : coverArtwork(true);
        b.append(art, badge); b.classList.toggle("active", target === position);
        if (target === position) b.setAttribute("aria-current","page");
        b.onclick = () => { jump(i); closeDrawer(); }; fragment.append(b);
      }
      byId("thumbs").append(fragment);
    }
  }
  function openDrawer() {
    paper?.finish();
    drawerTrigger = byId("gridBtn");
    drawerTrigger.setAttribute("aria-expanded","true");
    buildThumbnails();
    drawer.inert = false; drawer.classList.add("open"); drawer.setAttribute("aria-hidden","false");
    const active = byId("thumbs").querySelector(".active");
    if (active) byId("thumbs").scrollTop = Math.max(0, active.offsetTop - byId("thumbs").clientHeight / 3);
    byId("scrim").hidden = false; byId("closeDrawer").focus();
  }
  if (config.topics) {
    const topics = document.createElement("div");
    topics.className = "topics";
    for (const topic of config.topics.filter(item => item.page <= count)) {
      const button = document.createElement("button");
      button.type = "button"; button.className = "topic"; button.textContent = topic.label;
      button.onclick = () => { jump(topic.page); closeDrawer(); };
      topics.append(button);
    }
    byId("thumbs").before(topics);
  }
  drawer.inert = true;
  drawer.setAttribute("role","dialog");
  drawer.setAttribute("aria-modal","true");
  drawer.setAttribute("aria-label","Toutes les pages");
  byId("openBtn").onclick = () => sequence.last ? move(1) : openDrawer();
  byId("prevBtn").onclick = byId("mobilePrevBtn").onclick = () => move(position - 1);
  byId("nextBtn").onclick = byId("mobileNextBtn").onclick = () => move(position + 1);
  byId("gridBtn").onclick = openDrawer; byId("closeDrawer").onclick = byId("scrim").onclick = closeDrawer;
  range.oninput = () => move(range.value, false);
  byId("soundBtn").onclick = () => { sound = !sound; byId("soundBtn").setAttribute("aria-pressed", String(sound)); };
  byId("fullscreenBtn").onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); };
  for (const [side, paper] of papers.entries()) paper.addEventListener("click", event => {
    if (event.pointerType === "touch" || event.pointerType === "pen") return;
    // Touch readers keep the spread still on a tap; swipes and arrows turn it.
    if (matchMedia("(max-width:1024px), (pointer:coarse)").matches) return;
    const forward = single ? event.clientX > book.getBoundingClientRect().left + book.clientWidth / 2 : side;
    move(position + (forward ? 1 : -1));
  });
  document.addEventListener("keydown", e => {
    if (document.querySelector("dialog[open]")) return;
    if (!drawer.inert) {
      if (e.key === "Escape") closeDrawer();
      if (e.key === "Tab") {
        const choices = drawer.querySelectorAll("button");
        const first = choices[0], last = choices[choices.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".reader-settings[open]")) return;
    if (e.target.matches("input,textarea,select") || (e.key === " " && e.target.closest("button,a"))) return;
    if (gestures.handleKey(e)) return;
    const commands = {ArrowRight:position + 1, PageDown:position + 1, " ":position + 1, ArrowLeft:position - 1, PageUp:position - 1, Home:0, End:sequence.last};
    if (Object.hasOwn(commands, e.key)) { e.preventDefault(); move(commands[e.key], !["Home","End"].includes(e.key)); }
  });
  render();
  document.dispatchEvent(new Event("km-reader-ready"));
  if (startOpen && !single) paper?.reveal();
}
/* All positions are in the unscaled book's coordinates, even in forced landscape. */
function bindBookGestures({book, cover, coverImage = book, spread, zoomButton, zoomIn, zoomOut, turn}) {
  const coverArt = coverImage.firstElementChild;
  const pointers = new Map();
  let scale = 1, x = 0, y = 0;
  let start = null, usedGesture = false, previousTap = null;
  const viewport = () => cover?.hidden ? book : coverImage;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

  function apply(nextScale, nextX, nextY) {
    const area = viewport();
    scale = nextScale;
    x = clamp(nextX, (1 - scale) * area.clientWidth, 0);
    y = clamp(nextY, (1 - scale) * area.clientHeight, 0);
    const enlarged = scale > 1;
    const layer = cover?.hidden ? spread : coverArt;
    layer.style.transform = enlarged ? `translate(${x}px, ${y}px) scale(${scale})` : "";
    book.classList.toggle("zoomed-spread", enlarged && Boolean(cover?.hidden));
    book.classList.toggle("zoomed", enlarged);
    const label = !cover ? "Voir tout le dessin" : enlarged ? "Taille normale" : "Agrandir la page";
    if (!cover) zoomButton.disabled = !enlarged;
    if (zoomIn && zoomOut) {
      zoomIn.disabled = scale >= 4;
      zoomOut.disabled = scale <= 1;
      zoomIn.title = zoomIn.disabled ? "Zoom maximal" : "Agrandir à " + Math.round(Math.min(4,scale + .5)*100) + " %";
      zoomOut.title = zoomOut.disabled ? "Taille normale" : "Réduire à " + Math.round(Math.max(1,scale - .5)*100) + " %";
      zoomIn.setAttribute("aria-label", zoomIn.title);
      zoomOut.setAttribute("aria-label", zoomOut.title);
    }
    if (cover && !window.KM_BOOK_EMBED) zoomButton.textContent = Math.round(scale * 100) + "%";
    zoomButton.title = label;
    zoomButton.setAttribute("aria-label", label);
    zoomButton.setAttribute("aria-pressed", String(enlarged));
  }
  function reset() {
    if (pointers.size) usedGesture = true;
    previousTap = null;
    pointers.clear();
    start = null;
    if (spread) spread.style.transform = "";
    coverArt.style.transform = "";
    apply(1, 0, 0);
  }
  function point(event) {
    const area = viewport(), rect = area.getBoundingClientRect();
    if (document.documentElement.classList.contains("km-reader-turned")) {
      return {x:(event.clientY - rect.top) * area.clientWidth / rect.height,
        y:(rect.right - event.clientX) * area.clientHeight / rect.width};
    }
    return {x:(event.clientX - rect.left) * area.clientWidth / rect.width,
      y:(event.clientY - rect.top) * area.clientHeight / rect.height};
  }
  function grip() {
    const [a, b] = pointers.values();
    if (!b) return {x:a.x, y:a.y, distance:0};
    return {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, distance:Math.hypot(a.x - b.x, a.y - b.y)};
  }
  function rebase() {
    start = pointers.size ? {at:grip(), scale, x, y} : null;
  }
  book.addEventListener("pointerdown", event => {
    if (event.button !== 0 || book.hasAttribute("aria-busy")) return;
    if (!pointers.size) usedGesture = false;
    pointers.set(event.pointerId, point(event));
    if (pointers.size > 1) { usedGesture = true; previousTap = null; }
    try { event.target.setPointerCapture(event.pointerId); } catch {}
    rebase();
  });
  book.addEventListener("pointermove", event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, point(event));
    const at = grip();
    if (pointers.size === 2 && start.at.distance > 0) {
      const next = clamp(start.scale * at.distance / start.at.distance, 1, 4);
      const ratio = next / start.scale;
      apply(next, at.x - (start.at.x - start.x) * ratio, at.y - (start.at.y - start.y) * ratio);
    } else if (pointers.size === 1 && scale > 1) {
      const dx = at.x - start.at.x, dy = at.y - start.at.y;
      if (Math.hypot(dx, dy) > 4) usedGesture = true;
      apply(scale, start.x + dx, start.y + dy);
    }
  });
  function release(event) {
    if (!pointers.has(event.pointerId)) return;
    const touch = turn && event.type === "pointerup" && event.pointerType !== "mouse" &&
      pointers.size === 1 && !usedGesture;
    const origin = start.at;
    pointers.delete(event.pointerId);
    if (event.type !== "pointerup") usedGesture = true;
    rebase();
    if (!touch) return;
    const end = point(event), dx = end.x - origin.x, dy = end.y - origin.y;
    if (scale === 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      usedGesture = true; previousTap = null;
      turn(dx < 0 ? 1 : -1);
    } else if (cover?.hidden && Math.hypot(dx,dy) < 10 && !event.target.closest("button,a")) {
      const now = event.timeStamp;
      if (previousTap && now - previousTap.time < 320 &&
          Math.hypot(end.x - previousTap.x, end.y - previousTap.y) < 30) {
        usedGesture = true;
        previousTap = null;
        if (scale > 1) reset(); else apply(2, -end.x, -end.y);
      } else previousTap = {...end, time:now};
    } else previousTap = null;
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) book.addEventListener(name, release);
  book.addEventListener("click", event => {
    if (!event.detail || (!usedGesture && (scale === 1 || event.target.closest(".book-page-action")))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  // Also cancel Safari's native magnification when the reader is inside an app iframe.
  const preventNativePinch = event => { if (event.touches.length > 1 && event.cancelable) event.preventDefault(); };
  for (const name of ["touchstart", "touchmove"]) book.addEventListener(name, preventNativePinch, {passive:false});
  zoomButton.onclick = () => {
    if (book.hasAttribute("aria-busy")) return;
    if (!cover || scale > 1) { reset(); return; }
    const area = viewport();
    // Frame the left-hand page when opening the zoom from settings.
    const leftPage = cover.hidden && !book.classList.contains("single-page");
    apply(2, leftPage ? 0 : -area.clientWidth / 2, -area.clientHeight / 2);
  };
  function stepZoom(change) {
    if (book.hasAttribute("aria-busy")) return;
    const area = viewport(), next = clamp(scale + change, 1, 4), ratio = next / scale;
    const cx = area.clientWidth / 2, cy = area.clientHeight / 2;
    apply(next, cx - (cx - x) * ratio, cy - (cy - y) * ratio);
  }
  if (zoomIn && zoomOut) {
    zoomIn.onclick = () => stepZoom(.5);
    zoomOut.onclick = () => stepZoom(-.5);
  }
  if (cover) book.addEventListener("wheel", event => {
    if (scale <= 1 || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? book.clientHeight : 1;
    apply(scale, x - event.deltaX * factor, y - event.deltaY * factor);
  }, {passive:false});
  function handleKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (["+", "=", "-", "0"].includes(event.key)) {
      if (event.key === "0") reset(); else stepZoom(event.key === "-" ? -.5 : .5);
      event.preventDefault();
      return true;
    }
    if (scale === 1) return false;
    const steps = {ArrowLeft:[64, 0], ArrowRight:[-64, 0], ArrowUp:[0, 64], ArrowDown:[0, -64]};
    if (event.key === "Escape") reset();
    else if (Object.hasOwn(steps, event.key)) {
      const [dx, dy] = steps[event.key];
      apply(scale, x + dx, y + dy);
    } else return false;
    event.preventDefault();
    return true;
  }
  // A rotation can swap the gesture axes without changing the logical book size.
  window.addEventListener("orientationchange", reset);
  window.addEventListener("pagehide", reset);
  if (window.ResizeObserver) {
    let width = book.clientWidth, height = book.clientHeight;
    new ResizeObserver(() => {
      if (width !== book.clientWidth || height !== book.clientHeight) reset();
      width = book.clientWidth; height = book.clientHeight;
    }).observe(book);
  }
  reset();
  return {reset, handleKey};
}

const pictureBookConfig = document.getElementById("bookConfig");
if (pictureBookConfig) mountPictureReader(JSON.parse(pictureBookConfig.textContent));
