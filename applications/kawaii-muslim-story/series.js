(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const id = params.get('episode');
  const photo = params.get('serie') === 'photo' && id !== 'ines';
  const illustrated = (photo || params.get('serie') === 'nuit') && id !== 'ines';
  const slug = photo ? 'photo' : illustrated ? 'nuit' : 'mystere';
  const seriesTitle = photo ? 'La photo qui changeait chaque matin' : illustrated ? 'Aya et les bruits de la nuit' : 'Le mystère des bonnes actions';
  const episodes = photo ? [["Le trou dans le ciel", "Sur la photo de Papa, le cerf-volant rouge a disparu. Mimi et Aya vont comparer deux images."], ["Le fil bleu", "Une main dépasse sur la photo. À qui appartient le fin fil bleu ?"], ["La seconde où elle lâche tout", "Deux chaussettes et un coup de vent aident Aya à comprendre le geste de la petite fille."], ["Le secret du tiroir", "Chez Papi, la boîte à photos est vide. Mimi aperçoit quelque chose sous le buffet."], ["Une bobine sur le comptoir", "Une vieille bobine en poche, Aya pousse la porte de la boulangerie."], ["Cette fois, la photo est pour toi", "À qui Aya offrira-t-elle la toute dernière photo ?"]] : illustrated ? [
    ["Chut, j’enregistre !", "Aya a deux projets pour sa nuit sous la tente. Enregistrer dix secondes de silence et dire toute seule l’invocation du coucher."],
    ["Le géant à six pattes", "Une ombre immense s’installe au-dessus de l’oreiller d’Aya. Elle a même des antennes."],
    ["Qui a dit « encore » ?", "Aya immobilise la balançoire. Pourtant, elle l’entend encore grincer. Et cette fois, quelqu’un lui répond."],
    ["Le mot sous la pluie", "Un seul mot manque à Aya pour comprendre la drôle de demande de la petite fille. Mimi va l’aider sans dire un mot."],
    ["Le bisou de travers", "À l’autre bout du fil, une grande personne connaît la fin de l’enregistrement. Et si Aya la connaissait aussi ?"],
    ["Encore une fois", "Maman vient chercher son petit bout de silence. Aya lui réserve une surprise en réécoutant la vieille cassette."]
  ] : [
    ['Un mystérieux cadeau', 'Ding dong ! Maman ouvre la porte. Le couloir est vide… mais une surprise attend Aya sur le paillasson.'],
    ['L’enquête commence', 'Aya et Mimi ouvrent grand les yeux. Une autre enveloppe rose se promène dans le quartier !'],
    ['L’incroyable découverte', 'Qui a envoyé la toute première enveloppe ? Pour le savoir, Aya doit remonter la piste des bonnes actions.'],
    ['Ce qu’Aya avait oublié', 'Un vieux dessin entraîne Aya et Mimi quelques semaines en arrière, sur un banc du quartier.'],
    ['La plus belle des récompenses', 'Gling, gling… Couic ! Aya reconnaît le bruit qu’elle a entendu derrière la porte. Cette fois, la réponse est tout près.']
  ];
  const durations = photo ? ['5 min 08', '5 min 06', '5 min 06', '5 min 06', '5 min 06', '5 min 06'] : illustrated ? ['5 min 52', '5 min 17', '5 min 22', '5 min 35', '5 min 39', '5 min 45'] : ['3 min 29', '2 min 59', '2 min 58', '2 min 55', '3 min 53'];
  const questions = [
    'Sur un mot secret dans une enveloppe rose, que dessinerais-tu à la place de ton prénom ?',
    'Madame Nour a du mal à marcher. Quel petit service pourrais-tu lui rendre ?',
    'Une bonne action en entraîne une autre. Qui t’a déjà donné envie d’aider quelqu’un ?'
  ];
  function campaignLink(path) {
    try { return window.KMAya?.link?.(path) || path; } catch { return path; }
  }
  function report(name) {
    try { window.KMAya?.event?.(name); } catch { /* The reader works offline too. */ }
  }
  const base = '/applications/kawaii-muslim-story/';
  const progress = window.KMActivityProgress;
  const number = Number(id);
  const premium = number >= 4 && number <= episodes.length;
  const special = id === 'ines';
  const notice = document.getElementById('notice');
  const story = document.getElementById('story');
  const catalogue = document.getElementById('catalogue');
  const backLink = document.getElementById('back');
  const back = new URL(backLink.href);
  const common = new URLSearchParams();
  for (const field of ['from','guest','theme','preview']) {
    if (params.has(field)) common.set(field,params.get(field));
  }
  if (progress?.scope === 'guest') back.searchParams.set('guest','1');
  for (const [field,value] of common) {
    if (field !== 'from') back.searchParams.set(field,value);
  }
  if (common.get('from') === 'today') {
    back.searchParams.set('section','today');
    back.searchParams.set('anchor','storyShortcut');
    backLink.replaceChildren(backLink.firstElementChild, ' Aujourd’hui');
  } else {
    back.searchParams.set('anchor','app-kawaii-muslim-story');
  }
  backLink.href = campaignLink(back.pathname+back.search+back.hash);

  function href(value,nightSeries=illustrated ? slug : null) {
    const query = new URLSearchParams(common);
    if (nightSeries && value !== 'ines') query.set('serie',nightSeries);
    if (value) query.set('episode',value);
    const search = query.toString();
    return campaignLink(base + (search ? '?' + search : ''));
  }
  function tag(name,copy,style) {
    const node = document.createElement(name);
    node.textContent = copy;
    if (style) node.className = style;
    return node;
  }
  function saved(key) {
    try { return Number(progress?.storage.getItem(key)) || 0; } catch { return 0; }
  }
  function setupNight() {
    document.title = seriesTitle + ' · Kawaii Muslim Story';
    const shelfLink = document.getElementById('shelf-link');
    shelfLink.href = href(null,false);
    shelfLink.hidden = false;
    const cover = catalogue.querySelector('.feature img');
    cover.src = slug+'/1.webp';
    cover.alt = photo ? 'Aya et Mimi comparent deux photos du cerf-volant de Papa.' : 'Sous la tente, Aya et Mimi font signe de ne pas faire de bruit.';
    catalogue.querySelector('.intro .series').textContent = 'Une série en 6 épisodes';
    document.getElementById('series-title').textContent = seriesTitle;
    catalogue.querySelector('.intro .summary').textContent = photo ? "Chaque matin, une nouvelle photo de Papa apparaît. Avec Mimi, retrouve le fil bleu et apprends l’invocation du réveil." : "Sous la tente, Aya veut dire l’invocation du coucher toute seule. Mais qui est la petite fille qui hésite sur les mêmes mots qu’elle ?";
    catalogue.querySelector('.special').hidden = true;
    document.getElementById('list-title').textContent = 'Les 6 épisodes';
    const card = document.getElementById('invocation');
    const audio = document.getElementById('dua-audio');
    const listen = document.getElementById('listen-dua');
    const label = listen.lastElementChild;
    const practice = document.getElementById('practice');
    const prompt = document.getElementById('practice-prompt');
    if (photo) {
      card.querySelector('#dua-title').textContent = 'Au réveil';
      card.querySelector('.night-ar').textContent = 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ';
      card.querySelector('.phonetic').textContent = 'Al-hamdou lillâhi alladhî ahyânâ ba‘da mâ amâtanâ wa ilayhi n-nouchour.';
      card.querySelector('.meaning').textContent = '« Louange à Allah qui nous a rendu la vie après nous avoir fait mourir, et c’est vers Lui que se fera la résurrection. »';
      card.querySelector('small').textContent = 'Sahih al-Bukhari 6312';
      audio.src = 'photo/invocation.mp3';
      practice.hidden = true;
    }
    let hidden = false;
    const stop = () => {
      audio.pause();
      if (audio.currentTime) audio.currentTime = 0;
      listen.removeAttribute('data-playing');
      label.textContent = hidden ? 'Écouter le début' : 'Écouter avec Aya';
    };
    listen.onclick = async () => {
      if (!audio.paused) { stop(); return; }
      if (audio.error) audio.load();
      try {
        await audio.play();
        if (audio.paused) return;
        label.textContent = 'Arrêter';
        listen.setAttribute('data-playing','');
      } catch (error) {
        if (error.name !== 'AbortError') label.textContent = 'Réessayer l’écoute';
      }
    };
    practice.onclick = () => {
      hidden = !hidden;
      stop();
      audio.src = hidden ? 'nuit/debut.mp3' : 'nuit/invocation.mp3';
      card.querySelectorAll('.ending').forEach(el => { el.hidden = hidden; });
      card.querySelectorAll('.blank').forEach(el => { el.hidden = !hidden; });
      prompt.textContent = hidden ? 'Comment se termine l’invocation ?' : 'Essaie maintenant de la dire en entier.';
      practice.textContent = hidden ? 'Je vérifie' : 'Je cache la fin';
    };
    audio.addEventListener('ended',stop);
    audio.addEventListener('pause',() => {
      if (audio.paused) {
        listen.removeAttribute('data-playing');
        label.textContent = hidden ? 'Écouter le début' : 'Écouter avec Aya';
      }
    });
    window.addEventListener('pagehide',stop);
    document.addEventListener('km-app-inactive',stop);
    card.hidden = false;
  }
  function renderShelf() {
    const list = document.getElementById('episodes');
    const start = document.getElementById('start');
    const last = saved('story.'+slug+'.last.v1');
    const resume = Number.isInteger(last) && last >= 1 && last <= episodes.length;
    start.href = href(resume ? last : 1);
    start.firstElementChild.textContent = resume ? 'Reprendre l’épisode ' + last : illustrated ? 'Commencer l’histoire' : 'Commencer le premier soir';
    list.replaceChildren();
    episodes.forEach(([title],index) => {
      const n = index + 1;
      const link = document.createElement('a');
      link.href = href(n);
      const label = tag('span','', 'chapter-copy');
      label.append(tag('strong',title));
      const part = saved('story.reading.'+slug+'-'+n+'.v1');
      const seconds = saved('story.position.'+slug+'-'+n+'.v1');
      const marks = illustrated ? ['Épisode '+n,durations[index]] : n <= 3 ? ['Soir '+n,durations[index]] : [durations[index]];
      if (part > 0) marks.push('Partie ' + (part+1));
      if (seconds > 0) marks.push('Écoute à '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
      label.append(tag('small',marks.join(' · ')));
      const access = n < 4 ? tag('span','Gratuit','free') : tag('span','Abonné','family');
      const arrow = tag('span','›','arrow');
      arrow.setAttribute('aria-hidden','true');
      if (illustrated) {
        const image = document.createElement('img');
        image.src = slug+'/'+n+'.webp';
        image.alt = '';
        image.loading = 'lazy';
        image.width = image.height = 64;
        link.append(image,label,access,arrow);
      } else link.append(tag('span',n,'number'),label,access,arrow);
      const li = document.createElement('li');
      li.append(link);
      list.append(li);
    });
    document.getElementById('ines-link').href = href('ines');
  }
  if (!(illustrated ? /^[1-6]$/ : /^(?:[1-5]|ines)$/).test(id || '')) {
    if (illustrated) setupNight();
    else {
      document.getElementById('night-link').href = href(null,'nuit');
      document.getElementById('photo-first').href = href(1,'photo');
      document.getElementById('photo-link-details').href = href(null,'photo')+'#invocation';
    }
    renderShelf();
    window.addEventListener('pageshow', event => { if (event.persisted) renderShelf(); });
    return;
  }
  catalogue.hidden = true;
  story.hidden = false;
  document.querySelector('.all-stories').href = href();
  if (illustrated) {
    document.querySelector('.all-stories').textContent = '‹ Les 6 épisodes';
    const reminder = story.querySelector('.night-reminder');
    reminder.href = href()+'#invocation';
    reminder.hidden = false;
  }
  const episode = episodes[number-1];
  const title = special ? 'La blague qu’Inès voulait raconter' : episode[0];
  document.title = title + ' · Kawaii Muslim Story';
  const storageId = special ? 'ines' : slug+'-'+number;
  let objectUrl;
  let clientReady;
  const listening = window.KMStoryListening?.(storageId, getSession);
  let leaving = false;
  const controller = new AbortController();
  const signal = controller.signal;

  function script(src) {
    return new Promise((resolve,reject) => {
      const node = document.createElement('script');
      node.src = src;
      node.onload = resolve;
      node.onerror = reject;
      document.head.append(node);
    });
  }
  async function getSession() {
    if (params.get('guest') === '1' || sessionStorage.getItem('km-guest-mode') === '1') {
      throw new Error('signin');
    }
    if (!clientReady) {
      clientReady = Promise.all([
        window.supabase ? null : script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'),
        window.KM_CONFIG ? null : script('/km-config.js')
      ]).then(() => window.supabase.createClient(window.KM_CONFIG.supabaseUrl,window.KM_CONFIG.supabaseAnonKey))
        .catch(error => { clientReady = null; throw error; });
    }
    const client = await clientReady;
    const session = await client.auth.getSession();
    if (session.error) throw session.error;
    return session.data.session;
  }
  async function loadPremium(audio = false) {
    const token = (await getSession())?.access_token;
    if (!token) throw new Error('signin');
    const headers = {Authorization:'Bearer '+token};
    const child = window.KM_CONFIG.currentChildId?.();
    if (child) headers['X-KMW-Child-Profile'] = child;
    const url = '/api/story?' + (illustrated ? 'serie='+slug+'&' : '') + 'episode=' + number + (audio ? '&audio=1' : '');
    const response = await fetch(url,{method:'POST',headers,cache:'no-store',signal});
    if (response.status === 401) throw new Error('signin');
    if (response.status === 403) throw new Error('subscribe');
    if (!response.ok) throw new Error('unavailable');
    return response;
  }

  function showFamilyOffer(signedOut) {
    // Resume only this episode, never guest mode or other incoming parameters.
    const next = encodeURIComponent(base+(illustrated ? '?serie='+slug+'&episode=' : '?episode=')+number);
    const apple = Boolean(window.KMApple || window.webkit?.messageHandlers?.kmShell);
    const offer = tag('section','','family-offer');
    offer.append(
      tag('h2','Pour les parents'),
      tag('p',illustrated
        ? 'Avec l’abonnement Famille, écoutez ou lisez ensemble les épisodes 4, 5 et 6 de « '+seriesTitle+' ».'
        : 'Avec l’abonnement Famille, écoutez les épisodes 4 et 5 avec votre enfant, puis explorez les histoires des prophètes.'),
      tag('p', apple
        ? '7 jours gratuits pour les nouveaux abonnés éligibles. Apple indique le prix avant confirmation. Renouvellement mensuel automatique, annulable dans les réglages Apple.'
        : '7 jours gratuits si vous êtes éligible. Carte bancaire requise. Puis 4,99 € par mois pour un enfant. Renouvellement automatique sauf annulation avant le 8ᵉ jour.', 'family-terms')
    );
    if (apple) {
      const button = tag('button','Voir les formules Apple','play');
      button.type = 'button';
      button.setAttribute('aria-haspopup','dialog');
      const error = tag('p','','family-terms');
      error.hidden = true;
      button.onclick = async () => {
        button.disabled = true;
        report('trial_click');
        error.hidden = true;
        try {
          const { openAppleOffer } = await import('/km-apple-offer.js?v=aya-nuit1');
          await openAppleOffer();
        } catch {
          error.textContent = 'Impossible d’ouvrir les formules Apple. Vérifiez votre connexion et réessayez.';
          error.hidden = false;
        } finally {
          button.disabled = false;
        }
      };
      offer.append(button,error);
    } else {
      const link = tag('a',signedOut ? 'Essayer 7 jours gratuitement' : 'Voir les formules Famille','play');
      link.href = campaignLink(signedOut ? '/Inscription.dc.html?essai=1&next='+next+'#signupForm'
                                         : '/Compte.dc.html?abonnement=requis&next='+next);
      link.onclick = () => report('trial_click');
      offer.append(link);
    }
    const actions = tag('div','','family-links');
    if (signedOut) {
      const login = tag('a','Se connecter');
      login.href = campaignLink('/Connexion.dc.html?next='+next);
      actions.append(login);
    }
    const free = tag('a','Revoir les 3 épisodes gratuits');
    free.href = href() + '#list-title';
    actions.append(free);
    notice.append(tag('p',episode[1],'family-teaser'),offer,actions);
  }

  function showNotice(reason) {
    const locked = reason === 'signin' || reason === 'subscribe';
    notice.replaceChildren(tag('p',special ? 'Hors-série' : 'Épisode '+number,'series'),tag('h1',title));
    if (locked) {
      showFamilyOffer(reason === 'signin');
    } else {
      notice.append(tag('p','Impossible d’ouvrir cette histoire pour le moment.'));
      const retry = tag('button','Réessayer','play');
      retry.onclick = () => location.reload();
      notice.append(retry);
    }
    notice.hidden = false;
    if (locked && number === 4) report('offer_4');
    if (premium && reason === 'subscribe') listening?.access('blocked');
  }

  function prepareEvening(article,next) {
    article.dataset.evening = String(number);
    // Keep the link in the parent section after the story, outside native apps.
    // Always start at evening one, with no profile, previous source or session data.
    if (!window.KMApple && !window.webkit?.messageHandlers?.kmShell) {
      const relay = article.querySelector('.parent-link');
      const copy = article.querySelector('.copy-series');
      const feedback = article.querySelector('.copy-feedback');
      const address = article.querySelector('.copy-address');
      relay.hidden = false;
      copy.onclick = async () => {
        const url = illustrated
          ? 'https://www.kawaiimuslimworld.com'+base+'?serie='+slug+'&utm_source=partage'
          : 'https://www.kawaiimuslimworld.com/aya?utm_source=partage';
        if (copy.disabled) return;
        copy.disabled = true;
        address.hidden = true;
        try {
          await window.navigator.clipboard.writeText(url);
          feedback.textContent = illustrated ? 'Lien copié. Il ouvre la série et son invocation.' : 'Lien copié. Il ouvre le premier épisode sans inscription.';
        } catch {
          feedback.textContent = 'Sélectionnez ce lien et choisissez « Copier ».';
          address.value = url;
          address.hidden = false;
          address.focus();
          address.select();
        } finally {
          feedback.hidden = false;
          copy.disabled = false;
        }
      };
    }
    if (illustrated) return;
    const path = article.querySelector('.evening-path');
    path.hidden = false;
    for (let n=1;n<=3;n++) {
      const step = tag('a','Soir '+n);
      step.href = href(n);
      step.setAttribute?.('aria-label','Soir '+n+' · '+episodes[n-1][0]);
      if (n===number) step.setAttribute?.('aria-current','step');
      path.append(step);
    }
    path.append(tag('span','Gratuit · Sans compte','evening-access'));
    article.querySelector('.series').textContent = 'Le mystère des bonnes actions';
    article.querySelector('.summary').append(tag('span',durations[number-1],'evening-length'));
    const question = article.querySelector('.evening-question');
    question.querySelector('p').textContent = questions[number-1];
    question.hidden = false;
    if (number<3) {
      next.textContent = 'Soir '+(number+1)+' · '+episodes[number][0]+' →';
    } else {
      article.querySelector('.evening-family').hidden = false;
      next.textContent = 'Épisode 4 avec Famille →';
      const free = article.querySelector('.free-alternative');
      free.href = href('ines');
      free.hidden = false;
    }
  }

  function prepareNight(article,next,data) {
    if (!premium) prepareEvening(article,next);
    article.dataset.evening = String(number);
    const path = article.querySelector('.evening-path');
    path.hidden = false;
    path.setAttribute('aria-label','Les six épisodes');
    episodes.forEach(([name],index) => {
      const n = index + 1;
      const link = tag('a',String(n));
      link.href = href(n);
      link.setAttribute('aria-label','Épisode '+n+' · '+name+(n>3 ? ' · Famille' : ' · Gratuit'));
      if (number === n) link.setAttribute('aria-current','step');
      if (n>3) link.className = 'member-step';
      path.append(link);
    });
    article.querySelector('.summary').append(tag('span',durations[number-1]+(premium ? ' · Famille' : ' · Gratuit'),'evening-length'));
    const question = article.querySelector('.evening-question');
    question.querySelector('p').textContent = data.question;
    question.hidden = !data.question;
    if (number === 3) {
      const family = article.querySelector('.evening-family');
      family.textContent = 'Pour les parents · Les épisodes 4 à 6 sont inclus dans l’abonnement Famille.';
      family.hidden = false;
      const free = article.querySelector('.free-alternative');
      free.href = href(1,false);
      free.textContent = 'Écouter gratuitement Le mystère des bonnes actions';
      free.hidden = false;
    }
    if (number === 6) {
      next.textContent = 'Redire l’invocation avec Aya';
      next.href = href()+'#invocation';
      const other = article.querySelector('.free-alternative');
      other.href = href(null,false);
      other.textContent = 'Toutes les histoires';
      other.hidden = false;
    }
  }

  function populate(article,data) {
    const scenes = data.scenes;
    article.querySelector('.series').textContent = seriesTitle+' · Épisode '+number+' sur '+episodes.length;
    article.querySelector('h1').textContent = title;
    article.querySelector('.summary').textContent = episode[1];
    const cover = article.querySelector('img');
    cover.src = illustrated ? slug+'/'+number+'.webp' : 'mystere.webp';
    cover.alt = illustrated ? (data.alt || title) : 'Aya, Mimi et l’enveloppe rose';
    const pages = article.querySelector('.pages');
    pages.replaceChildren();
    if (!Array.isArray(scenes) || !scenes.length) throw new Error('empty');
    for (const scene of scenes) {
      if (!scene.title || !Array.isArray(scene.lines) || !scene.lines.length) throw new Error('scene');
      scene.lines.forEach(({role,text},index) => {
        if (typeof text !== 'string' || !text.trim()) throw new Error('line');
        const dialogue = role !== 'Narration';
        const line = tag('p',dialogue ? '— '+text : text,dialogue ? 'dialogue' : '');
        if (index === 0) line.dataset.scene = scene.title;
        pages.append(line);
      });
    }
    const next = article.querySelector('#follow-link');
    next.href = href(number < episodes.length ? number+1 : null);
    next.textContent = number === episodes.length ? 'Toutes les histoires' : 'Épisode '+(number+1)+(number >= 3 ? ' · Famille' : '')+' →';
    if (illustrated) prepareNight(article,next,data);
    else if (!premium) prepareEvening(article,next);
  }

  async function preparePrivateAudio() {
    const status = document.getElementById('audio-status');
    status.hidden = false;
    status.textContent = 'Préparation de l’audio…';
    try {
      const response = await loadPremium(true);
      const blob = await response.blob();
      if (leaving) return;
      if (!blob.size || !blob.type.startsWith('audio/')) throw new Error('media');
      objectUrl = URL.createObjectURL(blob);
      window.KMStoryPlayer.enableAudio(storageId,objectUrl);
      status.hidden = true;
    } catch {
      if (leaving) return;
      status.textContent = 'L’audio ne s’est pas chargé. ';
      const retry = tag('button','Réessayer','rewind');
      retry.onclick = preparePrivateAudio;
      status.append(retry);
    }
  }

  async function open() {
    const timer = setTimeout(() => {
      leaving = true;
      controller.abort();
      showNotice('unavailable');
    },25000);
    try {
      const article = document.getElementById('reader').content.querySelector('article').cloneNode(true);
      let hasAudio = special;
      if (!special) {
        const response = premium ? await loadPremium() : await fetch((illustrated ? slug+'/' : 'episode-')+number+'.json',{signal});
        if (!response.ok) throw new Error('unavailable');
        const data = await response.json();
        if (leaving) return;
        populate(article,data);
        hasAudio = data.audio === true;
      }
      if (leaving) return;
      story.append(article);
      notice.hidden = true;
      window.KMStoryPlayer.enableReading(storageId,hasAudio);
      if (hasAudio) {
        if (premium) preparePrivateAudio();
        else window.KMStoryPlayer.enableAudio(storageId,special ? 'la-blague-d-ines.m4a' : (illustrated ? slug+'/' : 'episode-')+number+'.m4a');
        listening?.attach(document.getElementById('audio'));
      }
      if (!special) {
        try {
          progress?.storage.setItem('story.'+slug+'.last.v1',number);
          progress?.storage.setItem('story.latest.series.v1',slug);
        } catch {}
      }
      progress?.remember(location.href,'Kawaii Muslim Story');
      if (premium) listening?.access('opened');
    } catch (error) {
      if (!leaving) showNotice(error.message);
    } finally { clearTimeout(timer); }
  }
  if (premium) {
    window.addEventListener('pagehide', () => {
      leaving = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      story.querySelector('article')?.remove();
    });
    window.addEventListener('pageshow',event => { if (event.persisted) location.reload(); });
  }
  open();
})();
