/* Preserve the identifiers used by existing bookmarks. New checks transfer a rule
   to another word, even if the original course reused the guided example. */
(() => {
  'use strict';
  const letters = window.ReadArabic.letters;
  const alphabet = window.KMCurriculum.units.slice(0, 2).flatMap(unit => unit.missions);
  const clue = new Map(alphabet.map(mission => [mission.tasks[0].letter, mission.tasks[1].explain]));
  const vowels = ['َ', 'ِ', 'ُ'];
  const vowelNames = ['a', 'i', 'ou'];
  const forms = new Map(window.KMCurriculum.units[6].missions.flatMap(mission =>
    mission.tasks.flatMap(task => task.forms || []).map(form => [form.shapes[0], form.shapes])
  ));

  function question(id, title, ar, answer, others, explain, latin = false) {
    return {id, kind:'choice', check:true, title, ar, answer, options:[answer, ...others], explain, latin};
  }

  function recognize(mission, checks, variant) {
    const n = mission.tasks[0].letter;
    const [glyph, name] = letters[n];
    const near = checks[0].pool.filter(number => number !== n);
    const far = checks[2].pool.filter(number => number !== n);
    const pool = variant ? [n, near[0], ...far] : checks[0].pool;
    checks[0] = {...checks[0], pool:[...new Set(pool)].slice(0, 3)};
    const names = (variant ? far : near).map(number => letters[number][1]);
    checks[1] = question(checks[1].id, 'Comment s’appelle cette lettre ?', glyph, name,
      names, clue.get(n), true);
    // Individual, unjoined letters keep this test accessible before connected forms.
    const [a, b, c] = [...new Set([...near, ...far, (n + 4) % 28, (n + 9) % 28])]
      .filter(index => index !== n).map(index => letters[index][0]);
    const target = variant ? [a, glyph] : [glyph, b];
    checks[2] = question(checks[2].id, 'Dans quelle paire vois-tu '+name+' ?', '',
      target.join(' '), [a+' '+b, c+' '+a], 'Repère '+glyph+' dans la paire. '+clue.get(n));
  }

  const recorded = [1, 2, 22, 23, 24];
  function listenAgain(check, n, vowel) {
    // Use another recorded consonant carrying the same vowel on the next visit.
    const next = recorded[(recorded.indexOf(n) + 1) % recorded.length];
    const options = vowels.map(mark => letters[next][0] + mark);
    return {...check, audio:'sound-'+String(next+1).padStart(2,'0')+'-'+['a','i','u'][vowel],
      options, answer:options[vowel],
      explain:'Avec '+letters[next][1]+', le signe de « '+vowelNames[vowel]+' » donne '+options[vowel]+'.'};
  }

  function shortSounds(mission, checks, variant) {
    const {n, m} = mission.tasks[1];
    const vowel = vowels.indexOf(m);
    const other = recorded[(recorded.indexOf(n) + 1 + variant) % recorded.length];
    const glyph = letters[other][0];
    const examples = vowels.map(mark => glyph + mark);
    const sign = ['un trait au-dessus', 'un trait en dessous', 'une petite boucle au-dessus'][vowel];
    checks[2] = question(checks[2].id, 'Où entends-tu aussi « '+vowelNames[vowel]+' » ?', '',
      examples[vowel], examples.filter((_, i) => i !== vowel),
      'La lettre change. Cherche '+sign+' pour garder le son « '+vowelNames[vowel]+' ».');
    if (variant) {
      checks[0] = listenAgain(checks[0], n, vowel);
      const current = letters[n][0];
      checks[1] = question(checks[1].id, 'Quel son ajoute le signe ?', current+m,
        vowelNames[vowel], vowelNames.filter((_, i) => i !== vowel), 'Cherche '+sign+'.', true);
    }
  }

  const longExamples = [
    [['دَار','دَا'],['نَار','نَا'],['سَاعَة','سَا'],['جَار','جَا']],
    [['فِيل','فِي'],['دِيك','دِي'],['رِيش','رِي'],['عِيد','عِي']],
    [['سُوق','سُو'],['فُول','فُو'],['حُوت','حُو'],['تُوت','تُو']]
  ];
  const signs = {
    10:[['نَجْم','ج'],['بَحْر','ح'],['خُبْز','ب'],['مَكْتَب','ك'],['بَدْر','د'],['دَرْس','ر']],
    11:[['جَدّ','د'],['تُفَّاح','ف'],['سُكَّر','ك'],['سَيَّارَة','ي'],['دُبّ','ب'],['مُعَلِّم','ل']]
  };

  function longSounds(mission, checks, variant) {
    const [, type, index] = mission.id.split('-').map(Number);
    const [word, sound] = longExamples[type][(index + variant) % longExamples[type].length];
    const first = sound[0], mark = vowels[type], extra = sound.at(-1);
    const long = ['â','î','oû'][type];
    const explanation = 'Dans '+word+', le signe de '+first+' et la lettre '+extra+' donnent ensemble « '+long+' ».';
    checks[0] = question(checks[0].id, 'Quel morceau porte le son long « '+long+' » ?', word,
      sound, [first+mark, first+vowels[(type+1)%3]], explanation);
    const target = variant ? sound : first+mark;
    checks[1] = question(checks[1].id, 'Ce son est-il long ou court ?', target,
      variant ? 'Long':'Court', [variant ? 'Court':'Long', 'Sans voyelle'],
      variant ? explanation : 'Ici, il manque la lettre '+extra+' qui prolonge le son.', true);
    if (variant) {
      const [another] = longExamples[type][(index + 2) % longExamples[type].length];
      checks[2] = {...checks[2], ar:another, explain:'Dans '+another+', la lettre '+extra+' prolonge le son « '+vowelNames[type]+' ».'};
    }
  }

  function consonants(mission, checks, variant) {
    const [word, letter] = signs[mission.unit][Number(mission.id.split('-')[1])+variant*3];
    const doubled = mission.unit === 11;
    const choices = [...new Set([...word.replace(/[ً-ْ]/g,''), 'ف', 'م', 'ق'])].filter(c => c !== letter);
    const rule = doubled ? 'La chadda indique une consonne double.' : 'Le soukoun indique une consonne sans voyelle.';
    checks[0] = question(checks[0].id, doubled?'Quelle lettre faut-il doubler ?':'Quelle lettre porte le soukoun ?',
      word, letter, choices.slice(0, 2), rule+' Repère le signe au-dessus de '+letter+'.');
    if (variant) {
      checks[1] = question(checks[1].id, 'Comment lire la lettre '+letter+' dans ce mot ?', word,
        doubled?'La doubler':'Sans ajouter de voyelle',
        [doubled?'Sans la prononcer':'La doubler', 'Avec un son long « â »'], rule, true);
      const sign = doubled?'ّ':'ْ';
      checks[2] = question(checks[2].id, 'Quel signe retrouve-t-on dans ce mot ?', word,
        letter+sign, [letter+(doubled?'ْ':'ّ'), letter+'ِ'], rule);
    }
  }

  const specialExamples = {
    hamza:[
      ['Quel mot commence par une hamza sous Alif ?', 'إِبْرَة', 'أَسَد', 'بَحْر', 'Dans إ, la hamza se trouve sous la tige.'],
      ['Où vois-tu une hamza sur Wâw ?', 'سُؤَال', 'مَاء', 'أَمَل', 'Dans ؤ, on voit une hamza posée sur و.']
    ],
    taa:[
      ['Quel mot se termine par un tâ marboûṭa ?', 'وَرْدَة', 'بَيْت', 'وَجْه', 'Cherche la forme arrondie et les deux points de ة.'],
      ['Quel mot finit par ة ?', 'مَدْرَسَة', 'بِنْت', 'مِيَاه', 'Regarde à gauche du mot. Dans ـة, les deux points sont au-dessus de la boucle.']
    ],
    maqsura:[
      ['Où le son â s’écrit-il avec un alif sans points ?', 'هُدَى', 'فِي', 'عَصَا', 'Le dernier signe de هُدَى est ى, sans points.'],
      ['Quel mot finit par un alif maqṣoûra ?', 'مَشَى', 'كُرْسِيّ', 'دَعَا', 'Dans مَشَى, la dernière lettre ى note un â long.']
    ],
    lamalif:[
      ['Où vois-tu Lâm suivi d’Alif ?', 'سَلَام', 'قَلَم', 'بَاب', 'Dans سَلَام, repère لَا entre les deux autres lettres.'],
      ['Où lis-tu lâ ?', 'لَاعِب', 'لَبَن', 'بَال', 'Dans لَاعِب, la fatḥa de Lâm est suivie d’Alif.']
    ],
    article:[
      ['Où entend-on le l de l’article ?', 'الْكِتَاب', 'النَّجْم', 'الدَّرْس', 'Dans الْكِتَاب, le l garde son soukoun. Les deux autres exemples portent une chadda après l’article.'],
      ['Où la lettre après l’article est-elle doublée ?', 'السَّمَك', 'الْقَلَم', 'الْوَلَد', 'Regarde la chadda sur س dans السَّمَك.']
    ],
    wasl:[
      ['Que lis-tu dans وَالْقَمَر en liaison ?', 'wal-qamar', 'wa-al-qamar', 'wa-qamar', 'Après وَ, la voyelle initiale de l’article disparaît et le l reste audible.'],
      ['Comment enchaîner وَالْكِتَاب ?', 'wal-kitâb', 'wa-al-kitâb', 'wa-kitâb', 'On enchaîne وَ directement avec le l de l’article devant ك.']
    ],
    madda:[
      ['Quel mot commence par un â long ?', 'آدَم', 'أَسَد', 'إِبْرَة', 'Dans آدَم, l’alif porte une madda.'],
      ['Quelle écriture comporte une madda ?', 'قُرْآن', 'كِتَاب', 'قَلَم', 'Regarde le petit signe ondulé sur آ dans قُرْآن.']
    ]
  };
  const signReview = {
    hamza:[
      ['Où se trouve la hamza dans ce mot ?', 'إِمَام', 'Sous la première lettre', 'Sur la première lettre', 'À la fin', 'Sur إ, la hamza se trouve sous Alif.', true],
      ['Quel mot finit par une hamza ?', '', 'سَمَاء', 'نَهَار', 'أَب', 'À gauche de سَمَاء, on trouve ء.']
    ],
    taa:[
      ['Quel mot se termine par un tâ lié ?', '', 'شَجَرَة', 'تُوت', 'وَلَد', 'La dernière lettre de شَجَرَة est ة, un tâ marboûṭa.'],
      ['Quelle est la dernière lettre ?', 'سَمَكَة', 'ة', 'ه', 'ت', 'Le tâ marboûṭa est attaché à la fin de سَمَكَة.']
    ],
    maqsura:[
      ['Quel son lis-tu à la fin ?', 'عَلَى', 'â', 'î', 'oû', 'Le ى sans points prolonge le son a.', true],
      ['Où lis-tu un alif maqṣoûra ?', '', 'سَعَى', 'سَمَاء', 'كُرْسِيّ', 'La dernière lettre de سَعَى est un ى sans points.']
    ],
    lamalif:[
      ['Quel mot commence par lâ ?', '', 'لَازِم', 'لِسَان', 'لَوْن', 'Dans لَازِم, Alif prolonge le a de Lâm.'],
      ['Quelles lettres forment la fin de ce mot ?', 'فَلَا', 'Lâm puis Alif', 'Alif puis Lâm', 'Lâm seul', 'En lisant de droite à gauche, tu termines par ل puis ا.', true]
    ],
    article:[
      ['Quelle lettre est doublée après l’article ?', 'التَّمْر', 'ت', 'م', 'ل', 'La chadda est sur ت après l’article.'],
      ['Où le l de l’article se prononce-t-il ?', '', 'الْوَرْد', 'الضَّوْء', 'الطِّفْل', 'Dans الْوَرْد, le l porte un soukoun et se fait entendre devant و.']
    ],
    wasl:[
      ['Comment lire وَأَنَا ?', '', 'wa-anâ', 'wanâ', 'anâ', 'La hamza sur أ reste prononcée après وَ.', true],
      ['Au début de la lecture, que lis-tu ?', 'الْبَيْت', 'al-bayt', 'l-bayt', 'bayt', 'Au début de la lecture, on prononce le a de l’article.', true]
    ],
    madda:[
      ['Quel son indique le petit alif sur ه ?', 'هٰذِهِ', 'Un a long', 'Un a bref', 'Un i long', 'La petite tige après ه prolonge la voyelle a.', true],
      ['Quelle est la première syllabe ?', 'ذٰلِكَ', 'dhâ', 'dhi', 'dhou', 'Le petit alif sur ذ prolonge le a.', true]
    ]
  };
  // Familiar spelling patterns in a new word for the independent rebuild.
  const transferWords = [
    ['نَاب', 'Une canine', 'nâb'], ['حُوت', 'Une baleine', 'ḥoût'],
    ['قَدَم', 'Un pied', 'qadam'], ['حِسَاب', 'Un calcul', 'ḥisâb'],
    ['سُور', 'Un mur', 'soûr'], ['طِين', 'De l’argile', 'ṭîn'],
    ['صُوف', 'De la laine', 'ṣoûf'], ['مِلْح', 'Du sel', 'milḥ'],
    ['زَيْت', 'De l’huile', 'zayt'], ['بَلَد', 'Un pays', 'balad'],
    ['دَرْس', 'Une leçon', 'dars'], ['حَجَر', 'Une pierre', 'ḥajar']
  ];
  const phrases = [
    ['هٰذَا كِتَابٌ.', 'كِتَابٌ', 'un livre', 'C’est un livre.', 'C’est une maison.'],
    ['هٰذَا بَيْتٌ.', 'بَيْتٌ', 'une maison', 'C’est une maison.', 'C’est un crayon.'],
    ['هٰذِهِ بِنْتٌ.', 'بِنْتٌ', 'une fille', 'C’est une fille.', 'C’est un chat.'],
    ['الْبَابُ كَبِيرٌ.', 'الْبَابُ', 'la porte', 'La porte est grande.', 'La maison est grande.'],
    ['فِي الْبَيْتِ قَلَمٌ.', 'قَلَمٌ', 'un crayon', 'Il y a un crayon dans la maison.', 'Le crayon est grand.'],
    ['فِي الْبَيْتِ كِتَابٌ.', 'كِتَابٌ', 'un livre', 'Il y a un livre dans la maison.', 'La maison est grande.'],
    ['هٰذَا وَلَدٌ.', 'وَلَدٌ', 'un garçon', 'C’est un garçon.', 'C’est un chat.'],
    ['هٰذَا قَمَرٌ.', 'قَمَرٌ', 'une lune', 'C’est une lune.', 'C’est une maison.'],
    ['هٰذِهِ شَمْسٌ.', 'شَمْسٌ', 'un soleil', 'C’est un soleil.', 'C’est une fille.'],
    ['الْكِتَابُ كَبِيرٌ.', 'الْكِتَابُ', 'le livre', 'Le livre est grand.', 'La porte est grande.'],
    ['فِي الْبَيْتِ بِنْتٌ.', 'بِنْتٌ', 'une fille', 'Il y a une fille dans la maison.', 'La maison est grande.'],
    ['فِي الْبَيْتِ بَابٌ.', 'بَابٌ', 'une porte', 'Il y a une porte dans la maison.', 'La porte est grande.']
  ];
  function sentences(mission, checks, variant) {
    const index = Number(mission.id.split('-')[1]);
    const [sentence, noun, meaning, translation, contrast] = phrases[index + 6*variant];
    const words = sentence.slice(0,-1).split(' ');
    const others = [...new Set([...words,'نُورٌ','قَلَمٌ','بِنْتٌ'])];
    const clue = noun+' signifie « '+meaning+' ».';
    checks[0] = question(checks[0].id, 'Quel mot signifie « '+meaning+' » ?', sentence,
      noun, others.filter(w => w !== noun).slice(0,2), clue);
    checks[1] = question(checks[1].id, 'Que comprends-tu ?', sentence,
      translation, [contrast, 'La lune est grande.'], clue+' '+translation, true);
    const last = words.at(-1);
    checks[2] = question(checks[2].id, 'Quel mot lis-tu en dernier ?', sentence,
      last, others.filter(w => w !== last).slice(0,2), 'Commence à droite. Tu termines à gauche, juste avant le point.');
  }

  function tasksFor(mission, variant) {
    if (mission.alternate) return variant ? mission.tasks.filter(t => !t.check).concat(mission.alternate) : mission.tasks;
    const introduction = mission.tasks.filter(t => !t.check);
    const checks = mission.tasks.filter(t => t.check);
    const unit = mission.unit;
    if (unit <= 1) recognize(mission, checks, variant);
    else if (unit <= 4) shortSounds(mission, checks, variant);
    else if (unit === 5) {
      // The order of the three recordings must not teach the answer sequence.
      const offset = variant ? 2 : 1;
      checks.push(...checks.splice(0,offset));
      const index = checks.findIndex(check => check.id.endsWith(':2'));
      const first = checks[index];
      checks[index] = question(first.id, 'Quelle syllabe porte le même signe ?', (variant?'ر':'د')+first.answer.at(-1),
        first.answer, first.options.filter(option => option !== first.answer), first.explain);
      if (variant) {
        const n = Number(mission.id.split('-')[1]);
        checks.forEach((check,i) => {
          if (check.audio) checks[i] = listenAgain(check, n, vowels.indexOf(check.answer.at(-1)));
        });
      }
    } else if (unit === 6) {
      checks.forEach((check,i) => {
        const slots = forms.get(check.answer);
        if (!slots) return;
        const alternatives = [...new Set(slots.slice(1))].filter(form => form !== check.ar &&
          !introduction.some(item => item.kind==='choice' && item.ar===form && item.answer===check.answer));
        const word = {م:'فَم', ا:'هُنَا', د:'يَد', ذ:'أَخَذ', ر:'قَمَر', ز:'خُبْز', و:'يَدْعُو'}[check.answer];
        const repeated = checks.slice(0,i).some(previous => previous.answer === check.answer);
        if (word && (repeated || (variant && alternatives.length < 2))) {
          checks[i] = {...check, ar:repeated && !variant ? 'قَلَم' : word, title:'Quelle est la dernière lettre de ce mot ?',
            explain:'Observe la lettre tout à gauche. '+check.explain};
        } else {
          checks[i] = {...check, ar:alternatives[variant % alternatives.length] || slots[3]};
        }
      });
    } else if (unit <= 9) longSounds(mission, checks, variant);
    else if (unit <= 11) consonants(mission, checks, variant);
    else if (unit === 12) {
      const n = Number(mission.id.split('-')[1]);
      const base = variant ? 'بَيْت' : 'كِتَاب';
      const ending = ['ًا','ٍ','ٌ'][n];
      checks[0] = {...checks[0], title:'Quelle fin entends-tu en lecture liée ?', ar:base+ending};
      if (variant) {
        const endings = ['ًا','ٍ','ٌ'];
        const endingSound = ['an', 'in', 'oun'][n];
        checks[1] = {...checks[1], title:'Quel mot finit par « '+endingSound+' » en lecture liée ?',
          answer:'قَمَر'+ending, options:endings.map(mark => 'قَمَر'+mark)};
        checks[2] = {...checks[2], title:'Quel signe vois-tu à la fin de ce mot ?', ar:'وَلَد'+ending};
      }
    } else if (unit === 13) {
      const key = mission.id.slice('special-'.length);
      const [title, answer, a, b, explain] = specialExamples[key][variant];
      checks[0] = question(checks[0].id, title, '', answer, [a,b], explain, key==='wasl');
      if (variant) {
        signReview[key].forEach(([title, ar, answer, a, b, hint, latin],i) => {
          checks[i+1] = question(checks[i+1].id, title, ar, answer, [a,b], hint, latin);
        });
      }
    } else if (unit === 14) {
      const {ar,fr,parts} = checks.at(-1).w;
      const position = variant ? parts.length - 1 : 0;
      const answer = parts[position];
      const distractors = [...new Set([...parts, 'لَ','سَ','مِ'])].filter(x => x !== answer).slice(0,2);
      checks[0] = question(checks[0].id, variant ? 'Comment se termine ce mot ?':'Comment commence ce mot ?',
        ar, answer, distractors, 'Pour lire ce mot, commence à droite et termine à gauche.');
      if (variant) {
        const index = Number(mission.id.split('-')[1]);
        const words = window.KMCurriculum.units[14].missions;
        const alternatives = [1,3].map(offset => words[(index+offset)%words.length].tasks[0].ar);
        checks[1] = question(checks[1].id, 'Quel mot signifie « '+fr.toLowerCase()+' » ?', '',
          ar, alternatives, ar+' signifie « '+fr.toLowerCase()+' ».');
        const [word, meaning, phon] = transferWords[index];
        const w = {ar:word, fr:meaning, phon, parts:word.match(/[^ً-ْ][ً-ْ]*/gu)};
        checks[2] = {...checks[2], title:'Construis « '+phon+' »', w, audio:null,
          explain:'Lis de droite à gauche. '+word+' signifie « '+meaning.toLowerCase()+' ».'};
      }
    } else if (unit === 15) sentences(mission, checks, variant);
    return introduction.concat(checks);
  }
  window.KMReadingPractice = {tasksFor};
})();
