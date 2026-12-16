/* French renderings of the meaning (sometimes an excerpt). The activity is
   editorial and is always displayed separately from the sourced text. */
(() => {
  'use strict';
  const readings = [
    { ref: "muslim:2626",
      meaning: "Ne néglige aucun geste de bonté, même celui d’accueillir ton frère avec le sourire.",
      action: "À qui vas-tu offrir ton premier sourire aujourd’hui ?" },
    { ref: "bukhari:2989",
      meaning: "Une bonne parole est une aumône.",
      action: "Dis à quelqu’un ce que tu aimes chez lui. Tu peux commencer par « J’aime quand tu… »" },
    { ref: "bukhari:676",
      meaning: "À la maison, le Prophète ﷺ se mettait au service de sa famille.",
      action: "Avant le repas, propose de poser les serviettes sur la table." },
    { ref: "bukhari:6114",
      meaning: "Le plus fort, c’est celui qui sait se maîtriser quand il est en colère.",
      action: "Si ta tour de cubes tombe, souffle doucement avant de parler. Comment demanderais-tu de l’aide ?" },
    { ref: "bukhari:6290",
      meaning: "Quand vous êtes trois, ne parlez pas à deux en secret en laissant le troisième de côté. Cela pourrait le rendre triste.",
      action: "À la récréation, invite un enfant qui reste seul à se joindre à ton jeu." },
    { ref: "bukhari:3559",
      meaning: "Les meilleurs d’entre vous sont ceux qui ont le meilleur comportement.",
      action: "La prochaine fois que vous voudrez le même jouet, propose de jouer chacun votre tour." },
    { ref: "muslim:2244",
      meaning: "Il y a une récompense à faire du bien à tout être vivant.",
      action: "Avec un adulte, prépare une petite coupelle d’eau pour les oiseaux." },
    { ref: "bukhari:6094",
      meaning: "Dire la vérité mène au bien, et le bien mène au Paradis.",
      action: "Imagine que tu as renversé un verre. Entraîne-toi à dire « C’est moi. Je vais t’aider à essuyer. »" },
    { ref: "bukhari:5376",
      meaning: "Dis le nom d’Allah, mange de la main droite et prends ce qui est devant toi.",
      action: "Au prochain repas, pense à dire « Bismillah » avant la première bouchée." },
    { ref: "muslim:2585",
      meaning: "Les croyants se soutiennent les uns les autres comme les différentes parties d’une construction.",
      action: "Construisez une tour à deux. Pendant que l’un pose un cube, l’autre peut tenir la tour." },
    { ref: "bukhari:5971",
      meaning: "À celui qui lui demandait qui méritait le plus sa bonne compagnie, le Prophète ﷺ a répondu trois fois « Ta mère », puis « Ton père ».",
      action: "Prends un moment avec maman ou papa et demande-lui de te raconter sa journée." },
    { ref: "bukhari:6247",
      meaning: "Le Prophète ﷺ saluait les enfants quand il passait près d’eux.",
      action: "Pense au plus petit du groupe et dis-lui aussi « As-salâm ‘alaykoum »." },
    { ref: "bukhari:6065",
      meaning: "Ne vous détestez pas, ne soyez pas jaloux les uns des autres et ne vous tournez pas le dos.",
      action: "Un ami a réussi quelque chose que tu aimerais savoir faire ? Félicite-le et demande-lui de te montrer." },
    { ref: "muslim:2734a",
      meaning: "Allah est satisfait de celui qui Le loue après avoir mangé ou bu.",
      action: "Après ton prochain verre d’eau, prends un instant pour dire « Al hamdoulillah »." },
    { ref: "bukhari:2320",
      meaning: "Quand un musulman plante ou sème et qu’un oiseau, une personne ou un animal en mange, cela compte pour lui comme une aumône.",
      action: "Avec ta famille, choisis une graine à planter. Qui pourrait un jour goûter à ce qu’elle donnera ?" },
    { ref: "bukhari:6018",
      meaning: "Que celui qui croit en Allah et au Jour dernier dise du bien ou garde le silence.",
      action: "Si un ami se trompe dans un jeu, essaie de lui dire « On peut recommencer ensemble ! »" },
    { ref: "bukhari:13",
      meaning: "Aucun de vous n’a une foi complète tant qu’il n’aime pas pour son frère ce qu’il aime pour lui-même.",
      action: "Tu voudrais qu’on te laisse choisir un jeu ? Propose aussi à ton ami de choisir le suivant." },
    { ref: "bukhari:5409",
      meaning: "Le Prophète ﷺ ne critiquait jamais un plat. S’il l’aimait, il en mangeait. Sinon, il le laissait.",
      action: "Si un plat ne te plaît pas, essaie de répondre tout doucement « Non merci »." },
    { ref: "muslim:2594a",
      meaning: "La douceur embellit tout ce qu’elle accompagne.",
      action: "Essaie de demander un crayon d’une voix douce, avec un joli « s’il te plaît »." },
    { ref: "bukhari:2444",
      meaning: "Aider son frère, c’est aussi l’empêcher de faire du tort aux autres.",
      action: "Si un camarade se moque de quelqu’un, tu peux dire « Arrête, ça lui fait de la peine » et prévenir un adulte." },
    { ref: "bukhari:6465",
      meaning: "Les actes qu’Allah aime le plus sont ceux que l’on fait régulièrement, même s’ils sont petits.",
      action: "Choisis un petit geste que tu pourrais refaire demain, comme ranger tes chaussures dès que tu rentres." },
    { ref: "muslim:2732b",
      meaning: "Quand tu invoques Allah pour ton frère en son absence, un ange dit « Amine, et pour toi aussi. »",
      action: "Pense à un ami qui est loin. Quel bien aimerais-tu demander à Allah pour lui ?" },
    { ref: "bukhari:6245",
      meaning: "Si tu demandes trois fois la permission d’entrer et qu’on ne te la donne pas, repars.",
      action: "Avant d’entrer dans une chambre, frappe doucement et attends qu’on te dise oui." },
    { ref: "bukhari:6011",
      meaning: "Dans leur affection et leur compassion, les croyants sont comme un seul corps. Quand une partie souffre, tout le corps le ressent.",
      action: "Si tu vois un ami triste, demande-lui « Tu veux que je reste un peu avec toi ? »" },
    { ref: "bukhari:6125",
      meaning: "Facilitez les choses, ne les rendez pas difficiles. Rassurez les gens et ne les faites pas fuir.",
      action: "Apprends un jeu à quelqu’un de plus petit. Montre-lui une seule règle pour commencer." },
    { ref: "bukhari:10",
      meaning: "Le musulman est celui dont les autres musulmans sont à l’abri des paroles et des gestes qui font du mal.",
      action: "Si tu veux passer, essaie de dire « Pardon, je peux passer ? » en gardant tes mains près de toi." },
    { ref: "muslim:2625b",
      meaning: "Quand tu prépares du bouillon, ajoute de l’eau et offre une part à tes voisins.",
      action: "Avec un adulte, imagine un plat que vous pourriez partager avec vos voisins." },
    { ref: "bukhari:5027",
      meaning: "Les meilleurs d’entre vous sont ceux qui apprennent le Coran et l’enseignent.",
      action: "Choisis un verset que tu connais et récite-le avec quelqu’un de ta famille." },
    { ref: "bukhari:6224",
      meaning: "Quand l’un de vous éternue, qu’il dise « Al hamdoulillah ».",
      action: "Demande à un grand de jouer avec toi. L’un fait semblant d’éternuer et dit « Al hamdoulillah », l’autre répond « Yarhamouk Allah »." },
    { ref: "muslim:2564c",
      meaning: "Allah ne regarde ni votre apparence ni vos richesses. Il regarde vos cœurs et vos actes.",
      action: "Trouve une belle qualité chez un ami. À quel moment l’as-tu vu la montrer ?" },
    { ref: "bukhari:6077",
      meaning: "Quand deux musulmans sont fâchés, le meilleur des deux est celui qui salue l’autre en premier.",
      action: "Après une petite dispute pour un jouet, tu peux faire le premier pas avec un salam." },
    { ref: "bukhari:6135",
      meaning: "Que celui qui croit en Allah et au Jour dernier accueille son invité avec générosité.",
      action: "Imagine que quelqu’un vient chez toi. Où lui ferais-tu une place pour s’asseoir ?" },
    { ref: "muslim:1005",
      meaning: "Chaque bonne action est une aumône.",
      action: "Ramasse un jouet qui traîne pour que personne ne marche dessus." },
    { ref: "bukhari:6017",
      meaning: "Qu’aucune voisine ne méprise le cadeau de sa voisine, même s’il est tout petit.",
      action: "Imagine qu’on t’offre une fleur en papier. Quels mots choisirais-tu pour remercier la personne ?" },
    { ref: "bukhari:1240",
      meaning: "Répondre au salam et rendre visite au malade font partie des droits du musulman sur son frère.",
      action: "Avec ta famille, prépare un dessin pour une personne malade." },
    { ref: "muslim:2588",
      meaning: "Quand une personne pardonne, Allah lui accorde encore plus d’honneur.",
      action: "Si un ami abîme ton dessin par accident et s’excuse, que pourrais-tu lui répondre ?" },
    { ref: "bukhari:6234",
      meaning: "Que le plus jeune salue le plus âgé.",
      action: "Quand tu retrouves un adulte de ta famille, essaie de lui dire salam en premier." },
    { ref: "bukhari:2442",
      meaning: "Allah vient en aide à celui qui répond au besoin de son frère.",
      action: "Si quelqu’un fait tomber ses crayons, propose-lui de les ramasser ensemble." },
    { ref: "bukhari:6038",
      meaning: "Anas a servi le Prophète ﷺ pendant dix ans. Jamais le Prophète ne lui a dit « Ouf ! » pour montrer son impatience.",
      action: "Si quelqu’un met du temps à attacher ses chaussures, demande-lui « Tu veux un coup de main ? »" },
    { ref: "bukhari:2486",
      meaning: "Le Prophète ﷺ a loué ceux qui, quand la nourriture manquait, mettaient leurs provisions en commun et les partageaient à parts égales.",
      action: "Imagine que vous êtes trois et que vous avez six dattes. Combien chacun en recevra-t-il si vous partagez à parts égales ?" }
  ];

  // Index by local calendar day. Elapsed hours would skip or duplicate a
  // reading on some daylight-saving transitions.
  const firstDay = Date.UTC(2026, 11, 16);
  function readingFor(date) {
    const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const index = (day - firstDay) / 86400000;
    return readings[((index % readings.length) + readings.length) % readings.length];
  }

  function nextMidnight(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  }

  function sourceFor({ ref }) {
    const [book, number] = ref.split(':');
    const name = book === 'bukhari' ? 'Al-Bukhari' : 'Muslim';
    return {
      short: name + ' n° ' + number,
      full: (book === 'bukhari' ? 'Sahih al-Bukhari' : 'Sahih Muslim') + ' n° ' + number,
      url: 'https://sunnah.com/' + ref
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { readings, readingFor, nextMidnight, sourceFor };
    return;
  }

  const get = id => document.getElementById(id);
  const card = get('dailyHadith');
  if (!card) return;
  const read = get('hadithRead');
  const panel = get('hadithDetails');
  const pause = get('hadithPause');
  const listen = get('hadithListen');
  const audioMessage = get('hadithAudioMessage');
  const line = get('hadithLine');
  const track = line.parentNode;
  const viewport = track.parentNode;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reading, timer, motion, utterance, frenchVoice;
  let active = !window.frameElement || window.frameElement.getAttribute('aria-hidden') !== 'true';
  let paused = false;

  function setPaused(value) {
    paused = value;
    pause.dataset.paused = String(paused);
    pause.title = paused ? 'Reprendre le défilement' : 'Mettre le défilement en pause';
    pause.setAttribute('aria-label', pause.title);
    if (motion) paused ? motion.pause() : motion.play();
  }

  function layout() {
    if (motion) motion.cancel();
    motion = null;
    const enabled = panel.hidden && !reduced.matches && typeof track.animate === 'function';
    pause.hidden = !enabled;
    if (!enabled || document.hidden || !active) return;
    const width = line.getBoundingClientRect().width;
    if (!width || !viewport.clientWidth) return;
    // The second copy follows the first seamlessly. Give readers time to
    // see the start, then travel at the same speed on a phone and tablet.
    const hold = width <= viewport.clientWidth + 1 ? 6000 : 2200;
    const duration = hold + width / 28 * 1000;
    motion = track.animate([
      {transform:'translateX(0)'},
      {transform:'translateX(0)', offset:hold / duration},
      {transform:'translateX(-' + width + 'px)'}
    ], {duration, iterations:Infinity, easing:'linear'});
    setPaused(paused);
  }

  function stopReading() {
    if (!utterance) return;
    utterance = null;
    window.speechSynthesis.cancel();
    listen.textContent = 'Écouter';
  }

  function speak() {
    if (utterance) { stopReading(); return; }
    if (!frenchVoice) return;
    audioMessage.hidden = true;
    const words = reading.meaning.replaceAll('ﷺ', 'paix et salut sur lui');
    const speech = new SpeechSynthesisUtterance('Sens du hadith. ' + words + ' Mon petit défi. ' + reading.action);
    speech.voice = frenchVoice;
    speech.lang = frenchVoice.lang;
    speech.rate = .9;
    speech.onend = speech.onerror = event => {
      if (utterance !== speech) return;
      utterance = null;
      listen.textContent = 'Écouter';
      if (event.type === 'error' && !['interrupted','canceled'].includes(event.error)) {
        listen.hidden = true;
        audioMessage.textContent = 'La lecture vocale est indisponible sur cet appareil.';
        audioMessage.hidden = false;
      }
    };
    utterance = speech;
    listen.textContent = 'Arrêter';
    try { window.speechSynthesis.speak(speech); }
    catch { speech.onerror({type:'error'}); }
  }

  function expand(open) {
    stopReading();
    audioMessage.hidden = true;
    panel.hidden = !open;
    read.setAttribute('aria-expanded', String(open));
    layout();
  }

  function refresh() {
    clearTimeout(timer);
    if (!active || document.hidden) return;
    const now = new Date();
    const next = readingFor(now);
    if (reading !== next) {
      stopReading();
      reading = next;
      const source = sourceFor(next);
      get('hadithRef').textContent = source.short;
      line.textContent = get('hadithCopy').textContent = get('hadithMeaning').textContent = next.meaning;
      get('hadithSource').textContent = source.full;
      get('hadithSource').href = source.url;
      get('hadithAction').textContent = next.action;
      audioMessage.hidden = true;
      card.hidden = false;
      layout();
    } else if (!motion) layout();
    timer = setTimeout(refresh, nextMidnight(now) - now + 50);
  }

  function suspend() {
    clearTimeout(timer);
    stopReading();
    if (motion) motion.cancel();
    motion = null;
  }

  read.addEventListener('click', () => expand(panel.hidden));
  pause.addEventListener('click', () => setPaused(!paused));
  card.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) { expand(false); read.focus(); }
  });
  const synth = window.speechSynthesis;
  if (synth && synth.getVoices && window.SpeechSynthesisUtterance) {
    // The API can exist even on devices without a speech engine. Some
    // browsers only populate the list after the first page interaction.
    function checkVoices() {
      const voices = synth.getVoices().filter(v => /^fr(?:[-_]|$)/i.test(v.lang));
      frenchVoice = voices.find(v => v.localService && /^fr[-_]FR$/i.test(v.lang)) ||
        voices.find(v => v.localService) || voices.find(v => /^fr[-_]FR$/i.test(v.lang)) || voices[0];
      listen.hidden = !frenchVoice;
    }
    if (synth.addEventListener) synth.addEventListener('voiceschanged', checkVoices);
    checkVoices();
    listen.addEventListener('click', speak);
    // Yield to the existing prayer and invocation controls.
    document.addEventListener('click', event => {
      if (utterance && !card.contains(event.target)) stopReading();
    }, true);
  }
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(layout);
    observer.observe(viewport);
    observer.observe(line);
  } else window.addEventListener('resize', layout);
  if (reduced.addEventListener) reduced.addEventListener('change', layout);
  else if (reduced.addListener) reduced.addListener(layout);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('pagehide', suspend);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : refresh());
  document.addEventListener('km-app-active', () => { active = true; refresh(); });
  document.addEventListener('km-app-inactive', () => { active = false; suspend(); });
  refresh();
})();
