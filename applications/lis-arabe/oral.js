/* Read a new item before hearing it. Only a listening adult can report
   independent reading. No microphone, automatic rating or written score. */
(() => {
  'use strict';
  const pairs = {
    'word-0': [['تَاج', 'Une couronne'], ['غَار', 'Une grotte']],
    'word-1': [['عُود', 'Un bâton'], ['بُوق', 'Une trompette']],
    'word-2': [['سَمَك', 'Du poisson'], ['فَرَس', 'Un cheval']],
    'word-3': [['سِتَار', 'Un rideau'], ['خِتَام', 'La fin']],
    'word-4': [['طُوب', 'Des briques'], ['رُوح', 'Une âme']],
    'word-5': [['طِيب', 'Du parfum'], ['رِيم', 'Une gazelle blanche']],
    'word-6': [['بُوم', 'Des hiboux'], ['دُود', 'Des vers']],
    'word-7': [['حِبْر', 'De l’encre'], ['قِرْد', 'Un singe']],
    'word-8': [['ضَيْف', 'Un invité'], ['غَيْم', 'Des nuages']],
    'word-9': [['بَصَل', 'Des oignons'], ['خَشَب', 'Du bois']],
    'word-10': [['رَمْل', 'Du sable'], ['كَلْب', 'Un chien']],
    'word-11': [['حَبَل', 'Une corde'], ['بَطَل', 'Un héros']],
    'sentence-0': [
      ['هٰذَا تَاجٌ.', 'Voici une couronne.'],
      ['هٰذَا جَبَلٌ.', 'Voici une montagne.']
    ],
    'sentence-1': [
      ['هٰذَا حُوتٌ.', 'Voici une baleine.'],
      ['هٰذَا مِفْتَاحٌ.', 'Voici une clé.']
    ],
    'sentence-2': [
      ['هٰذِهِ كُرَةٌ.', 'Voici un ballon.'],
      ['هٰذِهِ سَاعَةٌ.', 'Voici une horloge.']
    ],
    'sentence-3': [
      ['الْقَلَمُ طَوِيلٌ.', 'Le crayon est long.'],
      ['الْجَبَلُ عَالٍ.', 'La montagne est haute.']
    ],
    'sentence-4': [
      ['فِي الْبَحْرِ حُوتٌ.', 'Il y a une baleine dans la mer.'],
      ['فِي الْكِتَابِ رَسْمٌ.', 'Il y a un dessin dans le livre.']
    ],
    'sentence-5': [
      ['فِي الْحَقِيبَةِ تُفَّاحَةٌ.', 'Il y a une pomme dans le sac.'],
      ['فِي الْحَدِيقَةِ شَجَرَةٌ.', 'Il y a un arbre dans le jardin.']
    ],
    'text-place': [
      ['الْخُبْزُ فِي السَّلَّةِ. السَّلَّةُ عَلَى الطَّاوِلَةِ.', 'Le pain est dans le panier posé sur la table.'],
      ['الْمِفْتَاحُ فِي الْعُلْبَةِ. الْعُلْبَةُ تَحْتَ السَّرِيرِ.', 'La clé est dans la boîte sous le lit.']
    ],
    'text-owner': [
      ['دَفْتَرُ سَعِيدٍ أَخْضَرُ. دَفْتَرُ سَلْمَى أَزْرَقُ.', 'Le cahier de Saïd est vert. Celui de Salma est bleu.'],
      ['ثَوْبُ خَالِدٍ جَدِيدٌ. ثَوْبُ عَلِيٍّ قَدِيمٌ.', 'Le vêtement de Khalid est neuf. Celui d’Ali est vieux.']
    ],
    'text-action': [
      ['قَطَفَتْ مَرْيَمُ وَرْدَةً. وَضَعَتْهَا فِي كَأْسٍ.', 'Mariam a cueilli une rose et l’a mise dans un verre.'],
      ['حَمَلَ حَسَنٌ السَّلَّةَ. فَتَحَ أَخُوهُ الْبَابَ.', 'Hassan a porté le panier. Son frère a ouvert la porte.']
    ],
    'text-time': [
      ['قَبْلَ أَنْ تَنَامَ هُدَى، رَتَّبَتْ كُتُبَهَا. ثُمَّ أَطْفَأَتِ الْمِصْبَاحَ.', 'Avant de dormir, Houda a rangé ses livres, puis éteint la lampe.'],
      ['بَعْدَ أَنْ غَسَلَ سَلِيمٌ يَدَيْهِ، جَلَسَ إِلَى الْمَائِدَةِ وَأَكَلَ حَسَاءَهُ.', 'Après avoir lavé ses mains, Salim s’est assis à table et a mangé sa soupe.']
    ],
    'text-reference': [
      ['رَأَى عُمَرُ عُصْفُورًا عَلَى الْغُصْنِ. صَوَّرَهُ ثُمَّ أَرَى أُخْتَهُ الصُّورَةَ.', 'Omar a photographié un oiseau sur une branche, puis a montré la photo à sa sœur.'],
      ['اِشْتَرَتْ آيَةُ هَدِيَّةً لِأُمِّهَا. لَفَّتْهَا بِوَرَقٍ مُلَوَّنٍ وَوَضَعَتْهَا فِي خِزَانَتِهَا.', 'Aya a emballé le cadeau de sa maman dans du papier coloré et l’a rangé dans son placard.']
    ],
    'text-reason': [
      ['أَخَذَتْ لَيْلَى مِظَلَّتَهَا لِأَنَّ السَّمَاءَ كَانَتْ مُلَبَّدَةً بِالْغُيُومِ.', 'Leïla a pris son parapluie parce que le ciel était couvert de nuages.'],
      ['نَسِيَ أَمِينٌ دَفْتَرَهُ فِي الْبَيْتِ، لِذٰلِكَ كَتَبَ الدَّرْسَ عَلَى وَرَقَةٍ.', 'Amine avait oublié son cahier chez lui. Il a donc écrit la leçon sur une feuille.']
    ],
    'text-notice': [
      ['تَفْتَحُ الْحَدِيقَةُ أَبْوَابَهَا كُلَّ يَوْمٍ فِي السَّاعَةِ الثَّامِنَةِ صَبَاحًا، إِلَّا يَوْمَ السَّبْتِ. فِي ذٰلِكَ الْيَوْمِ تَفْتَحُ عِنْدَ الظُّهْرِ.', 'Le parc ouvre à huit heures chaque matin, sauf le samedi où il ouvre à midi.'],
      ['يَبْدَأُ دَرْسُ السِّبَاحَةِ فِي السَّاعَةِ الرَّابِعَةِ بَعْدَ الظُّهْرِ. أَمَّا يَوْمَ الْجُمُعَةِ فَيَبْدَأُ فِي السَّاعَةِ الْخَامِسَةِ.', 'Le cours de natation commence à seize heures, sauf le vendredi où il commence à dix-sept heures.']
    ],
    'text-conditions': [
      ['ضَعْ حِذَاءَكَ عَلَى الرَّفِّ قَبْلَ الدُّخُولِ. إِذَا كَانَ الرَّفُّ مُمْتَلِئًا فَضَعْ حِذَاءَكَ فِي الصُّنْدُوقِ الْأَزْرَقِ.', 'Avant d’entrer, pose tes chaussures sur l’étagère. Si elle est pleine, mets-les dans la boîte bleue.'],
      ['خُذْ وَرَقَةً وَاكْتُبْ عَلَيْهَا اسْمَكَ. إِذَا لَمْ تَجِدْ قَلَمًا فَخُذْ وَاحِدًا مِنَ الْعُلْبَةِ، ثُمَّ أَعِدْهُ بَعْدَ الْكِتَابَةِ.', 'Prends une feuille et écris ton prénom dessus. Si tu ne trouves pas de crayon, prends-en un dans la boîte puis remets-le après avoir écrit.']
    ],
    'text-message': [
      ['يَا سَلْمَى، كُنَّا سَنَذْهَبُ إِلَى الْبَحْرِ صَبَاحًا. سَنَذْهَبُ بَعْدَ الْغَدَاءِ لِأَنَّ أَبِي سَيَعُودُ عِنْدَ الظُّهْرِ.', 'Salma, nous devions aller à la mer le matin. Nous irons après le déjeuner car mon père rentrera à midi.'],
      ['يَا خَالِدُ، تَغَيَّرَ مَكَانُ التَّدْرِيبِ. نَلْتَقِي فِي سَاحَةِ الْمَدْرَسَةِ بَدَلًا مِنَ الْمَلْعَبِ فِي السَّاعَةِ نَفْسِهَا.', 'Khalid, le lieu de l’entraînement a changé. Rendez-vous dans la cour de l’école au lieu du stade, à la même heure.']
    ],
    'text-implicit': [
      ['دَخَلَ سَعِيدٌ الْغُرْفَةَ فَوَجَدَ أَخَاهُ الصَّغِيرَ نَائِمًا. خَلَعَ حِذَاءَهُ وَحَمَلَهُ بِيَدِهِ. مَشَى عَلَى أَطْرَافِ أَصَابِعِهِ حَتَّى وَصَلَ إِلَى مَكْتَبِهِ، ثُمَّ جَلَسَ يَقْرَأُ فِي صَمْتٍ.', 'En voyant son petit frère endormi, Saïd a retiré ses chaussures. Il a marché sur la pointe des pieds jusqu’à son bureau, puis s’est assis pour lire en silence.'],
      ['عِنْدَ نِهَايَةِ السِّبَاقِ سَمِعَتْ نُورٌ صَوْتًا خَلْفَهَا. نَظَرَتْ فَرَأَتْ صَدِيقَتَهَا عَلَى الْأَرْضِ. عَادَتْ إِلَيْهَا وَمَدَّتْ لَهَا يَدَهَا، وَعَبَرَتَا خَطَّ النِّهَايَةِ مَعًا.', 'Près de l’arrivée, Nour a entendu un bruit derrière elle. Elle a vu son amie au sol, est revenue lui tendre la main et elles ont franchi la ligne ensemble.']
    ],
    'text-perspective': [
      ['أَرَادَتْ مَرْيَمُ أَنْ تَضَعَ الْأَزْهَارَ عِنْدَ الْبَابِ لِيَرَاهَا الزُّوَّارُ. قَالَ أَخُوهَا إِنَّ النَّبَاتَاتِ تَحْتَاجُ إِلَى الشَّمْسِ. فَاخْتَارَا نَافِذَةً مُشْمِسَةً يَرَاهَا كُلُّ مَنْ يَدْخُلُ الْبَيْتَ.', 'Mariam voulait montrer les fleurs aux visiteurs. Son frère rappelait leur besoin de soleil. Ensemble, ils ont choisi une fenêtre ensoleillée et visible depuis l’entrée.'],
      ['طَلَبَ بَعْضُ التَّلَامِيذِ وَقْتًا أَطْوَلَ لِلْقِرَاءَةِ. وَفَضَّلَ آخَرُونَ أَنْ يَرْسُمُوا. فَاقْتَرَحَتِ الْمُعَلِّمَةُ أَنْ يَقْرَأَ الْجَمِيعُ قِصَّةً قَصِيرَةً ثُمَّ يَرْسُمَ كُلٌّ مِنْهُمْ مَشْهَدًا مِنْهَا.', 'Certains élèves voulaient lire plus longtemps, d’autres préféraient dessiner. L’enseignante a proposé une histoire courte dont chacun illustrerait une scène.']
    ],
    'text-evidence': [
      ['فِي الشَّهْرِ الْمَاضِي زَارَ الْمَعْرِضَ خَمْسُونَ شَخْصًا. هٰذَا الشَّهْرَ دَخَلَ سَبْعُونَ شَخْصًا. رُبَّمَا جَذَبَتْهُمُ اللَّوْحَاتُ الْجَدِيدَةُ، وَلٰكِنَّنَا لَمْ نَسْأَلِ الزُّوَّارَ عَنْ سَبَبِ زِيَارَتِهِمْ.', 'Les visiteurs sont passés de cinquante à soixante-dix. Les nouveaux tableaux ont peut-être joué un rôle, mais les visiteurs n’ont pas été interrogés.'],
      ['زَرَعَتْ هِنْدٌ عَشْرَ بُذُورٍ فِي الْحَدِيقَةِ. بَعْدَ أُسْبُوعٍ نَبَتَتْ سَبْعُ بُذُورٍ فَقَطْ. ظَنَّ أَخُوهَا أَنَّ الطُّيُورَ أَكَلَتِ الْبُذُورَ الثَّلَاثَ الْبَاقِيَةَ، لٰكِنَّهُ لَمْ يَرَ طَائِرًا يَقْتَرِبُ مِنْهَا.', 'Sept graines sur dix ont germé. Le frère de Hind pense que les oiseaux ont mangé les trois autres, mais il n’en a vu aucun s’en approcher.']
    ]
  };

  function task(mission,variant=0) {
    if (!mission || !Object.hasOwn(pairs,mission.id)) return null;
    const [modelAr,meaning]=pairs[mission.id][variant===1?1:0];
    const word=mission.id.startsWith('word-');
    const plain=/^text-(notice|conditions|message|implicit|perspective|evidence)$/.test(mission.id);
    return {
      id:mission.id+':oral', kind:'oral', title:'À toi de lire à voix haute',
      ar:plain?modelAr.replace(/[\u064b-\u0652\u0670]/g,''):modelAr,
      word,modelAr,meaning,
      explain:word?'Commence à droite. Lis chaque son, puis relis le mot en entier.':
        'Suis les mots de droite à gauche. Fais une petite pause à chaque point.'
    };
  }

  const outcomes = {
    confirmed:'Lecture sans aide confirmée par l’adulte',
    help:'Lecture avec aide',
    retry:'Lecture à reprendre',
    solo:'Essai en solo · Sans validation orale'
  };

  function element(tag,name,text) {
    const node=document.createElement(tag);
    node.className=name;
    node.textContent=text;
    return node;
  }
  function button(label,attr,action,style='secondary') {
    const node=element('button',style,label);
    node.type='button';
    node.setAttribute('data-oral-'+attr,'');
    node.addEventListener('click',action);
    return node;
  }

  function render(root,exercise,{listen,finish}) {
    const passage=element('p','arabic oral-passage',exercise.ar);
    passage.lang='ar';
    passage.dir='rtl';
    if(exercise.word) passage.classList.add('oral-word');
    const panel=element('div','oral-step','');
    root.replaceChildren(passage,panel);
    let ended=false;

    function display(prompt,...controls) {
      const title=element('p','oral-prompt',prompt);
      title.tabIndex=-1;
      panel.replaceChildren(title,...controls);
      title.focus({preventScroll:true});
      if(panel.getBoundingClientRect().bottom>innerHeight) {
        panel.scrollIntoView({block:'nearest'});
      }
    }

    function report(status) {
      if(ended) return;
      ended=true;
      const outcome=element('strong','oral-outcome',outcomes[status]);
      outcome.dataset.oralOutcome=status;
      outcome.setAttribute('role','status');
      if(exercise.modelAr!==exercise.ar) passage.textContent=exercise.modelAr;
      const gloss=element('p','oral-meaning',exercise.meaning);
      panel.replaceChildren(outcome,gloss);
      if(listen) panel.append(button('Écouter et relire','listen',()=>listen(exercise.modelAr)));
      finish(status);
    }

    function result(label,status) {
      const control=button(label,'result',()=>report(status));
      control.dataset.oralResult=status;
      return control;
    }
    function adult() {
      const criteria=exercise.word?
        'Vérifiez les sons, les voyelles et leur durée. Laissez le temps de se corriger.':
        'Vérifiez les sons et l’ordre des mots. Acceptez les pauses et les autocorrections.';
      display('Pour l’adulte qui a écouté',
        element('p','oral-tip',criteria),
        result('Lecture juste sans aide','confirmed'),
        result('Un coup de pouce a suffi','help'),
        result('À reprendre ensemble','retry'),
        button('Retour','back',who,'quiet-link'));
    }
    function who() {
      display('Qui a suivi ta lecture ?',
        button('Un adulte m’a écouté','adult',adult),
        result('J’ai lu en solo','solo'));
    }
    panel.append(
      element('p','oral-prompt',exercise.word?'Lis le mot en entier.':'Prends ton temps. Tu peux te corriger.'),
      button('J’ai essayé','attempt',who,'primary'),
      element('small','oral-tip','Tu peux lire en solo ou avec un adulte qui lit l’arabe.')
    );
  }
  window.KMOral={task,render};
})();
