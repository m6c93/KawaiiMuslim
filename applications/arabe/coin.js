/* A suggested next action and an optional reading placement, independent of marks. */
(() => {
  'use strict';
  const hub = document.getElementById('mon-coin-arabe');
  const get = id => document.getElementById(id);
  const path = window.KMArabicPath;
  const owner = window.KMActivityProgress;
  const next = get('arabic-next');
  const assess = get('arabic-assess');
  const dialog = get('arabic-check');
  const body = get('check-content');
  const bar = dialog.querySelector('progress');
  const cards = [...hub.querySelectorAll('.arabic-choice')].map(link => ({
    link, key:link.dataset.skill, base:new URL(link.href),
    initial:link.querySelector('small').textContent
  }));
  const catalog = {
    read:'20 étapes · 110 missions', write:'28 lettres',
    listen:'5 chansons · 20 mots', play:'16 défis'
  };
  const counts = {
    read:['mission réussie','missions réussies'],
    write:['lettre de mémoire','lettres de mémoire'],
    listen:['mot réutilisé','mots réutilisés'],
    play:['défi réussi','défis réussis']
  };
  const goals = {
    0:['Je découvre trois lettres','Écoute Bâ, Alif et Tâ. Sauras-tu les reconnaître ?'],
    1:['Je distingue les lettres','Repère la forme de chaque lettre et compte ses points.'],
    2:['Je lis les voyelles','Lis une même lettre avec trois sons différents.'],
    6:['Je relie les lettres','Retrouve une lettre au début, au milieu et à la fin d’un mot.'],
    10:['Je lis les petits signes','Apprends à lire une lettre sans voyelle, puis une consonne doublée.'],
    14:['Je déchiffre un mot','Assemble les sons et retrouve le sens du mot.'],
    15:['Je lis une phrase','Lis une courte phrase et retrouve ce qu’elle veut dire.'],
    16:['Je relie deux phrases','Cherche qui fait quoi et à quel endroit.'],
    17:['Je suis le fil du récit','Remets les événements dans l’ordre et repère les causes.'],
    18:['Je lis sans voyelles brèves','Retrouve une information dans un message du quotidien.'],
    19:['Je lis entre les lignes','Croise les indices pour déduire ce que le texte ne dit pas directement.']
  };
  function level(stage) {
    return stage >= 17 ? 'Confirmé' : stage >= 14 ? 'Autonome' : stage >= 6 ? 'En route' : 'Débutant';
  }
  function guest() {
    return owner?.scope === 'guest' || new URLSearchParams(location.search).get('guest') === '1';
  }
  function destination(card, stage) {
    const url = new URL(card.base);
    if (card.key === 'read' && stage != null) url.searchParams.set('etape',stage);
    if (guest()) url.searchParams.set('guest','1');
    return url;
  }
  function refresh() {
    const progress = path?.snapshot() || {};
    const placement = path?.placement();
    const placed = Object.hasOwn(goals, placement);
    const recent = owner?.recentArabic();
    const last = recent && new URL(recent.href,location.href);
    const active = cards.find(c => c.base.pathname === last?.pathname &&
      (c.key !== 'play' || last.searchParams.get('mode') === 'letters'));
    const available = c => !progress[c.key]?.locked;
    const pending = c => !progress[c.key] || progress[c.key].done < progress[c.key].total;
    const review = c => available(c) && progress[c.key]?.reviewing;
    const practice = c => available(c) && pending(c);
    // Keep card positions stable, even if a different exercise is now recommended.
    // Once the first three letters are familiar, reuse them with another skill.
    // An advanced reader or a paused session keeps its place.
    const read = progress.read;
    const write = progress.write;
    const starter = active?.key === 'read' && read?.done === 3 && read.stage === 1 &&
      !read.next.startsWith('Reprendre') && !write?.done && !write?.locked;
    const recommended = placed ? cards[0] :
      (active && review(active) && active) || cards.find(review) || (starter && cards[1]) ||
      (active && practice(active) && active) || cards.find(practice) || active || cards[0];
    for (const card of cards) {
      const {link, key, initial} = card;
      const item = progress[key];
      const info = link.querySelector('.choice-info');
      const dest = destination(card, placed ? placement : null);
      if (key === 'listen' && card === active && !item && last.searchParams.has('lecon')) {
        dest.searchParams.set('lecon',last.searchParams.get('lecon'));
      }
      link.href = dest.href;
      let meter = link.querySelector('progress');
      if (!item || !(item.done || item.review || item.reminder)) {
        info.textContent = guest() ? initial : catalog[key];
        meter?.remove();
        continue;
      }
      const unit = counts[key][Number(item.done > 1)];
      info.textContent = item.done + ' ' + unit + ' sur ' + item.total +
        (item.review ? ' · ' + item.review + ' à revoir' : item.reminder ? ' · À revoir' : '');
      if (!meter) {
        meter = document.createElement('progress');
        meter.setAttribute('aria-hidden','true');
        info.after(meter);
      }
      meter.max = item.total;
      meter.value = item.done;
    }
    const {link,key} = recommended;
    const item = progress[key];
    let [title, hint] = goals[placed ? placement : 0];
    let cue = 'Ma première leçon';
    let label = 'Commencer';
    if (placed) {
      cue = 'Lecture · ' + level(placement);
      if (guest() && placement > 0) cue += ' · Famille';
      label = 'Voir ma leçon';
    } else if (starter && key === 'write' && !item?.review) {
      cue = 'Trois lettres reconnues';
      title = 'À toi de les écrire !';
      hint = 'Retrouve Alif, Bâ et Tâ dans ton cahier. Commence en suivant le modèle.';
      label = 'Écrire';
    } else if (item?.next || key !== 'read') {
      cue = link.querySelector('strong').textContent;
      if (key === 'read' && item?.stage != null) cue += ' · ' + level(item.stage);
      title = item?.next || cue;
      hint = link.querySelector('.choice-copy > span').textContent;
      if (!item?.next) cue = 'Prochaine activité';
      if (key === 'read' && goals[item?.stage]) hint = goals[item.stage][1];
      if (review(recommended)) hint = 'Un nouvel essai pour consolider ce que tu as appris.';
      label = review(recommended) ? 'Réviser' : item?.done || active ? 'Continuer' : 'Commencer';
    }
    get('arabic-step').textContent = cue;
    get('arabic-goal').textContent = title;
    get('arabic-hint').textContent = hint;
    next.href = link.href;
    next.firstElementChild.textContent = label;
    assess.textContent = placed ? 'Refaire le test' : 'Trouver mon niveau';
  }
  window.KMArabicCorner = {refresh};
  if (!dialog.showModal || !path) return;

  // A second example after a mistake distinguishes a slip from a missing skill.
  // The learner can also stop at the current topic without guessing.
  const checks = [
    [0,
      ['Où est la lettre Bâ ?', '', ['ب','ت','ث'],'Bâ a un point en dessous.','letter-02'],
      ['Où est la lettre Tâ ?', '', ['ت','ب','ن'],'Tâ a deux points au-dessus.','letter-03']],
    [1,
      ['Où est la lettre Khâ ?', '', ['خ','ح','ج'],'Khâ a un point au-dessus de la grande courbe.','letter-07'],
      ['Où est la lettre Jîm ?', '', ['ج','ح','خ'],'Jîm a un point dans le creux de la grande courbe.','letter-05']],
    [2,
      ['Où lis-tu « bi » ?', '', ['بِ','بَ','بُ'],'Le petit trait sous la lettre donne le son « i ».','sound-02-i'],
      ['Où lis-tu « tou » ?', '', ['تُ','تَ','تِ'],'La petite boucle au-dessus donne le son « ou ».','sound-03-u']],
    [6,
      ['Quelle lettre est au milieu de ce mot ?', 'كَتَبَ', ['ت','ك','ب'],'Entre Kâf et Bâ, on voit les deux points de Tâ.'],
      ['Quelle lettre est au milieu de ce mot ?', 'عِنَب', ['ن','ب','ع'],'Le point au-dessus indique ici un Noun.']],
    [10,
      ['Quel mot contient une consonne doublée ?', '', ['قِطَّة','قَلَم','قَلْب'],'La chadda sur le Ṭâ de « qiṭṭa » double la consonne.'],
      ['Quel mot contient une consonne sans voyelle marquée par un soukoun ?', '', ['بِنْت','جَمَل','وَلَد'],'Le petit cercle au-dessus du Noun marque le soukoun.']],
    [14,
      ['Que signifie ce mot ?', 'كِتَاب', ['Un livre','Une porte','Une pomme'],'« Kitâb » veut dire livre.'],
      ['Que signifie ce mot ?', 'بَيْت', ['Une maison','Un stylo','Un chat'],'« Bayt » désigne une maison.']],
    [15,
      ['Où est le chat ?', 'الْقِطُّ تَحْتَ الْكُرْسِيِّ.', ['Sous la chaise','Sur la chaise','Derrière la chaise'],'« Taḥta » veut dire sous.'],
      ['Où est le livre ?', 'الْكِتَابُ فَوْقَ الطَّاوِلَةِ.', ['Sur la table','Sous la table','Devant la table'],'« Fawqa » signifie au-dessus, ici sur la table.']],
    [16,
      ['Qui a le crayon maintenant ?', 'كَانَ الْقَلَمُ مَعَ لَيْلَى. أَعْطَتْهُ لِسَارَةَ.', ['Sara','Leïla','On ne sait pas'],'Leïla avait le crayon. Elle l’a donné à Sara.'],
      ['Où sont les clés maintenant ?', 'كَانَتِ الْمَفَاتِيحُ فِي الْحَقِيبَةِ. وَضَعَهَا عَلِيٌّ عَلَى الْمَكْتَبِ.', ['Sur le bureau','Dans le sac','Dans la voiture'],'Les clés étaient dans le sac. Ali les a posées sur le bureau.']],
    [17,
      ['Pourquoi Lina est-elle rentrée ?', 'خَرَجَتْ لِينَا لِتَلْعَبَ. وَلَكِنَّهَا عَادَتْ إِلَى الْبَيْتِ لِأَنَّ الْمَطَرَ بَدَأَ يَهْطِلُ.', ['Il s’est mis à pleuvoir','Elle a fini de jouer','Elle a perdu sa balle'],'Le mot « li’anna » introduit la cause. Il a commencé à pleuvoir.'],
      ['Qu’a fait Sami en premier ?', 'قَبْلَ أَنْ يَذْهَبَ سَامِي إِلَى الْمَدْرَسَةِ، مَرَّ بِالْمَخْبَزِ. وَبَعْدَ الدَّرْسِ زَارَ جَدَّهُ.', ['Il est passé à la boulangerie','Il est allé en cours','Il a vu son grand-père'],'« Qabla » indique qu’il est passé à la boulangerie avant l’école.']],
    [18,
      ['À quelle heure peut-on entrer le jeudi ?', 'تفتح المكتبة كل يوم من التاسعة إلى الخامسة، إلا يوم الخميس فتغلق عند الظهر.', ['À dix heures du matin','À deux heures de l’après-midi','À quatre heures du soir'],'La bibliothèque ouvre à neuf heures et ferme à midi le jeudi.'],
      ['Quand peut-on encore s’inscrire ?', 'يبدأ الدرس يوم الأربعاء. آخر موعد للتسجيل هو مساء الاثنين.', ['Lundi matin','Mardi matin','Mercredi matin'],'Le cours commence mercredi, mais les inscriptions se terminent lundi soir.']]
  ];
  let index, second;
  const sound = new Audio();
  function node(tag,copy,style) {
    const el = document.createElement(tag);
    if (copy) el.textContent = copy;
    if (style) el.className = style;
    return el;
  }
  function arabic(el) {
    el.lang = 'ar';
    el.dir = 'rtl';
    return el;
  }
  function control(label,action,style) {
    const btn = node('button',label,style);
    btn.type = 'button';
    btn.addEventListener('click',action);
    return btn;
  }
  function head(title) {
    sound.pause();
    const h = node('h3',title);
    h.id = 'check-title';
    h.tabIndex = -1;
    body.replaceChildren(h);
    dialog.scrollTop = 0;
    h.focus({preventScroll:true});
  }
  function finish(stage) {
    const [title,hint] = goals[stage];
    get('check-step').textContent = 'Départ conseillé · ' + level(stage);
    bar.hidden = true;
    const img = node('img','','check-art');
    img.src = '/mon-mimi/happy.webp';
    img.alt = '';
    head(title);
    body.prepend(img);
    const launch = node('a','Commencer ici →','arabic-primary');
    launch.href = destination(cards[0],stage).href;
    launch.target = '_top';
    launch.addEventListener('click',() => { path.place(stage); dialog.close(); });
    body.append(node('p',hint));
    if (stage > 0 && guest()) body.append(node('small','Cette étape fait partie de l’abonnement Famille.'));
    body.append(launch,control('Garder ce conseil pour plus tard',() => {
      path.place(stage);
      dialog.close();
    },'check-extra'));
    if (stage > 0 && guest()) {
      const free = node('a','Essayer la première leçon gratuite','check-extra');
      free.href = destination(cards[0],0).href;
      free.target = '_top';
      free.addEventListener('click',() => dialog.close());
      body.append(free);
    }
  }
  function ask() {
    const group = checks[index];
    const [prompt,text,options,why,file] = group[second ? 2 : 1];
    const correct = options[0];
    const letters = /[\u0600-\u06ff]/.test(correct);
    get('check-step').textContent = (second ? 'Autre exemple' : 'Test de lecture') + ' · ' + (index+1) + ' / ' + checks.length;
    bar.max = checks.length;
    bar.value = index+1;
    bar.hidden = false;
    head(prompt);
    if (text) body.append(arabic(node('p',text,'check-reading')));
    if (file) {
      const hear = control('▶  Écouter',async () => {
        sound.pause();
        sound.src = '/applications/lis-arabe/audio/mama-v4/' + file + '.mp3?v=ar2';
        hear.classList.add('playing');
        sound.onended = () => hear.classList.remove('playing');
        try { await sound.play(); }
        catch { hear.classList.remove('playing'); hear.textContent = 'Réessayer le son'; }
      },'hear');
      body.append(hear);
    }
    const groupEl = node('div','',letters ? 'check-options letters' : 'check-options');
    const skip = control('Je ne sais pas encore',() => finish(group[0]),'check-extra');
    const answers = [...options];
    for (let i=answers.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [answers[i],answers[j]] = [answers[j],answers[i]];
    }
    for (const answer of answers) {
      const btn = control(answer,() => {
        sound.pause();
        body.querySelector('.hear')?.classList.remove('playing');
        const ok = answer === correct;
        for (const choice of groupEl.children) {
          choice.disabled = true;
          if (choice.textContent === correct) choice.classList.add('correct');
        }
        if (!ok) btn.classList.add('retry');
        const feedback = node('p',(ok ? 'Bravo ! ' : 'La réponse est « ' + correct + ' ». ')+why,'check-why');
        feedback.id = 'check-feedback';
        const end = ok ? index === checks.length-1 : second;
        const proceed = control(end ? 'Voir mon point de départ' : ok ? 'Continuer →' : 'Essayer un autre exemple',() => {
          if (end) return finish(ok ? 19 : group[0]);
          if (ok) index++;
          second = !ok;
          ask();
        },'arabic-primary');
        proceed.setAttribute('aria-describedby',feedback.id);
        skip.replaceWith(feedback,proceed);
        proceed.focus();
      });
      groupEl.append(letters ? arabic(btn) : btn);
    }
    body.append(groupEl,skip);
  }
  assess.hidden = false;
  assess.addEventListener('click',() => {
    index = 0;
    second = false;
    dialog.showModal();
    ask();
  });
  get('check-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => { sound.pause(); body.replaceChildren(); });
  document.addEventListener('km-app-inactive',() => { if (dialog.open) dialog.close(); });
  window.addEventListener('pagehide',() => sound.pause());
})();
