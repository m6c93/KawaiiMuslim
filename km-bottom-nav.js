(function(){
  if(window.KMCompanion || document.querySelector('script[src*="/km-companion.js"]'))return;
  const add=()=>{const s=document.createElement('script');s.src='/km-companion.js?v=2';document.head.append(s);};
  if(window.KMActivityProgress){add();return;}
  const profile=document.createElement('script');profile.src='/km-activity-progress.js?v=1';profile.onload=add;document.head.append(profile);
})();
(function () {
  "use strict";
  if (!window.KMActivityProgress) { const progress=document.createElement("script"); progress.src="/km-activity-progress.js?v=1"; document.head.appendChild(progress); }
  var discoveryScript=document.createElement("script");discoveryScript.src="/km-discovery.js?v=discovery-1412";document.head.appendChild(discoveryScript);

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

  // Keep the five destinations visible while web fonts load, including offline.
  const navIcons = {
    home:'<path d="m3 10 9-7 9 7v10H15v-6H9v6H3z"/>',
    menu_book:'<path d="M12 6C9 4 5 4 2.5 5v14c3-1 6.5-1 9.5 1 3-2 6.5-2 9.5-1V5C19 4 15 4 12 6Zm0 0v14"/>',
    brush:'<path d="m9 13 9.6-9.6c1.4-1.4 3.4.4 2.1 2.1L13 16zM12.5 17c0 3-2.6 4.6-7.9 3.4 2-.8 1.4-2.2 2-3.4.9-2 3.4-2.8 5.9 0Z"/>',
    prayer_times:'<path d="M18.5 15.4A8 8 0 0 1 9 4.5a8.6 8.6 0 1 0 9.5 10.9Z"/><path d="m17 3 .7 2.3L20 6l-2.3.7L17 9l-.7-2.3L14 6l2.3-.7z"/>',
    apps:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'
  };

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
      return '<a href="' + preserveDiscoveryMode(item.href) + '" data-km-nav-index="' + index + '"' + current + '><span class="material-symbols-rounded" aria-hidden="true"><svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + navIcons[item.icon] + '</svg></span><span>' + item.label + '</span></a>';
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
      guestActions.innerHTML = '<div class="km-guest-actions-inner"><span class="km-guest-brand">Kawaii Muslim World</span><a class="km-guest-login" href="/Connexion.dc.html">Se connecter</a><a class="km-guest-signup km-trial-link" href="/Inscription.dc.html?essai=1#signupForm" aria-label="7 jours gratuits si éligible. Découvrir l’offre famille"><b>7 jours gratuits</b><small>Découvrir →</small></a></div>';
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

