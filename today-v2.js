(function () {
  "use strict";

  var loading = document.getElementById("todayLoading");
  var profileName = document.getElementById("todayProfileName");
  var welcomeName = document.getElementById("todayWelcomeName");
  var avatar = document.getElementById("todayAvatar");
  var dateLabel = document.getElementById("todayDate");
  var prayerCard = document.getElementById("prayerCard");
  var prayerEyebrow = document.getElementById("prayerEyebrow");
  var prayerTitle = document.getElementById("prayerTitle");
  var prayerCityButton = document.getElementById("prayerCityButton");
  var prayerCityLabel = document.getElementById("prayerCityLabel");
  var prayerCityForm = document.getElementById("prayerCityForm");
  var prayerCityInput = document.getElementById("prayerCityInput");
  var prayerCityCancel = document.getElementById("prayerCityCancel");
  var prayerCitySubmit = document.getElementById("prayerCitySubmit");
  var prayerCitySuggestions = document.getElementById("prayerCitySuggestions");
  var prayerCitySearchStatus = document.getElementById("prayerCitySearchStatus");
  var prayerCityWorld = document.getElementById("prayerCityWorld");
  var prayerCityHelp = document.getElementById("prayerCityHelp");
  var prayerCityAttribution = document.getElementById("prayerCityAttribution");
  var prayerSource = document.getElementById("prayerSource");
  var prayerCalendar = document.getElementById("prayerCalendar");
  var prayerSchedule = document.getElementById("prayerSchedule");
  var prayerDate = document.getElementById("prayerDate");
  var prayerLocateButton = document.getElementById("prayerLocateButton");
  var prayerApproxButton = document.getElementById("prayerApproxButton");
  var prayerRetryButton = document.getElementById("prayerRetryButton");
  var prayerStatus = document.getElementById("prayerStatus");
  var prayerCountdown = document.getElementById("prayerCountdown");
  var prayerDone = document.getElementById("prayerDone");
  var prayerReward = document.getElementById("prayerReward");
  var prayerBoard = document.getElementById("prayerBoard");
  var prayerDock = document.getElementById("prayerDock");
  var prayerHouse = document.getElementById("prayerHouse");
  var prayerHouseBoard = document.getElementById("prayerHouseBoard");
  var prayerHouseCity = document.getElementById("prayerHouseCity");
  var prayerExpand = document.getElementById("prayerExpand");
  var prayerMimi = document.getElementById("prayerMimi");
  var prayerSound = document.getElementById("prayerSound");
  var prayerHouseSound = document.getElementById("prayerHouseSound");
  var soundKey = "km-prayer-reminders:v1";
  var reminderKey = "km-prayer-announced:v1";
  var reminderEnabled = prayerPreference(soundKey) === "1";
  var lastReminder = "";
  var prayerNoteRow = document.getElementById("prayerNoteRow");
  var prayerHint = document.getElementById("prayerHint");
  var prayerMore = document.getElementById("prayerMore");
  var prayerSpoken = document.getElementById("prayerSpoken");
  var prayerDay = null;
  var paintMimiSpeech;
  var prayerTomorrow = null;
  var prayerMethod = document.getElementById("prayerMethod");
  var prayerMessage = "";
  var prayerClips = [];
  var prayerVoiceRequest = 0;
  var prayerSpeech = null;
  var prayerOpener = null;
  var closeAfterCity = false;
  var activeChildId = "";
  var activeProfileKey = "family";
  var currentPrayer = null;
  var prayerRefreshTimer = 0;
  var prayerLocationTimer = 0;
  var prayerRequestId = 0;
  var prayerController = null;
  var prayerLocation = null;
  var prayerPending = false;
  var prayerEstimatePending = false;
  var prayerInitialized = false;
  var prayerStarted = false;
  var prayerAutomatic = false;
  var prayerEditing = false;
  var prayerLastLocated = 0;
  var prayerLastRequest = 0;
  var prayerCitySearchTimer = 0;
  var prayerCitySearchController = null;
  var prayerCitySearchId = 0;
  var prayerCityScope = "fr";
  var prayerCitySelection = null;
  var prayerCityChoices = [];
  var prayerSectionActive = !window.frameElement || window.frameElement.getAttribute("aria-hidden") !== "true";
  var prayerNames = { Fajr: "Fajr", Dhuhr: "Dhohr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Icha" };

  function setDate() {
    if (!dateLabel) return;
    var formatted = new Intl.DateTimeFormat("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long"
    }).format(new Date());
    dateLabel.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }

  function setProfile(name, avatarValue) {
    var safeName = name || "Maman";
    if (profileName) profileName.textContent = safeName;
    if (welcomeName) welcomeName.textContent = safeName;
    if (avatar) avatar.textContent = avatarValue || safeName.charAt(0).toLowerCase();
  }

  var latestBook = null;
  function renderRecent() {
    var panel = document.getElementById("recentSection");
    if (!panel || !window.KMActivityProgress) return;
    var recent = KMActivityProgress.recent();
    if (latestBook && (!recent || latestBook.time > recent.time)) recent = latestBook;
    panel.hidden = !recent;
    if (!recent) return;
    var link = document.getElementById("recentActivity");
    link.href = recent.href;
    link.querySelector("strong").textContent = recent.title;
  }
  async function restoreRecent(childId) {
    renderRecent();
    if (!childId || !window.KMActivityProgress) return;
    try {
      var rows = await KMAuth.listReadingProgress(childId);
      if (activeChildId !== childId) return;
      // Only built-in readers have a persistent URL derived from their database slug.
      var slugs = ['tawakkul','vers-allah','invocations-aya-ali','miracles-du-coran','aliments-dans-le-coran','animaux-du-coran','aya-armure-de-lumiere','bubble-tea-time-hijabi','hijabi-girls','exploration-espace'];
      var book = rows.find(row => row.child_profile_id === childId && slugs.includes(row.book_slug) && Number.isFinite(Date.parse(row.last_read_at)));
      latestBook = book ? {title:book.book_title || book.book_slug,href:'/books/'+book.book_slug+'.html',time:Date.parse(book.last_read_at)} : null;
      renderRecent();
    } catch { /* The most recent activity on this device stays available offline. */ }
  }
  window.addEventListener('storage',renderRecent);
  window.addEventListener('pageshow',renderRecent);
  document.addEventListener('km-app-active',()=>restoreRecent(isLocalPreview() ? null : activeChildId));

  function prayerStorageKey() {
    return "km-prayer-city:" + activeProfileKey;
  }

  function prayerPreference(key, value) {
    try {
      if (value !== undefined) localStorage.setItem(key, value);
      return localStorage.getItem(key) || "";
    } catch (error) { return ""; }
  }

  function prayerMode(value) {
    var deviceMode = prayerPreference("km-prayer-location-mode:v1", value);
    var profileMode = prayerPreference("km-prayer-mode:" + activeProfileKey, value);
    return deviceMode || profileMode;
  }

  function savedPrayerPlace() {
    try {
      var place = JSON.parse(prayerPreference("km-prayer-place:v1"));
      if (!place || place.version !== 1 || place.kind !== "manual" || typeof place.label !== "string"
          || !place.label.trim() || place.label.length > 200 || typeof place.city !== "string") return null;
      if (place.latitude !== undefined || place.longitude !== undefined) {
        if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)
            || Math.abs(place.latitude) > 90 || Math.abs(place.longitude) > 180) return null;
      }
      return place;
    } catch (error) { return null; }
  }

  function savePrayerPlace(place) {
    // Only a deliberately chosen city is remembered. Device GPS is never saved.
    var saved = Object.assign({ version: 1 }, place);
    delete saved.calculated;
    prayerPreference("km-prayer-place:v1", JSON.stringify(saved));
    prayerPreference(prayerStorageKey(), place.label);
    prayerMode("manual");
  }

  function cancelCitySearch() {
    clearTimeout(prayerCitySearchTimer);
    if (prayerCitySearchController) prayerCitySearchController.abort();
    prayerCitySearchController = null;
    prayerCitySearchId++;
    prayerCityChoices = [];
    if (prayerCitySuggestions) { prayerCitySuggestions.textContent = ""; prayerCitySuggestions.hidden = true; }
    if (prayerCitySearchStatus) prayerCitySearchStatus.textContent = "";
    if (prayerCityAttribution) prayerCityAttribution.hidden = true;
    if (prayerCityInput) prayerCityInput.setAttribute("aria-busy", "false");
  }

  function updateCityScope() {
    if (prayerCityWorld) prayerCityWorld.textContent = prayerCityScope === "fr" ? "Autres pays" : "Chercher en France";
    if (prayerCityHelp) prayerCityHelp.textContent = prayerCityScope === "fr"
      ? "Villes de France · accents et tirets facultatifs."
      : "Villes du monde · ajoute le pays si nécessaire.";
  }

  function usePrayerPlace(place) {
    // Catalogue choices are confirmed places. Free text must resolve before it
    // can replace the last saved city, including when suggestions are offline.
    if (Number.isFinite(place.latitude) && Number.isFinite(place.longitude)) savePrayerPlace(place);
    prayerAutomatic = false;
    prayerEditing = false;
    prayerStarted = true;
    setCityEditor(false);
    loadPrayerTimes(place);
  }

  function choosePrayerCity(choice) {
    prayerCitySelection = {
      kind: "manual", city: choice.label, label: choice.label,
      latitude: choice.latitude, longitude: choice.longitude, cityId: choice.id
    };
    prayerCityInput.value = choice.label;
    usePrayerPlace(prayerCitySelection);
  }

  async function searchPrayerCities() {
    cancelCitySearch();
    var query = prayerCityInput.value.trim();
    if (query.length < 3) {
      if (prayerCitySearchStatus) prayerCitySearchStatus.textContent = "Écris au moins 3 lettres ou un code postal.";
      return [];
    }
    var requestId = prayerCitySearchId;
    var controller = new AbortController();
    prayerCitySearchController = controller;
    prayerCityInput.setAttribute("aria-busy", "true");
    if (prayerCitySearchStatus) prayerCitySearchStatus.textContent = "Recherche des villes…";
    var timeout = setTimeout(function () { controller.abort(); }, 8000);
    try {
      var response = await fetch("/api/prayer-cities", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ query: query, scope: prayerCityScope }), signal: controller.signal
      });
      var data = await response.json();
      if (requestId !== prayerCitySearchId || prayerCityForm.hidden || prayerCityInput.value.trim() !== query) return null;
      if (!response.ok || !data || !Array.isArray(data.results)) throw new Error("search_unavailable");
      var choices = data.results.filter(function (choice) {
        return choice && typeof choice.id === "string" && choice.id.length <= 100
          && typeof choice.label === "string" && choice.label.trim() && choice.label.length <= 200
          && Number.isFinite(choice.latitude) && Number.isFinite(choice.longitude)
          && Math.abs(choice.latitude) <= 90 && Math.abs(choice.longitude) <= 180;
      }).slice(0, 6);
      prayerCityChoices = choices;
      choices.forEach(function (choice, index) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "prayer-city-option";
        button.textContent = choice.label;
        button.addEventListener("click", function () { choosePrayerCity(choice); });
        button.addEventListener("keydown", function (event) {
          if (event.key === "Escape") { cancelCitySearch(); prayerCityInput.focus(); }
          else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            var next = index + (event.key === "ArrowDown" ? 1 : -1);
            if (next < 0) prayerCityInput.focus();
            else if (prayerCitySuggestions.children[next]) prayerCitySuggestions.children[next].focus();
          }
        });
        prayerCitySuggestions.appendChild(button);
      });
      prayerCitySuggestions.hidden = !choices.length;
      if (prayerCitySearchStatus) prayerCitySearchStatus.textContent = choices.length
        ? "Appuie sur ta ville pour afficher les horaires."
        : "Aucune proposition. Essaie le code postal, précise le pays ou utilise « Autres pays ».";
      if (prayerCityAttribution) prayerCityAttribution.hidden = !choices.length;
      return choices;
    } catch (error) {
      if (requestId !== prayerCitySearchId) return null;
      if (prayerCitySearchStatus) prayerCitySearchStatus.textContent = "Les suggestions ne sont pas disponibles. Tu peux saisir la ville et son pays, puis appuyer sur « Afficher ».";
      return [];
    } finally {
      clearTimeout(timeout);
      if (requestId === prayerCitySearchId) {
        prayerCitySearchController = null;
        prayerCityInput.setAttribute("aria-busy", "false");
      }
    }
  }

  function prayerCompletionKey(prayer, profileKey) {
    return "km-prayer-done:" + (profileKey || activeProfileKey) + ":" + prayer.date + ":" + prayer.key;
  }

  function setCityEditor(open, focus) {
    if (!prayerCityForm) return;
    prayerCityForm.hidden = !open;
    if (prayerHouseCity) prayerHouseCity.setAttribute("aria-expanded", String(open));
    prayerCityButton.setAttribute("aria-expanded", String(open));
    if (open) {
      var savedPlace = savedPrayerPlace();
      if (focus || !prayerCityInput.value) {
        prayerCityInput.value = savedPlace ? savedPlace.label : prayerPreference(prayerStorageKey());
        prayerCitySelection = savedPlace;
      }
      updateCityScope();
      if (focus) setTimeout(function () { prayerCityInput.focus(); }, 20);
    } else cancelCitySearch();
  }

  function setLocateBusy(busy) {
    if (!prayerLocateButton) return;
    prayerLocateButton.disabled = busy;
    prayerLocateButton.textContent = busy ? "Localisation…" : "Me localiser";
    prayerLocateButton.setAttribute("aria-busy", String(busy));
  }

  function setApproxBusy(busy) {
    if (!prayerApproxButton) return;
    prayerApproxButton.disabled = busy;
    prayerApproxButton.textContent = busy ? "Recherche de la ville…" : "Estimer ma ville";
    prayerApproxButton.setAttribute("aria-busy", String(busy));
  }

  function cancelPrayerRequest() {
    cancelCitySearch();
    clearTimeout(prayerRefreshTimer);
    clearTimeout(prayerLocationTimer);
    if (prayerController) prayerController.abort();
    prayerController = null;
    prayerPending = false;
    prayerEstimatePending = false;
    setLocateBusy(false);
    setApproxBusy(false);
    return ++prayerRequestId;
  }

  function resetPrayer(message, label) {
    currentPrayer = null;
    prayerDay = null;
    delete prayerCard.dataset.sky;
    delete prayerCard.dataset.mat;
    updateReminderButtons();
    if (paintMimiSpeech) paintMimiSpeech();
    if (prayerTomorrow && prayerTomorrow.controller) prayerTomorrow.controller.abort();
    prayerTomorrow = null;
    stopPrayerVoice();
    prayerMessage = "";
    prayerMethod.hidden = true;
    // Keep the companion on the board when the timetable is loading or only a poster is available.
    prayerNoteRow.prepend(prayerMimi);
    prayerMimi.disabled = true;
    prayerMimi.setAttribute("aria-label", KMCompanion.read().name);
    prayerMimi.removeAttribute("title");
    prayerMore.hidden = true;
    prayerHint.textContent = message;
    prayerDone.hidden = true;
    prayerReward.textContent = "";
    prayerCountdown.textContent = "";
    prayerStatus.textContent = "";
    if (prayerSource) { prayerSource.textContent = ""; prayerSource.hidden = true; }
    if (prayerCalendar) { prayerCalendar.textContent = ""; prayerCalendar.hidden = true; }
    if (prayerSchedule) { prayerSchedule.textContent = ""; prayerSchedule.hidden = true; }
    if (prayerDate) { prayerDate.textContent = ""; prayerDate.hidden = true; }
    if (prayerApproxButton) prayerApproxButton.hidden = true;
    if (prayerRetryButton) prayerRetryButton.hidden = true;
    prayerCard.classList.remove("is-completed");
    prayerEyebrow.textContent = "HORAIRES DE PRIÈRE";
    prayerTitle.textContent = message;
    setPrayerCityLabel(prayerLocation && label === prayerLocation.label ? prayerLocation : { label: label || "Choisir ma ville" });
  }

  function setPrayerCityLabel(place) {
    var fullLabel = place.label;
    var displayLabel = fullLabel;
    if (place.kind === "manual" && /^fr:[0-9A-Z]{5}$/i.test(place.cityId || "")) {
      var match = fullLabel.match(/^(.+?)\s+·\s+.+\s+\((\d{2,3}|2[AB])\),\s*France$/i);
      if (match && place.cityId.slice(3).toUpperCase().indexOf(match[2].toUpperCase()) === 0) {
        displayLabel = match[1] + " (" + match[2] + ")";
      }
    }
    prayerCityLabel.textContent = displayLabel;
    prayerHouseCity.textContent = displayLabel + " · Modifier";
    prayerCityLabel.title = fullLabel;
    prayerCityButton.title = fullLabel;
    prayerCityButton.setAttribute("aria-label", fullLabel + " — Modifier la ville");
  }

  function showPrayerDate(timeZone) {
    if (!prayerDate) return;
    var formatted = new Intl.DateTimeFormat("fr-FR", {
      timeZone: timeZone, weekday: "long", day: "numeric", month: "long"
    }).format(new Date());
    prayerDate.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    prayerDate.hidden = false;
  }

  function renderPrayerSchedule(schedule, active, next, companionSlot) {
    if (!prayerSchedule) return;
    if (!prayerSchedule.children.length) {
      schedule.forEach(function (item) {
        var slot = document.createElement("li");
        slot.className = "prayer-slot";
        var state = document.createElement("span");
        state.className = "prayer-sr";
        var name = document.createElement("span");
        name.className = "prayer-slot-name";
        name.textContent = item.name;
        var time = document.createElement("strong");
        time.className = "prayer-slot-time";
        slot.append(state, name, time);
        prayerSchedule.appendChild(slot);
      });
    }
    schedule.forEach(function (item, index) {
      var slot = prayerSchedule.children[index];
      slot.dataset.state = active && item.key === active.key ? "current" : next && item.key === next.key ? "next" : "other";
      slot.dataset.highlight = String(item === companionSlot);
      if (slot.dataset.state === "current") slot.setAttribute("aria-current", "time");
      else slot.removeAttribute("aria-current");
      slot.children[0].textContent = slot.dataset.state === "next" ? "Prochaine prière, " : "";
      slot.children[2].textContent = item.label;
      if (item === companionSlot && prayerMimi.parentNode !== slot) slot.appendChild(prayerMimi);
    });
    if (!companionSlot && prayerMimi.parentNode !== prayerNoteRow) prayerNoteRow.prepend(prayerMimi);
    prayerMimi.disabled = false;
    prayerSchedule.hidden = false;
  }

  function openPrayerHouse(opener) {
    if (!prayerHouse.open) {
      prayerOpener = opener;
      prayerHouseBoard.appendChild(prayerBoard);
      prayerHouse.showModal();
      document.getElementById("prayerClose").focus();
    }
  }

  function stopPrayerVoice() {
    prayerVoiceRequest++;
    if (window.KMPrayerVoice) window.KMPrayerVoice.stop();
    var speaking = prayerSpeech;
    prayerSpeech = null;
    if (speaking && window.speechSynthesis) window.speechSynthesis.cancel();
    prayerMimi.setAttribute("aria-pressed", "false");
    prayerSpoken.hidden = true;
  }

  function devicePrayerVoice() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      stopPrayerVoice();
      prayerSpoken.textContent = prayerMessage;
      prayerSpoken.hidden = false;
      return;
    }
    var voice = new window.SpeechSynthesisUtterance(prayerMessage);
    var french = window.speechSynthesis.getVoices().filter(function (v) { return /^fr(?:-|_)/i.test(v.lang); });
    voice.lang = "fr-FR";
    voice.voice = french.find(function (v) { return /Aurélie|Amélie|Audrey|Marie|Denise|Julie|Hortense/i.test(v.name); }) || french[0] || null;
    voice.rate = 0.94;
    voice.pitch = 1.12;
    prayerSpeech = voice;
    prayerMimi.setAttribute("aria-pressed", "true");
    voice.onend = function () { if (prayerSpeech === voice) stopPrayerVoice(); };
    voice.onerror = function () {
      if (prayerSpeech !== voice) return;
      stopPrayerVoice();
      prayerSpoken.textContent = prayerMessage;
      prayerSpoken.hidden = false;
    };
    window.speechSynthesis.speak(voice);
  }

  function listenToPrayer() {
    if (prayerMimi.getAttribute("aria-pressed") === "true") { stopPrayerVoice(); return; }
    if (!prayerMessage) return;
    var request = ++prayerVoiceRequest;
    prayerSpoken.hidden = true;
    prayerMimi.setAttribute("aria-pressed", "true");
    if (!window.KMPrayerVoice) { devicePrayerVoice(); return; }
    window.KMPrayerVoice.play(prayerClips, stopPrayerVoice).catch(function () {
      if (request === prayerVoiceRequest) devicePrayerVoice();
    });
  }

  function updateReminderButtons() {
    var title = (reminderEnabled ? "Désactiver" : "Activer") + " les rappels vocaux";
    [prayerSound, prayerHouseSound].forEach(function (button) {
      if (!button) return;
      button.hidden = !prayerDay;
      button.setAttribute("aria-pressed", String(reminderEnabled));
      button.title = title + " sur l’accueil";
    });
    if (prayerHouseSound) prayerHouseSound.textContent = title;
  }

  function togglePrayerReminders() {
    reminderEnabled = !reminderEnabled;
    prayerPreference(soundKey, reminderEnabled ? "1" : "0");
    updateReminderButtons();
    stopPrayerVoice();
    // Let the family hear the current announcement and unlock audio on mobile.
    if (reminderEnabled && prayerDay) {
      if (prayerDay.reminder) rememberAnnouncement(prayerDay.reminder);
      listenToPrayer();
    }
  }

  function rememberAnnouncement(id) {
    lastReminder = id;
    prayerPreference(reminderKey, id);
  }

  function announcePrayer(id) {
    if (!id || !reminderEnabled || !prayerVisible() || prayerEditing ||
        id === lastReminder || id === prayerPreference(reminderKey)) return;
    rememberAnnouncement(id);
    stopPrayerVoice();
    listenToPrayer();
  }

  function unlockReminders() {
    if (reminderEnabled && prayerVisible() && window.KMPrayerVoice && window.KMPrayerVoice.unlock) {
      window.KMPrayerVoice.unlock().catch(function () { /* Tap Mimi to replay. */ });
    }
  }

  function clockClips(label) {
    var parts = label.split(":").map(Number);
    return parts[1] === 0 ? ["hour-" + parts[0]] : ["hour-" + parts[0], "minute-" + parts[1]];
  }

  function updatePrayerHint(clock, active, next) {
    var elapsed = active ? clock.minutes - active.minutes : Infinity;
    var recent = elapsed >= 0 && elapsed <= 10;
    var hint, spoken;
    var todayCalculated = Boolean(prayerLocation && prayerLocation.calculated);
    var hintCalculated = todayCalculated;
    if (next) {
      var minutes = next.minutes - clock.minutes;
      prayerClips = ["next-" + next.key].concat(minutes <= 10 ? ["in-" + minutes, "prepare"] : clockClips(next.label));
      hint = minutes <= 60 ? next.name + " dans " + minutes + " min" : "Prochaine prière · " + next.name + " à " + next.label;
      spoken = minutes <= 60
        ? "La prochaine prière, c’est " + next.name + ", dans " + minutes + (minutes === 1 ? " minute." : " minutes.")
        : "La prochaine prière, c’est " + next.name + ", à " + next.label.replace(":", " heures ") + ".";
      if (minutes <= 10) spoken += " On prépare le tapis ensemble ?";
    } else {
      var tomorrow = prayerTomorrow && prayerTomorrow.place === prayerLocation ? prayerTomorrow : null;
      var fajr = tomorrow && tomorrow.time;
      if (fajr) hintCalculated = tomorrow.calculated;
      prayerClips = ["tomorrow"].concat(fajr ? clockClips(fajr) : []);
      hint = "Demain · Fajr" + (fajr ? " à " + fajr : "");
      spoken = "La prochaine prière, c’est Fajr, demain" + (fajr ? " à " + fajr.replace(":", " heures ") : "") + ".";
    }
    if (prayerDay.reminder) {
      var name = (/^[aeiou]/i.test(active.name) ? "d’" : "de ") + active.name;
      prayerClips = ["now-" + active.key, "prepare"];
      hint = "C’est l’heure " + name + " !";
      spoken = hint + " On prépare le tapis ensemble ?";
      hintCalculated = todayCalculated;
    } else if (recent && !(prayerDay.cue && prayerDay.cue.phase === "soon")) {
      prayerClips.unshift("now-" + active.key);
      hint = elapsed ? active.name + " a commencé il y a " + elapsed + " min" : "C’est l’heure de " + active.name;
      spoken = "C’est l’heure de " + active.name + ". " + spoken;
      hintCalculated = todayCalculated;
    }
    var attributedHint = hint + (hintCalculated ? " · Calcul MWL" : "");
    prayerHint.textContent = attributedHint;
    prayerMore.hidden = true;
    prayerMessage = spoken;
    prayerMimi.setAttribute("aria-label", "Écouter Aya · " + attributedHint);
    prayerMimi.title = "Écouter Aya";
  }

  function prayerVisible() {
    return prayerSectionActive && !document.hidden;
  }

  function timeParts(timeZone) {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date()).reduce(function (values, part) {
      values[part.type] = part.value;
      return values;
    }, {});
    return {
      date: parts.year + "-" + parts.month + "-" + parts.day,
      minutes: Number(parts.hour) * 60 + Number(parts.minute)
    };
  }

  function cleanPrayerTime(value) {
    var match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
    return match && Number(match[1]) < 24 && Number(match[2]) < 60 ? { label: match[1].padStart(2, "0") + ":" + match[2], minutes: Number(match[1]) * 60 + Number(match[2]) } : null;
  }

  function markPrayerDone() {
    if (!currentPrayer) return;
    prayerDone.hidden = true;
    prayerReward.textContent = "Prière notée";
    prayerCard.classList.add("is-completed");
    if (prayerDay && prayerDay.cue && prayerDay.cue.phase === "now") {
      prayerDay.cue = null;
      if (paintMimiSpeech) paintMimiSpeech();
    }
  }

  function renderPrayerSource(data) {
    if (!prayerSource) return;
    var source = data.meta && data.meta.source;
    var sourceLinks = {
      "gmp-calendar": "https://www.grandemosqueedeparis.fr/horaire-des-prieres-paris",
      "aladhan-mwl": "https://aladhan.com/calculation-methods"
    };
    prayerSource.textContent = "";
    prayerSource.hidden = !source || !sourceLinks[source.id];
    if (prayerSource.hidden) return;
    var sourceLink = document.createElement("a");
    sourceLink.textContent = source.label;
    sourceLink.href = sourceLinks[source.id];
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    prayerSource.appendChild(sourceLink);
  }

  function renderOfficialPrayerCalendar(data, place, date) {
    resetPrayer("Horaires de la mosquée", place.label);
    prayerEyebrow.textContent = "GRANDE MOSQUÉE DE PARIS";
    setPrayerCityLabel(place);
    showPrayerDate("Europe/Paris");
    renderPrayerSource(data);
    var calendar = data.calendar;
    var valid = calendar && calendar.month === date.slice(0, 7)
      && typeof calendar.label === "string" && calendar.label.length <= 40
      && calendar.validFrom <= date && calendar.validUntil >= date
      && /^https:\/\/static\.wixstatic\.com\/media\/[a-zA-Z0-9_~.-]+\.(?:jpe?g|png|webp)$/.test(calendar.imageUrl || "");
    if (valid && prayerCalendar) {
      var link = document.createElement("a");
      link.href = calendar.imageUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", "Agrandir le calendrier officiel de " + calendar.label);
      var poster = document.createElement("img");
      poster.src = calendar.imageUrl;
      poster.alt = "Horaires de Paris et sa banlieue — Grande Mosquée de Paris — " + calendar.label;
      poster.loading = "lazy";
      poster.referrerPolicy = "no-referrer";
      poster.addEventListener("error", function () {
        if (!prayerCalendar.contains || prayerCalendar.contains(poster)) {
          prayerCalendar.hidden = true;
          prayerStatus.textContent = "Le calendrier ne s’affiche pas. Consulte les horaires sur le site de la mosquée ci-dessous.";
        }
      });
      link.appendChild(poster);
      prayerCalendar.appendChild(link);
      prayerCalendar.hidden = false;
      prayerStatus.textContent = "Calendrier officiel de " + calendar.label + ". Touche l’image pour l’agrandir.";
    } else {
      prayerStatus.textContent = "Le calendrier de ce mois n’est pas encore disponible dans l’application. Consulte les horaires actualisés sur le site de la mosquée.";
    }
    if (prayerSource && prayerSource.firstChild) prayerSource.firstChild.textContent = "Consulter les horaires de la Grande Mosquée de Paris ↗";
    prayerHint.textContent = "Horaires du mois · Grande Mosquée de Paris";
    prayerMore.hidden = false;
    prayerMethod.textContent = "Afficher les cinq horaires calculés (MWL)";
    prayerMethod.hidden = false;
    schedulePrayerRefresh();
  }

  function homePrayerCue(clock, active, next, place) {
    var now = clock.minutes * 60000;
    var current = active && prayerPreference(prayerCompletionKey({date:clock.date, key:active.key})) !== "1"
      ? {name:active.name, startsAt:active.minutes * 60000} : null;
    var upcoming = next && {name:next.name, startsAt:next.minutes * 60000};
    if (!upcoming && prayerTomorrow && prayerTomorrow.place === place) {
      var fajr = cleanPrayerTime(prayerTomorrow.time);
      if (fajr) upcoming = {name:prayerNames.Fajr, startsAt:(1440 + fajr.minutes) * 60000};
    }
    return MimiPrayerCue.at(now, current, upcoming, place.kind === "reference" ? place.label : "");
  }

  function renderPrayer(data, place) {
    clearTimeout(prayerRefreshTimer);
    var zone = data.meta && data.meta.timezone ? data.meta.timezone : Intl.DateTimeFormat().resolvedOptions().timeZone;
    var clock = timeParts(zone);
    var schedule = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].map(function (key) {
      var time = cleanPrayerTime(data.timings && data.timings[key]);
      return time && { key: key, name: prayerNames[key], label: time.label, minutes: time.minutes };
    }).filter(Boolean);
    // Keep the five columns in prayer order while locating the nearest displayed clock time.
    var byTime = schedule.slice().sort(function (left, right) { return left.minutes - right.minutes; });
    var started = byTime.filter(function (item) { return item.minutes <= clock.minutes; });
    var next = byTime.find(function (item) { return item.minutes > clock.minutes; });
    var active = started[started.length - 1] || null;
    currentPrayer = active ? { key: active.key, name: active.name, date: clock.date } : null;

    if (place.calculated && data.meta && data.meta.source && data.meta.source.id === "gmp-calendar") delete place.calculated;
    prayerMethod.hidden = !place.calculated;
    if (place.calculated) prayerMethod.textContent = "Revenir au calendrier de la mosquée";
    var cue = homePrayerCue(clock, active, next, place);
    var starting = cue && cue.phase === "now" && active && active.minutes === clock.minutes;
    var reminder = starting ? clock.date + ":" + active.key : "";
    var preparing = cue && cue.phase === "soon";
    prayerDay = { data: data, place: place, date: clock.date, cue: cue, reminder: reminder };
    // Before the first time of the local day it is still the night scene.
    prayerCard.dataset.sky = active ? active.key : "Isha";
    if (starting || preparing) prayerCard.dataset.mat = "open";
    else delete prayerCard.dataset.mat;
    updateReminderButtons();
    if (paintMimiSpeech) paintMimiSpeech();
    setPrayerCityLabel(place);
    showPrayerDate(zone);
    renderPrayerSchedule(schedule, active, next, starting ? active : next);
    updatePrayerHint(clock, active, next);
    announcePrayer(reminder);
    if (!next) loadTomorrowFajr(place, clock.date);
    prayerStatus.textContent = "";
    renderPrayerSource(data);
    prayerReward.textContent = "";
    if (active) {
      prayerEyebrow.textContent = "PRIÈRE EN COURS";
      prayerTitle.textContent = active.name + " · " + active.label;
      prayerCountdown.textContent = next ? "Prochaine : " + next.name + " à " + next.label : "Dernière prière du jour";
      var alreadyDone = prayerPreference(prayerCompletionKey(currentPrayer)) === "1";
      prayerDone.hidden = !activeChildId || alreadyDone;
      if (alreadyDone) markPrayerDone();
    } else {
      prayerEyebrow.textContent = "PROCHAINE PRIÈRE";
      prayerTitle.textContent = next ? next.name + " · " + next.label : "Horaires indisponibles";
      prayerCountdown.textContent = "";
      prayerDone.hidden = true;
    }
    schedulePrayerRefresh();
  }

  function schedulePrayerRefresh() {
    clearTimeout(prayerRefreshTimer);
    if (!prayerVisible() || prayerEditing || !prayerLocation) return;
    prayerRefreshTimer = setTimeout(function () {
      if (!prayerVisible() || prayerEditing) return;
      var cached = prayerDay && prayerDay.place === prayerLocation && timeParts(prayerLocation.timeZone).date === prayerDay.date;
      if (cached) renderPrayer(prayerDay.data, prayerLocation);
      if (prayerAutomatic && Date.now() - prayerLastLocated >= 300000) locatePrayer(true);
      else if (!cached) loadPrayerTimes(prayerLocation);
    }, 60000 - Date.now() % 60000);
  }

  async function fetchPrayerDate(place, date, signal) {
    var query = { date: date };
    if (Number.isFinite(place.latitude) && Number.isFinite(place.longitude)) {
      query.latitude = place.latitude;
      query.longitude = place.longitude;
      if (/^fr:[0-9A-Z]{5}$/i.test(place.cityId || "")) query.cityId = place.cityId;
    } else query.city = place.city;
    if (place.calculated) query.method = "mwl";
    var response = await fetch("/api/prayer-times", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(query), signal: signal
    });
    var payload = await response.json();
    if (!response.ok || !payload || Number(payload.code) !== 200 || !payload.data) throw new Error(payload && payload.error || "timings_unavailable");
    var data = payload.data;
    if (!data.date || !data.date.gregorian || data.date.gregorian.date !== date.split("-").reverse().join("-")) throw new Error("date_mismatch");
    return data;
  }

  async function loadTomorrowFajr(place, today) {
    var date = new Date(Date.parse(today + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);
    if (prayerTomorrow && prayerTomorrow.date === date && prayerTomorrow.place === place &&
        (prayerTomorrow.controller || prayerTomorrow.time || Date.now() - prayerTomorrow.started < 900000)) return;
    var controller = new AbortController();
    var lookup = { date: date, place: place, started: Date.now(), controller: controller, time: "", calculated: false };
    prayerTomorrow = lookup;
    var timeout = setTimeout(function () { controller.abort(); }, 18000);
    try {
      var data = await fetchPrayerDate(place, date, controller.signal);
      if (prayerTomorrow !== lookup || !prayerDay || prayerDay.date !== today || place !== prayerLocation) return;
      var time = cleanPrayerTime(data.timings && data.timings.Fajr);
      // Tomorrow can cross the mosque calendar's coverage even when today has
      // five verified times. As on the day itself, ask for a separately
      // attributed MWL time only when the official response is poster-only.
      // Do not change today's method or override an explicit mosque-only choice.
      if (!time && !place.officialOnly && !place.calculated &&
          data.presentation === "official-calendar" && data.meta &&
          data.meta.timezone === place.timeZone && data.meta.source &&
          data.meta.source.id === "gmp-calendar" && timeParts(place.timeZone).date === today) {
        data = await fetchPrayerDate(Object.assign({}, place, { calculated: true }), date, controller.signal);
        if (!data.meta || !data.meta.source || data.meta.source.id !== "aladhan-mwl") return;
        time = cleanPrayerTime(data.timings && data.timings.Fajr);
      }
      if (prayerTomorrow !== lookup || !prayerDay || prayerDay.date !== today || place !== prayerLocation) return;
      var source = data.meta && data.meta.source;
      if (time && data.meta && data.meta.timezone === place.timeZone && timeParts(place.timeZone).date === today &&
          !(place.officialOnly && (!source || source.id !== "gmp-calendar"))) {
        lookup.time = time.label;
        lookup.calculated = source ? source.id === "aladhan-mwl" : Boolean(place.calculated);
        renderPrayer(prayerDay.data, place);
      }
    } catch { /* The five times for today remain available. */ }
    finally { clearTimeout(timeout); lookup.controller = null; }
  }

  async function loadPrayerTimes(place) {
    var requestId = cancelPrayerRequest();
    prayerLocation = place;
    prayerPending = true;
    prayerLastRequest = Date.now();
    if (!prayerDay || prayerDay.place !== place || prayerDay.date !== timeParts(place.timeZone).date) resetPrayer("Chargement…", place.label);
    var controller = new AbortController();
    prayerController = controller;
    var timeout = setTimeout(function () { controller.abort(); }, 18000);
    try {
      var date = timeParts(place.timeZone).date;
      var data;
      // The selected place can have a different calendar day from the device.
      for (var attempt = 0; attempt < 2; attempt++) {
        data = await fetchPrayerDate(place, date, controller.signal);
        if (requestId !== prayerRequestId) return;
        var localDate = timeParts(data.meta && data.meta.timezone).date;
        if (localDate === date) break;
        if (attempt === 1) throw new Error("date_mismatch");
        date = localDate;
      }
      if (data.presentation === "official-calendar" && data.meta && data.meta.timezone === "Europe/Paris"
          && data.meta.source && data.meta.source.id === "gmp-calendar") {
        place.timeZone = "Europe/Paris";
        if (place.kind === "manual") savePrayerPlace(place);
        renderOfficialPrayerCalendar(data, place, date);
        if (closeAfterCity && prayerHouse.open && !prayerEditing) prayerHouse.close();
        if (place.officialOnly || place.calculated) return;
        // A poster has no machine-readable times. Keep it available while loading
        // a separately attributed MWL schedule for the compact board.
        try {
          var alternative = await fetchPrayerDate(Object.assign({}, place, { calculated: true }), date, controller.signal);
          if (requestId !== prayerRequestId || timeParts("Europe/Paris").date !== date) return;
          if (!alternative.meta || alternative.meta.timezone !== "Europe/Paris" ||
              !alternative.meta.source || alternative.meta.source.id !== "aladhan-mwl" ||
              !Object.keys(prayerNames).every(function (key) { return cleanPrayerTime(alternative.timings && alternative.timings[key]); })) return;
          data = alternative;
          place.calculated = true;
          if (prayerCalendar) prayerCalendar.hidden = true;
        } catch { return; }
      }
      if (!["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].every(function (key) { return cleanPrayerTime(data.timings && data.timings[key]); })) throw new Error("invalid_timings");
      place.timeZone = data.meta && data.meta.timezone;
      if (place.kind === "manual") savePrayerPlace(place);
      renderPrayer(data, place);
      if (closeAfterCity && prayerHouse.open && !prayerEditing) prayerHouse.close();
    } catch (error) {
      if (requestId !== prayerRequestId) return;
      resetPrayer("Horaires indisponibles", place.label);
      prayerMore.hidden = false;
      prayerStatus.textContent = error.message === "location_not_found"
        ? "Cette ville n’a pas été trouvée. Précise son nom et son pays, puis appuie sur « Afficher »."
        : error.message === "location_ambiguous"
          ? "Plusieurs villes portent ce nom. Choisis la bonne commune dans la liste, avec son département."
        : controller.signal.aborted || error.message === "timings_timeout"
          ? "Le chargement des horaires a pris trop de temps. Appuie sur « Réessayer »."
          : "Le service des horaires est momentanément indisponible. Appuie sur « Réessayer » dans un instant.";
      if (prayerRetryButton) prayerRetryButton.hidden = error.message === "location_ambiguous";
      setCityEditor(true, false);
      if (error.message === "location_ambiguous") {
        prayerTitle.textContent = "Choisis ta ville";
        prayerEditing = true;
        prayerCitySelection = null;
        prayerCityScope = "fr";
        prayerCityInput.value = place.city || place.label;
        updateCityScope();
        searchPrayerCities();
      }
    } finally {
      clearTimeout(timeout);
      if (requestId === prayerRequestId) {
        prayerPending = false;
        prayerController = null;
      }
    }
  }

  function locatePrayer(background) {
    var previous = background === true && prayerDay && prayerLocation && timeParts(prayerLocation.timeZone).date === prayerDay.date ? prayerLocation : null;
    var requestId = cancelPrayerRequest();
    prayerEditing = false;
    setCityEditor(false);
    prayerStarted = true;
    prayerPending = true;
    prayerAutomatic = false;
    prayerLocation = previous;
    prayerLastRequest = Date.now();
    if (!previous) resetPrayer("Recherche de ta position…", "Ma position");
    setLocateBusy(true);
    if (!previous) prayerStatus.textContent = "Autorise la localisation pour afficher les horaires près de toi, ou choisis ta ville.";

    function fail(error) {
      if (requestId !== prayerRequestId) return;
      cancelPrayerRequest();
      if (previous && prayerDay && timeParts(previous.timeZone).date === prayerDay.date) {
        prayerAutomatic = false;
        renderPrayer(prayerDay.data, previous);
        return;
      }
      prayerMode(prayerPreference(prayerStorageKey()) ? "manual" : "off");
      resetPrayer("Choisis ta ville");
      prayerMore.hidden = false;
      var code = Number(error && error.code);
      var reason = error && error.reason;
      if (code === 1) {
        prayerStatus.textContent = "Localisation refusée. Autorise-la dans les réglages de l’appareil ou saisis ta ville.";
      } else {
        var message = reason === "unsupported" ? "La localisation GPS n’est pas disponible dans cet écran."
          : reason === "prompt_wait_timeout" ? "La demande de localisation n’a pas reçu de réponse. Si une autorisation apparaît, accepte-la puis réessaie."
          : code === 3 ? "Le téléphone a mis trop de temps à trouver sa position."
          : code === 2 ? "Le téléphone n’a pas pu fournir sa position."
          : "La position n’a pas pu être obtenue.";
        prayerStatus.textContent = message + " Tu peux aussi saisir ta ville ou demander une estimation par Internet.";
        if (prayerApproxButton) prayerApproxButton.hidden = false;
      }
      setCityEditor(true, false);
    }

    if (!navigator.geolocation || !navigator.geolocation.getCurrentPosition) { fail({ reason: "unsupported" }); return; }
    // Also bound time spent waiting for an ignored system permission prompt.
    prayerLocationTimer = setTimeout(function () { fail({ reason: "prompt_wait_timeout" }); }, 20000);
    try {
      navigator.geolocation.getCurrentPosition(function (position) {
        if (requestId !== prayerRequestId) return;
        var latitude = position.coords && position.coords.latitude;
        var longitude = position.coords && position.coords.longitude;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) { fail({ reason: "invalid_position" }); return; }
        clearTimeout(prayerLocationTimer);
        prayerAutomatic = true;
        prayerLastLocated = Date.now();
        prayerMode("auto");
        setCityEditor(false);
        // City-level precision is sufficient; coordinates stay in memory only.
        var place = { kind: "auto", label: "Ma position", latitude: Number(latitude.toFixed(3)), longitude: Number(longitude.toFixed(3)) };
        if (previous && previous.latitude === place.latitude && previous.longitude === place.longitude) {
          cancelPrayerRequest();
          renderPrayer(prayerDay.data, previous);
        } else loadPrayerTimes(place);
      }, fail, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    } catch (error) { fail(error); }
  }

  async function estimatePrayerCity() {
    // This estimate is requested explicitly and must be confirmed before use.
    var requestId = cancelPrayerRequest();
    prayerStarted = true;
    prayerAutomatic = false;
    prayerCitySelection = null;
    prayerLocation = null;
    prayerEditing = false;
    prayerPending = true;
    prayerEstimatePending = true;
    resetPrayer("Recherche de ta ville…");
    setCityEditor(true, false);
    if (prayerApproxButton) prayerApproxButton.hidden = false;
    setApproxBusy(true);
    prayerStatus.textContent = "Ta connexion Internet permet de proposer une ville approximative. Tu pourras la vérifier avant d’afficher les horaires.";
    var controller = new AbortController();
    prayerController = controller;
    var timeout = setTimeout(function () { controller.abort(); }, 8000);
    try {
      var response = await fetch("/api/prayer-city", { headers: { Accept: "application/json" }, credentials: "same-origin", cache: "no-store", signal: controller.signal });
      var data = await response.json();
      if (requestId !== prayerRequestId) return;
      if (!response.ok || !data || data.approximate !== true || typeof data.city !== "string"
          || !data.city.trim() || data.city.length > 80 || !/^[A-Z]{2}$/.test(data.countryCode || "")) throw new Error("city_unavailable");
      var country = data.countryCode;
      try { country = new Intl.DisplayNames(["fr"], { type: "region" }).of(data.countryCode) || country; } catch (error) { /* Keep the country code on older iPhones. */ }
      var suggestion = data.city.trim() + ", " + country;
      prayerCityInput.value = suggestion;
      prayerCitySelection = null;
      prayerCityScope = data.countryCode === "FR" || data.countryCode === "RE" ? "fr" : "world";
      updateCityScope();
      prayerTitle.textContent = "Confirme ta ville";
      prayerCityLabel.textContent = "Ville à confirmer";
      prayerStatus.textContent = "Ville estimée via ta connexion : " + suggestion + ". Vérifie-la, puis appuie sur « Afficher ».";
      prayerEditing = true;
    } catch (error) {
      if (requestId !== prayerRequestId) return;
      resetPrayer("Choisis ta ville");
      if (prayerApproxButton) prayerApproxButton.hidden = false;
      prayerStatus.textContent = "L’estimation n’a pas abouti. Indique ta ville et ton pays pour afficher les horaires.";
    } finally {
      clearTimeout(timeout);
      if (requestId === prayerRequestId) {
        prayerPending = false;
        prayerEstimatePending = false;
        prayerController = null;
        setApproxBusy(false);
      }
    }
  }

  function startPrayer() {
    prayerStarted = true;
    var mode = prayerMode();
    var savedPlace = savedPrayerPlace();
    var savedCity = prayerPreference(prayerStorageKey());
    if (savedPlace && mode !== "auto") {
      prayerAutomatic = false;
      prayerCitySelection = savedPlace;
      loadPrayerTimes(savedPlace);
    } else if (savedCity && mode !== "auto") {
      prayerAutomatic = false;
      var legacyPlace = { kind: "manual", city: savedCity, label: savedCity };
      loadPrayerTimes(legacyPlace);
    } else {
      // A labelled Paris timetable is useful immediately; GPS is always available on request.
      var selection = prayerRequestId;
      var showReference = function () {
        if (selection !== prayerRequestId || prayerEditing) return;
        loadPrayerTimes({ kind: "reference", label: "Paris", cityId: "fr:75056", latitude: 48.8566, longitude: 2.3522, timeZone: "Europe/Paris" });
      };
      if (mode === "auto" && navigator.geolocation && !navigator.permissions) { locatePrayer(); return; }
      if (mode === "off" || !navigator.permissions || !navigator.geolocation) { showReference(); return; }
      var permissionTimeout = setTimeout(showReference, 800);
      navigator.permissions.query({ name: "geolocation" }).then(function (permission) {
        clearTimeout(permissionTimeout);
        if (selection !== prayerRequestId || prayerEditing) return;
        if (permission.state === "granted" && prayerVisible()) locatePrayer();
        else showReference();
      }).catch(function () { clearTimeout(permissionTimeout); showReference(); });
    }
  }

  function resumePrayer() {
    if (!prayerInitialized || !prayerVisible() || prayerPending || prayerEditing) return;
    if (!prayerStarted) { startPrayer(); return; }
    if (prayerDay && prayerDay.place === prayerLocation && timeParts(prayerLocation.timeZone).date === prayerDay.date) {
      renderPrayer(prayerDay.data, prayerLocation);
      if (Date.now() - prayerLastRequest < 60000) return;
    } else if (!prayerDay && Date.now() - prayerLastRequest < 60000) {
      schedulePrayerRefresh();
      return;
    }
    if (prayerAutomatic) locatePrayer(true);
    else if (prayerLocation) loadPrayerTimes(prayerLocation);
  }

  function initPrayer() {
    if (!prayerCard) return;
    prayerInitialized = true;
    if (prayerVisible()) startPrayer();
  }

  window.addEventListener("storage", function (event) {
    if (event.key === soundKey || event.key === null) {
      reminderEnabled = prayerPreference(soundKey) === "1";
      if (!reminderEnabled) stopPrayerVoice();
      updateReminderButtons();
    }
    if (currentPrayer && event.key === prayerCompletionKey(currentPrayer) && prayerVisible()) resumePrayer();
  });
  window.addEventListener("pageshow", resumePrayer);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) clearTimeout(prayerRefreshTimer);
    else resumePrayer();
  });
  document.addEventListener("km-app-active", function () { prayerSectionActive = true; resumePrayer(); });
  document.addEventListener("km-app-inactive", function () { prayerSectionActive = false; clearTimeout(prayerRefreshTimer); });

  function reveal() {
    if (loading) loading.classList.add("is-hidden");
    if (paintMimiSpeech) paintMimiSpeech();
  }

  function isLocalPreview() {
    var localHost = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    return (localHost && new URLSearchParams(location.search).get("preview") === "1")
      || new URLSearchParams(location.search).get("guest") === "1";
  }

  function enableLocalPreviewLinks() {
    if (!isLocalPreview()) return;
    if (new URLSearchParams(location.search).get("guest") === "1") {
      const story = document.getElementById("storyShortcut");
      const mimi = document.getElementById("mon-mimi");
      if (story && mimi) {
        let last = 0;
        try { last = Number(window.KMActivityProgress?.storage?.getItem("story.mystere.last.v1")); } catch {}
        const resume = [1,2,3].includes(last);
        let latest;
        try { latest = window.KMActivityProgress?.storage?.getItem("story.latest.series.v1"); } catch {}
        const mystery = resume && (!latest || latest === "mystere");
        const source = window.KMApple || window.webkit?.messageHandlers?.kmShell ? "appli" : "accueil";
        story.href = "/applications/kawaii-muslim-story/?from=today&aya_source="+source+(mystery ? "" : "&serie=nuit");
        if (mystery) {
          story.querySelector("strong").textContent = "Reprendre l’enquête avec Aya";
          story.querySelector("img").src = "/applications/kawaii-muslim-story/mystere.webp";
        }
        story.querySelector("small").textContent = mystery ? "3 épisodes gratuits à lire ou à écouter" : "Invocation du coucher · 3 épisodes gratuits";
        story.querySelector("img").loading = "eager";
        mimi.before(story);
      }
    }
    document.querySelectorAll('a[href]').forEach(function (link) {
      var target = new URL(link.getAttribute('href'), location.href);
      if (target.origin !== location.origin) return;
      if(new URLSearchParams(location.search).get('guest') === '1') {
        target.searchParams.set('guest','1');
        if (/\/LivreColoriage\.dc\.html$/i.test(target.pathname)) target.searchParams.set('previewPages','4');
        if (/\/books\/tawakkul\.html$/i.test(target.pathname)) target.searchParams.set('previewPages','9');
      }
      else target.searchParams.set('preview', '1');
      link.href = target.href;
    });
  }

  async function loadProfile() {
    if (isLocalPreview()) {
      activeChildId = "preview-child";
      var guest = new URLSearchParams(location.search).get("guest") === "1";
      activeProfileKey = guest ? "guest" : "preview-child";
      setProfile(guest ? "Découverte" : "toto", guest ? "d" : "t");
      if (guest) {
        var greeting = document.getElementById("childWelcomeTitle");
        if (greeting) greeting.textContent = "Bienvenue dans ton monde";
      }
      renderRecent();
      reveal();
      initPrayer();
      return;
    }

    try {
      if (!window.KMAuth) {
        location.replace("Connexion.dc.html");
        return;
      }
      var context = await KMAuth.getContext();
      if (!context) {
        location.replace("Connexion.dc.html");
        return;
      }
      var active = KMAuth.validateActiveProfile(context);
      activeProfileKey = active.id || ("parent:" + context.user.id);
      activeChildId = active.type === "child" ? active.id : "";
      var name = active.name || (active.type === "child" ? "Mon enfant" : "Maman");
      setProfile(name, active.avatar || name.charAt(0).toLowerCase());
      restoreRecent(activeChildId);
      reveal();
      initPrayer();
    } catch (error) {
      location.replace("Connexion.dc.html");
    }
  }

  function editPrayerCity(event) {
    var wasPending = prayerPending;
    cancelPrayerRequest();
    prayerEditing = true;
    if (!prayerHouse.open) closeAfterCity = true;
    if (wasPending) resetPrayer("Choisis ta ville", prayerLocation && prayerLocation.label);
    openPrayerHouse(event.currentTarget);
    setCityEditor(true, true);
  }
  if (prayerCityButton) prayerCityButton.addEventListener("click", editPrayerCity);
  if (prayerHouseCity) prayerHouseCity.addEventListener("click", editPrayerCity);
  if (prayerExpand) prayerExpand.addEventListener("click", function () { openPrayerHouse(prayerExpand); });
  if (prayerMore) prayerMore.addEventListener("click", function () { openPrayerHouse(prayerMore); });
  if (prayerMethod) prayerMethod.addEventListener("click", function () {
    if (!prayerLocation) return;
    var returnToMosque = Boolean(prayerLocation.calculated);
    loadPrayerTimes(Object.assign({}, prayerLocation, { calculated: !returnToMosque, officialOnly: returnToMosque }));
  });
  if (prayerMimi) prayerMimi.addEventListener("click", listenToPrayer);
  if (prayerSound) prayerSound.addEventListener("click", togglePrayerReminders);
  if (prayerHouseSound) prayerHouseSound.addEventListener("click", togglePrayerReminders);
  document.addEventListener("click", unlockReminders, true);
  window.addEventListener("pagehide", stopPrayerVoice);
  if (prayerHouse) {
    document.getElementById("prayerClose").addEventListener("click", function () { prayerHouse.close(); });
    prayerHouse.addEventListener("close", function () {
      closeAfterCity = false;
      stopPrayerVoice();
      prayerDock.appendChild(prayerBoard);
      if (prayerEditing || !prayerCityForm.hidden) {
        setCityEditor(false);
        prayerEditing = false;
        if (prayerLocation && !prayerPending) {
          if (!prayerDay) loadPrayerTimes(prayerLocation);
          else resumePrayer();
        }
      }
      if (prayerOpener && !prayerOpener.hidden) prayerOpener.focus();
      else prayerExpand.focus();
    });
    document.addEventListener("km-app-inactive", function () {
      stopPrayerVoice();
      if (prayerHouse.open) prayerHouse.close();
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stopPrayerVoice(); });
  }
  if (prayerLocateButton) prayerLocateButton.addEventListener("click", locatePrayer);
  if (prayerApproxButton) prayerApproxButton.addEventListener("click", estimatePrayerCity);
  if (prayerRetryButton) prayerRetryButton.addEventListener("click", function () {
    if (!prayerLocation) return;
    prayerEditing = false;
    setCityEditor(false);
    loadPrayerTimes(prayerLocation);
  });
  if (prayerCityCancel) prayerCityCancel.addEventListener("click", function () {
    var wasPending = prayerPending;
    cancelPrayerRequest();
    prayerEditing = false;
    setCityEditor(false);
    if (closeAfterCity && prayerHouse.open) prayerHouse.close();
    if (prayerLocation) loadPrayerTimes(prayerLocation);
    else if (wasPending) resetPrayer("Choisis ta ville");
  });
  if (prayerCityInput) prayerCityInput.addEventListener("input", function () {
    if (prayerEstimatePending) {
      cancelPrayerRequest();
      resetPrayer("Choisis ta ville");
    }
    prayerEditing = true;
    prayerCitySelection = null;
    clearTimeout(prayerRefreshTimer);
    cancelCitySearch();
    if (prayerCityInput.value.trim().length >= 3) prayerCitySearchTimer = setTimeout(searchPrayerCities, 350);
  });
  if (prayerCityInput) prayerCityInput.addEventListener("keydown", function (event) {
    if (event.key === "Escape") cancelCitySearch();
    else if (event.key === "ArrowDown" && prayerCitySuggestions && prayerCitySuggestions.children[0]) {
      event.preventDefault();
      prayerCitySuggestions.children[0].focus();
    }
  });
  if (prayerCityWorld) prayerCityWorld.addEventListener("click", function () {
    prayerCityScope = prayerCityScope === "fr" ? "world" : "fr";
    prayerCitySelection = null;
    updateCityScope();
    searchPrayerCities();
  });
  if (prayerCityForm) prayerCityForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    var city = prayerCityInput.value.trim();
    if (!city) return;
    if (prayerCitySelection && prayerCitySelection.label === city) { usePrayerPlace(prayerCitySelection); return; }
    var matches = await searchPrayerCities();
    if (matches === null || prayerCityForm.hidden || city !== prayerCityInput.value.trim()) return;
    if (matches.length) {
      if (prayerCitySearchStatus) prayerCitySearchStatus.textContent = "Choisis ta ville dans la liste pour éviter de confondre deux communes.";
      return;
    }
    usePrayerPlace({ kind: "manual", city: city, label: city });
  });
  var mimiRewardScripts = new Map();
  function loadMimiRewardScript(name) {
    if (!mimiRewardScripts.has(name)) {
      var pending = new Promise(function (resolve, reject) {
        var script = document.createElement("script");
        var versions = {"mimi-care":"?v=gouter-lecture1","mimi-finishes":"?v=coran-dressing1","mimi-portrait":"?v=chambre-vivante1"};
        script.src = name === "km-family-access" ? "/km-family-access.js?v=fatiha1" :
          "/mon-mimi/" + name + ".js" + (versions[name] || "");
        script.async = false; // Preserve dependency order while fetching in parallel.
        script.onload = resolve;
        script.onerror = function () { script.remove(); reject(new Error("mimi_unavailable")); };
        document.head.appendChild(script);
      });
      mimiRewardScripts.set(name, pending.catch(function (error) { mimiRewardScripts.delete(name); throw error; }));
    }
    return mimiRewardScripts.get(name);
  }

  function initMimiPortraits() {
    var profile = window.KMActivityProgress;
    if (!profile || !profile.scope) return;
    var images = Array.from(document.querySelectorAll("img[data-mimi-portrait]"));
    var defaults = images.map(function (img) { return img.getAttribute("src"); });
    var prefix = "kmw.monmimi.profile:" + profile.scope + ":";
    var dressingKey = prefix + "kmw.monmimi.dressing.v1";
    var revision = 0, lastOutfit = "", lastKind = "";

    function reset() {
      var pet = KMCompanion.read();
      images.forEach(function (img, index) {
        var fallback=pet.key==="mimi"?defaults[index]:(img.dataset.mimiPortrait==="welcome"?pet.src:KMCompanion.src(pet.key,"calm"));
        if (img.getAttribute("src") !== fallback) img.src = fallback;
      });
      lastOutfit = "";
    }
    async function refresh() {
      var ticket = ++revision;
      function current() { return ticket === revision && profile.isCurrent(); }
      try {
        var raw = profile.isCurrent() && localStorage.getItem(dressingKey);
        if (!raw) { reset(); return; }
        var saved = JSON.parse(raw) || {};
        var kind=KMCompanion.id(saved.companion);
        if(lastKind!==kind){lastKind=kind;reset();}
        var sakura = (Array.isArray(saved.sakura) ? saved.sakura : []).filter(function (part) {
          return part === "scarf" || part === "crest";
        });
        await Promise.all([
          loadMimiRewardScript("mimi-progress").then(function () { return loadMimiRewardScript("mimi-state"); }),
          loadMimiRewardScript("mimi-finishes"), loadMimiRewardScript("mimi-portrait")
        ]);
        if (!current()) return;
        var legacy = MimiFinishes.initWardrobe(mimiStorage);
        var needsAccess = sakura.length > 0 || (!legacy && ["scarf","ribbons","satchel"].some(function (key) {
          return MimiFinishes.needsFamily(key, saved[key]);
        }));
        if (needsAccess) {
          await loadMimiRewardScript("km-family-access");
          await KMFamilyAccess.refresh();
          if (!current()) return;
        }
        var family = needsAccess && KMFamilyAccess.allowed();
        var style = MimiFinishes.resolveDressing(saved, getOnTimePrayerCount(), legacy || family);
        if (sakura.length && family) {
          sakura.forEach(function (part) { style[part] = MimiFinishes.sakuraId; });
        }
        var birdKeys = ["scarf","crest","plumage","satchel","ribbons","accessory"];
        style.companion=KMCompanion.id(saved.companion);
        var signature = KMCompanion.signature(style);
        if (signature === lastOutfit) return;
        if (style.companion==="mimi" && birdKeys.every(function (key) { return style[key] === MimiFinishes.groups[key].items[0][0]; })) {
          reset(); lastOutfit = signature; return;
        }
        var portraits = await Promise.all(images.map(async function (img) {
          var canvas = document.createElement("canvas");
          await MimiPortrait.paint(canvas, img.dataset.mimiPortrait, style, current);
          if (!current()) return;
          var thumb = document.createElement("canvas");
          thumb.width = thumb.height = 160;
          thumb.getContext("2d").drawImage(canvas, 0, 0, 160, 160);
          return thumb.toDataURL("image/png");
        }));
        if (!current()) return;
        images.forEach(function (img, i) { img.src = portraits[i]; });
        lastOutfit = signature;
      } catch (_) { if (current()) reset(); }
    }
    window.addEventListener("storage", function (event) {
      if (!event.key || event.key === dressingKey || event.key === "km-active-profile-v2" ||
          event.key.startsWith(prefix + "kmw.monmimi.prayer.v2.")) refresh();
    });
    window.addEventListener("pageshow", refresh);
    window.addEventListener("km-profile-selected", refresh);
    document.addEventListener("km-app-active", refresh);
    document.addEventListener("km-family-access", refresh);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    refresh();
  }

  function initMimiInvitation() {
    var message = document.getElementById("mimiTodayMessage");
    var fly = message && window.MimiFlyLink && MimiFlyLink.create("today");
    if (fly) document.getElementById("mon-mimi").append(fly);
    var profile = window.KMActivityProgress;
    if (!message || !profile || !profile.scope) return;
    var welcome = message.textContent;
    var prefix = "kmw.monmimi.profile:" + profile.scope + ":";
    var mealKey = prefix + "care.appetite.v1";
    var reviewKey = prefix + "care.recitation.v1";
    var sleepKey = prefix + "care.sleep.v1";
    var nameKey = prefix + "names.bird.v1";
    var visitLabel = document.getElementById("mimiVisitLabel");
    var requestLink = document.getElementById("mimiRequestLink");
    // Discovery mode can update the visit URL after this card first renders.
    var visitLink = visitLabel.closest("a");
    var portrait = document.querySelector(".mon-mimi-pet");
    var meters = document.getElementById("mimiHomeNeeds");
    var revision = 0;
    var careSpeech = {line:welcome, hash:"", action:"Ouvrir la chambre"};
    paintMimiSpeech = function () {
      var cue = profile.isCurrent() && prayerDay && prayerDay.cue;
      var line = cue ? cue.line : careSpeech.line;
      if (message.textContent !== line) message.textContent = line;
      requestLink.href = !cue && careSpeech.play ? fly.href : visitLink.href + (cue ? "#tapis" : careSpeech.hash);
      var action = cue ? "Ouvrir le tapis de prière" : careSpeech.action;
      requestLink.setAttribute("aria-label", line + " " + action);
      if (!cue && careSpeech.hash === "#fatiha" && prayerVisible() &&
          (!loading || loading.classList.contains("is-hidden"))) {
        KMCompanion.signalReading(portrait, careSpeech.lastReviewedAt);
      }
    };
    function speak(line, hash, action, lastReviewedAt) {
      careSpeech = {line:line, hash:hash, action:action, lastReviewedAt:lastReviewedAt};
      paintMimiSpeech();
    }
    function greet() {
      speak(welcome, "", "Ouvrir la chambre");
      meters.hidden = true;
    }
    function meter(id, value, low, label, action) {
      var bar = document.getElementById(id);
      bar.value = value;
      bar.classList.toggle("is-low", low);
      bar.setAttribute("aria-valuetext", label + ", " + value + " %");
      bar.parentNode.setAttribute("aria-label", action + " · " + label + ", " + value + " %");
    }
    async function refresh() {
      var ticket = ++revision;
      try {
        var petName = profile.isCurrent() && KMCompanion.read().name;
        visitLabel.textContent = "Voir " + (petName || "Mimi");
        // Reading the home card must not start a new pet’s care clock.
        if (!profile.isCurrent()) { greet(); return; }
        await loadMimiRewardScript("mimi-progress");
        await loadMimiRewardScript("mimi-state");
        await loadMimiRewardScript("mimi-care");
        if (ticket !== revision) return;
        if (!profile.isCurrent()) { greet(); return; }
        var needs = window.MimiCare.peekState();
        meter("mimiHomeBelly", needs.fullness, needs.bellyLow, needs.hungerLabel, "Choisir un fruit");
        meter("mimiHomeQuran", needs.review, needs.wantsQuran, needs.reviewLabel, "Lire le Coran");
        meters.hidden = false;
        if (localStorage.getItem(sleepKey) === "1") {
          speak("Zzz… Je dors sur mon coussin.", "#dodo", "Voir son coussin");
          return;
        }
        var request = window.MimiCare.needRequest(needs);
        if (request) {
          var destinations = {review:"#fatiha", snack:"#gouter", sleep:"#dodo"};
          speak(request.line, destinations[request.to], request.action, needs.lastReviewedAt);
          return;
        }
        if (fly) {
          careSpeech = {line:"On joue à Mimi Fly ensemble ?", play:true, action:"Jouer à Mimi Fly"};
          paintMimiSpeech();
        } else speak("On joue aux bulles ensemble ?", "#bulles", "Jouer aux bulles");
      } catch {
        if (ticket === revision) greet();
      }
    }
    if (portrait && window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) paintMimiSpeech();
      }).observe(portrait);
    }
    requestLink.addEventListener("click", paintMimiSpeech);
    refresh();
    window.setInterval(function () { if (!document.hidden) refresh(); }, 60000);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("km-app-active", refresh);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    window.addEventListener("storage", function (event) {
      if (!event.key || event.key === mealKey || event.key === reviewKey || event.key === prefix + "review.bookmark.v1.1" || event.key === sleepKey || event.key === prefix + "care.last-wake.v1" || event.key === nameKey || event.key === prefix+"kmw.monmimi.dressing.v1") refresh();
    });
  }

  async function creditNewMimiPrayer(note, place, profileKey) {
    if (!place || !window.KMActivityProgress || !prayerDay || prayerDay.place !== place) return;
    var profile = window.KMActivityProgress;
    var scope = profileKey === "guest" ? "guest" : "child:" + profileKey;
    var clicked = performance.now();
    function sameContext() {
      return profile.scope === scope && profile.isCurrent() && activeProfileKey === profileKey &&
        prayerLocation === place && currentPrayer && currentPrayer.date === note.date && currentPrayer.key === note.key;
    }
    if (!sameContext()) return;
    var timeZone = prayerDay.data.meta && prayerDay.data.meta.timezone;
    var shown = cleanPrayerTime(prayerDay.data.timings[note.key]);
    if (!shown || !timeZone) return;
    await Promise.all([
      loadMimiRewardScript("mimi-progress").then(function () { return loadMimiRewardScript("mimi-state"); }),
      loadMimiRewardScript("mimi-clock"), loadMimiRewardScript("mimi-time")
    ]);
    if (!sameContext()) return;
    var serverNow = await MimiClock.refresh();
    var city = Object.assign({}, place, {
      id: place.cityId || (place.kind + ":" + place.label), timezone: timeZone
    });
    var atClick = serverNow - (performance.now() - clicked);
    var schedule = await MimiTime.load(city, serverNow);
    function activeAt(ms) { return MimiTime.current(schedule, ms).active; }
    var expected = activeAt(atClick);
    if (!expected || expected.date !== note.date || expected.key !== note.key || expected.startLabel !== shown.label) return;
    var result = await window.KMMimiProfileStore.progress.credit({
      expected: expected, getNow: MimiClock.refresh, resolveActive: activeAt, isCurrent: sameContext
    });
    if (result.status === "earned" && result.count <= 26 && sameContext()) {
      prayerReward.textContent = "Prière notée · Un cadeau t’attend dans Mon Mimi !";
    }
  }

  if (prayerDone) prayerDone.addEventListener("click", function () {
    if (!currentPrayer || !activeChildId || prayerDone.disabled) return;
    prayerDone.disabled = true;
    try {
      // A simple device-local note, separate for each profile, date and prayer.
      var noteKey = prayerCompletionKey(currentPrayer);
      var newNote = localStorage.getItem(noteKey) !== "1";
      localStorage.setItem(noteKey, "1");
      markPrayerDone();
      if (newNote) creditNewMimiPrayer(currentPrayer, prayerLocation, activeProfileKey).catch(function () {
        // The ordinary prayer note is already saved even if the reward cannot be verified.
      });
    } catch (error) {
      prayerReward.textContent = "La prière n’a pas pu être enregistrée sur cet appareil.";
    } finally {
      prayerDone.disabled = false;
    }
  });

  function startMotion() {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !window.gsap) return;

    if (window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
    }

    var intro = gsap.timeline({ defaults: { ease: "power3.out" } });
    intro
      .from(".today-header > *", { autoAlpha: 0, y: -18, duration: .55, stagger: .08 })
      .from(".child-hero", { autoAlpha: 0, y: 24, scale: .975, duration: .72 }, "-=.25")
      .from(".child-eyebrow", { autoAlpha: 0, y: 12, duration: .38 }, "-=.38")
      .from(".child-hero h2", { autoAlpha: 0, y: 25, clipPath: "inset(0 0 100% 0)", duration: .62 }, "-=.24")
      .from(".child-hero-copy > p:not(.child-eyebrow)", { autoAlpha: 0, y: 12, duration: .4 }, "-=.27")
      .from(".child-primary", { autoAlpha: 0, y: 12, scale: .94, duration: .45 }, "-=.22")
      .from(".child-hero-art", { autoAlpha: 0, x: 58, y: 25, scale: .9, rotation: 2.5, duration: .82 }, "-=.62");

    gsap.to(".child-hero-art", {
      y: -10,
      rotation: 1.2,
      duration: 3.2,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      delay: .8
    });

    var hero = document.querySelector(".child-hero");
    var heroArt = document.querySelector(".child-hero-art");
    if (hero && heroArt && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
      var moveArt = gsap.quickTo(heroArt, "x", { duration: .7, ease: "power3.out" });
      hero.addEventListener("pointermove", function (event) {
        var rect = hero.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;
        hero.style.setProperty("--hero-mx", (x * 100).toFixed(1) + "%");
        hero.style.setProperty("--hero-my", (y * 100).toFixed(1) + "%");
        moveArt((x - .5) * 15);
      });
      hero.addEventListener("pointerleave", function () {
        hero.style.setProperty("--hero-mx", "74%");
        hero.style.setProperty("--hero-my", "22%");
        moveArt(0);
      });

      gsap.utils.toArray(".destination").forEach(function (card) {
        card.addEventListener("pointermove", function (event) {
          var rect = card.getBoundingClientRect();
          var x = (event.clientX - rect.left) / rect.width;
          var y = (event.clientY - rect.top) / rect.height;
          card.style.setProperty("--spot-x", (x * 100).toFixed(1) + "%");
          card.style.setProperty("--spot-y", (y * 100).toFixed(1) + "%");
          gsap.to(card, { rotationY: (x - .5) * 5, rotationX: (.5 - y) * 5, duration: .35, ease: "power2.out", overwrite: "auto" });
        });
        card.addEventListener("pointerleave", function () {
          gsap.to(card, { rotationY: 0, rotationX: 0, duration: .55, ease: "elastic.out(1,.5)", overwrite: "auto" });
        });
      });
    }

    var steps = gsap.utils.toArray("[data-journey-step]");
    steps.forEach(function (step) {
      var visual = step.querySelector(".journey-visual");
      var copy = step.querySelector(".journey-copy");
      var vars = {
        y: 22,
        scale: .992,
        duration: .62,
        ease: "power2.out",
        stagger: .1
      };
      if (window.ScrollTrigger) {
        vars.scrollTrigger = {
          trigger: step,
          start: "clamp(top 84%)",
          once: true
        };
      }
      gsap.from([visual, copy], vars);
    });

    if (window.ScrollTrigger) {
      ScrollTrigger.batch(".today-book", {
        start: "clamp(top 90%)",
        once: true,
        onEnter: function (books) {
          gsap.from(books, {
            y: 18,
            scale: .98,
            duration: .44,
            stagger: .07,
            ease: "power2.out"
          });
        }
      });
      window.addEventListener("load", function () { ScrollTrigger.refresh(); }, { once: true });
    }

  }

  initMimiPortraits();
  initMimiInvitation();
  setDate();
  enableLocalPreviewLinks();
  loadProfile();
  // Page controls are ready before the optional desktop animation scripts arrive.
  if (matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
    for (const name of ["gsap", "ScrollTrigger"]) {
      const script = document.createElement("script");
      script.async = false;
      script.src = "https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/" + name + ".min.js";
      if (name === "ScrollTrigger") script.onload = startMotion;
      document.head.append(script);
    }
  }
})();
