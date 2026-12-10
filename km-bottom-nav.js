(function(){
  if(window.KMCompanion || document.querySelector('script[src*="/km-companion.js"]'))return;
  const add=()=>{const s=document.createElement('script');s.src='/km-companion.js?v=2';document.head.append(s);};
  if(window.KMActivityProgress){add();return;}
  const profile=document.createElement('script');profile.src='/km-activity-progress.js?v=1';profile.onload=add;document.head.append(profile);
})();
(function () {
  "use strict";
  if (!window.KMActivityProgress) { const progress=document.createElement("script"); progress.src="/km-activity-progress.js?v=1"; document.head.appendChild(progress); }
  var discoveryScript=document.createElement("script");discoveryScript.src="/km-discovery.js?v=inline-purchase-1";document.head.appendChild(discoveryScript);

  var shellChild = new URLSearchParams(window.location.search).get("kmShell") === "1";
  var localPreview = /^(127\.0\.0\.1|localhost)$/.test(window.location.hostname)
    && new URLSearchParams(window.location.search).get("preview") === "1";
  var guestMode = new URLSearchParams(window.location.search).get("guest") === "1"
    || sessionStorage.getItem("km-guest-mode") === "1";
  var guestPaths = new Set([
    "/Aujourd'hui.dc.html",
    "/Bibliotheque Kawaii Muslim.dc.html",
    "/Atelier.dc.html",
    "/Safe Place.dc.html",
    "/Applications.dc.html",
    "/LivreColoriage.dc.html",
    "/Coloriage.dc.html"
  ]);
  function preserveDiscoveryMode(href) {
    var target = new URL(href, window.location.href);
    if (target.origin !== window.location.origin) return href;
    if (guestMode && guestPaths.has(decodeURIComponent(target.pathname))) target.searchParams.set("guest", "1");
    if (localPreview && (guestPaths.has(decodeURIComponent(target.pathname)) || target.pathname === "/applications/coran/")) target.searchParams.set("preview", "1");
    var previewTheme = new URLSearchParams(window.location.search).get("theme");
    if (localPreview && (previewTheme === "boy" || previewTheme === "girl") && guestPaths.has(decodeURIComponent(target.pathname))) target.searchParams.set("theme", previewTheme);
    return target.href;
  }
  var items = [
    { key: "today", label: "Aujourd’hui", icon: "home", href: "Aujourd%27hui.dc.html" },
    { key: "library", label: "Bibliothèque", icon: "menu_book", href: "Bibliotheque%20Kawaii%20Muslim.dc.html" },
    { key: "workshop", label: "Atelier", icon: "brush", href: "Atelier.dc.html" },
    { key: "invocations", label: "Safe Place", icon: "prayer_times", href: "Safe%20Place.dc.html" },
    { key: "apps", label: "Applications", icon: "apps", href: "Applications.dc.html" }
  ];

  function mount() {
    if (shellChild) {
      document.body.classList.add("km-shell-child");
      return;
    }
    var currentKey = document.body.getAttribute("data-km-section") || "today";
    var activeIndex = Math.max(0, items.findIndex(function (item) { return item.key === currentKey; }));
    document.body.classList.add("km-has-app-nav");
    document.querySelectorAll(".bottom-nav, .km-app-nav").forEach(function (oldNav) { oldNav.remove(); });

    var nav = document.createElement("nav");
    nav.className = "km-app-nav";
    nav.setAttribute("aria-label", "Navigation principale");
    nav.style.setProperty("--km-nav-index", activeIndex);
    nav.innerHTML = '<span class="km-nav-indicator" aria-hidden="true"></span>' + items.map(function (item, index) {
      var current = index === activeIndex ? ' aria-current="page"' : "";
      return '<a href="' + preserveDiscoveryMode(item.href) + '" data-km-nav-index="' + index + '"' + current + '><span class="material-symbols-rounded" aria-hidden="true">' + item.icon + '</span><span>' + item.label + '</span></a>';
    }).join("");
    document.body.appendChild(nav);
    if (guestMode || localPreview) {
      document.querySelectorAll('a[href]').forEach(function (link) {
        link.href = preserveDiscoveryMode(link.getAttribute('href'));
      });
    }
    if (guestMode) {
      var guestActions = document.createElement("nav");
      guestActions.className = "km-guest-actions";
      guestActions.setAttribute("aria-label", "Connexion et inscription");
      guestActions.innerHTML = '<div class="km-guest-actions-inner"><span class="km-guest-brand">Kawaii Muslim World</span><a class="km-guest-login" href="/Connexion.dc.html">Se connecter</a><a class="km-guest-signup km-trial-link" href="/Inscription.dc.html?essai=1#signupForm" aria-label="7 jours gratuits si éligible. Créer mon compte"><b>7 jours gratuits</b><small>S’inscrire →</small></a></div>';
      if (window.KMApple || window.webkit?.messageHandlers?.kmShell) {
        if (currentKey !== "today" && items.some(item => item.key === currentKey)) {
          guestActions.classList.add("km-section-trial");
          // Some app versions insert a second offer in the section header.
          const hideOldOffer = element => {
            if (element.matches("a, button") && /^(?:voir l[’'])?accès complet$/i.test(element.textContent.trim())) {
              element.classList.add("km-replaced-trial");
            }
          };
          const checkOffers = root => {
            if (!(root instanceof Element)) return;
            hideOldOffer(root);
            root.querySelectorAll("a, button").forEach(hideOldOffer);
          };
          checkOffers(document.body);
          new MutationObserver(records => records.forEach(record => {
            record.addedNodes.forEach(node => checkOffers(node.nodeType === 3 ? node.parentElement : node));
          })).observe(document.body, { childList: true, subtree: true });
        }
        const trial = guestActions.querySelector(".km-trial-link");
        trial.href = "#essai-apple";
        trial.setAttribute("aria-label", "7 jours gratuits si éligible. Choisir ma formule avec Apple");
        trial.querySelector("small").textContent = "Avec Apple →";
      }
      document.body.classList.add("km-has-guest-actions");
      document.body.prepend(guestActions);
    }

    // Prefetch only the tab the visitor is about to open.
    if (!window.KMAppShell && !navigator.connection?.saveData) {
      const warmed = new Set();
      function warmTab(event) {
        const link = event.target.closest("a[data-km-nav-index]");
        if (!link || Number(link.dataset.kmNavIndex) === activeIndex || warmed.has(link.href)) return;
        warmed.add(link.href);
        const preload = document.createElement("link");
        preload.rel = "prefetch";
        preload.as = "document";
        preload.href = link.href;
        document.head.append(preload);
      }
      nav.addEventListener("pointerover", warmTab);
      nav.addEventListener("focusin", warmTab);
    }

    window.addEventListener("message", function (event) {
      if (event.origin !== window.location.origin || !event.data || event.data.type !== "km-reader-mode") return;
      var active = Boolean(event.data.active);
      document.body.classList.toggle("km-immersive-reader", active);
      nav.setAttribute("aria-hidden", active ? "true" : "false");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();

