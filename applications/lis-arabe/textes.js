/* Each lesson has a worked example and two unseen readings for practice and review. */
(() => {
  'use strict';

  function question(title, answer, other, third, explain) {
    return {kind:'choice', title, answer, options:[answer, other, third], explain, latin:true};
  }

  function passage(ar, gloss, ...questions) {
    return {ar, gloss, questions};
  }

  function reading(passage, hideVowels) {
    const {ar, gloss} = passage;
    if (!hideVowels) return {ar, gloss};
    // Keep the letters, including hamza. The learner can reveal the original vowels.
    return {ar:ar.replace(/[\u064b-\u0652]/g, ''), gloss, vocalized:ar};
  }

  function mission(name, title, goal, lesson, example, first, review) {
    const id = 'text-' + name;
    const model = reading(example, false);
    const tasks = [
      {id:id + ':0', kind:'card', title, ...model, text:lesson},
      {id:id + ':1', ...model, ...example.questions[0]}
    ];
    return {id, title, goal, minutes:'4–6 min', tasks, first, review};
  }

  function unit(id, title, short, goal, sample, lessons) {
    const missions = lessons.map(({first, review, tasks, ...lesson}) => {
      function checks(passage) {
        const text = reading(passage, id >= 18);
        return passage.questions.map((question, index) => ({
          ...text, ...question, id:lesson.id + ':' + (index + 2), check:true
        }));
      }
      return {...lesson, tasks:[...tasks, ...checks(first)], alternate:checks(review)};
    });
    return {id, title, short, goal, sample, missions};
  }

  window.KMReadingTexts = [
    unit(16, 'Je comprends deux phrases', 'Les indices', 'Retrouve les objets, leur place et leur propriétaire.', 'الْقَلَمُ عَلَى الْكِتَابِ.', [
      mission('place', 'Où est le livre ?', 'Je repère où se trouve chaque objet.',
        'Lis de droite à gauche. فِي veut dire « dans », عَلَى signifie « sur » et تَحْتَ signifie « sous ». Cherche ce qui suit chaque petit mot.',
        passage('الْقَلَمُ فِي الْحَقِيبَةِ. الْحَقِيبَةُ تَحْتَ الْكُرْسِيِّ.', 'حَقِيبَة = sac · كُرْسِيّ = chaise',
          question('Où est le sac ?', 'Sous la chaise', 'Sur la chaise', 'Dans une boîte', 'Dans la seconde phrase, تَحْتَ précède الْكُرْسِيِّ. Le sac est sous la chaise.')),
        passage('الْكِتَابُ عَلَى الطَّاوِلَةِ. الْمِفْتَاحُ تَحْتَ الْكِتَابِ.', 'طَاوِلَة = table · مِفْتَاح = clé',
          question('Que trouve-t-on sur la table ?', 'Le livre', 'Le sac', 'La chaise', 'الْكِتَابُ est le livre. عَلَى الطَّاوِلَةِ le situe sur la table.'),
          question('Où est la clé ?', 'Sous le livre', 'Dans le livre', 'Sur le livre', 'Après الْمِفْتَاحُ, on lit تَحْتَ الْكِتَابِ, « sous le livre ».'),
          question('Que faut-il soulever pour voir la clé ?', 'Le livre', 'La table', 'Le tapis', 'La clé est sous le livre posé sur la table. C’est le livre qui la cache.')),
        passage('الْكُرَةُ فِي الصُّنْدُوقِ. الصُّنْدُوقُ تَحْتَ السَّرِيرِ.', 'كُرَة = ballon · صُنْدُوق = boîte · سَرِير = lit',
          question('Que contient la boîte ?', 'Un ballon', 'Un crayon', 'Un livre', 'فِي الصُّنْدُوقِ précise où se trouve الْكُرَةُ, le ballon.'),
          question('Où est la boîte ?', 'Sous le lit', 'Sur le lit', 'À côté du lit', 'تَحْتَ indique la position de la boîte par rapport au lit.'),
          question('Pour trouver le ballon, où regarder ?', 'Dans la boîte sous le lit', 'Sous la boîte sur le lit', 'Entre le mur et le lit', 'Relie les deux phrases grâce au mot صُنْدُوق. Le ballon est dedans et la boîte est sous le lit.'))),

      mission('owner', 'À qui est-ce ?', 'Je relie chaque objet à la bonne personne.',
        'Dans كِتَابُ سَامِي, le livre vient en premier et son propriétaire juste après. On lit « le livre de Sami ». Regarde ensuite le mot qui décrit ce livre.',
        passage('كِتَابُ سَامِي كَبِيرٌ. كِتَابُ نُورٍ صَغِيرٌ.', 'كَبِير = grand · صَغِير = petit',
          question('Qui a le petit livre ?', 'Nour', 'Sami', 'Les deux', 'Lis ensemble كِتَابُ نُورٍ. C’est ce livre que décrit صَغِيرٌ.')),
        passage('قَلَمُ عَلِيٍّ أَزْرَقُ. قَلَمُ هِنْدٍ أَحْمَرُ.', 'أَزْرَق = bleu · أَحْمَر = rouge',
          question('Quel objet ont Ali et Hind ?', 'Un crayon chacun', 'Un cahier chacun', 'Un sac chacun', 'Les deux phrases commencent par قَلَمُ, « crayon ».'),
          question('De quelle couleur est le crayon d’Ali ?', 'Bleu', 'Rouge', 'Vert', 'Dans la première phrase, قَلَمُ عَلِيٍّ est suivi de أَزْرَقُ.'),
          question('À qui appartient le crayon rouge ?', 'Hind', 'Ali', 'Aux deux', 'أَحْمَرُ décrit قَلَمُ هِنْدٍ. Le crayon rouge appartient à Hind.')),
        passage('بَيْتُ سَلْمَى قَرِيبٌ مِنَ الْمَدْرَسَةِ. بَيْتُ عُمَرَ بَعِيدٌ عَنْهَا.', 'قَرِيب = proche · بَعِيد = loin · مَدْرَسَة = école',
          question('Que compare-t-on ?', 'Deux maisons', 'Deux écoles', 'Deux salles', 'La répétition de بَيْتُ montre que les deux phrases parlent de maisons.'),
          question('Qui habite près de l’école ?', 'Salma', 'Omar', 'Les deux', 'قَرِيبٌ مِنَ الْمَدْرَسَةِ précise la position de la maison de Salma.'),
          question('De quoi la maison d’Omar est-elle loin ?', 'De l’école', 'Du marché', 'Du parc', 'Dans عَنْهَا, la fin هَا reprend الْمَدْرَسَة, l’école citée juste avant.'))),

      mission('action', 'Qui fait quoi ?', 'Je distingue la personne, le geste et l’objet.',
        'Ici, le geste arrive en premier. فَتَحَ signifie « a ouvert ». Cherche ensuite le nom de la personne, puis ce qu’elle a ouvert.',
        passage('فَتَحَ خَالِدٌ الْبَابَ. أَغْلَقَتْ مَرْيَمُ النَّافِذَةَ.', 'أَغْلَقَتْ = elle a fermé · نَافِذَة = fenêtre',
          question('Que fait Mariam ?', 'Elle ferme la fenêtre.', 'Elle ouvre la porte.', 'Elle ouvre la fenêtre.', 'مَرْيَمُ se trouve entre le geste أَغْلَقَتْ et l’objet النَّافِذَةَ.')),
        passage('رَسَمَتْ لَيْلَى شَمْسًا. رَسَمَ أَخُوهَا قَمَرًا.', 'رَسَمَ = il a dessiné · أَخُوهَا = son frère',
          question('Que fait Leïla ?', 'Elle dessine.', 'Elle lit.', 'Elle écrit.', 'رَسَمَتْ est la forme du verbe « dessiner » employée ici avec Leïla.'),
          question('Que dessine son frère ?', 'Une lune', 'Un soleil', 'Une étoile', 'La seconde phrase se termine par قَمَرًا, « une lune ».'),
          question('Quel dessin est celui de Leïla ?', 'Le soleil', 'La lune', 'Un nuage', 'شَمْسًا suit directement لَيْلَى. Le dessin du soleil est le sien.')),
        passage('غَسَلَ حَسَنٌ التُّفَّاحَ. وَضَعَتْ أُخْتُهُ التُّفَّاحَ فِي طَبَقٍ.', 'غَسَلَ = il a lavé · وَضَعَتْ = elle a posé · طَبَق = assiette',
          question('Que lave Hassan ?', 'Les pommes', 'Les raisins', 'L’assiette', 'التُّفَّاحَ, les pommes, suit le prénom حَسَنٌ.'),
          question('Qui met les fruits dans l’assiette ?', 'Sa sœur', 'Son frère', 'Son père', 'أُخْتُهُ désigne la sœur de Hassan. C’est elle qui accomplit le deuxième geste.'),
          question('Où sont les fruits à la fin ?', 'Dans une assiette', 'Dans un panier', 'Dans un sac', 'Les derniers mots فِي طَبَقٍ indiquent où sa sœur a posé les pommes.')))
    ]),

    unit(17, 'Je suis le fil du récit', 'Les liens', 'Repère les personnes, l’ordre des actions et leurs causes.', 'بَعْدَ أَنْ عَادَ، فَتَحَ الرِّسَالَةَ.', [
      mission('time', 'Dans quel ordre ?', 'Je remets les événements dans l’ordre.',
        'قَبْلَ signifie « avant » et بَعْدَ signifie « après ». L’événement cité en premier peut se produire en dernier. Imagine une scène à la fois.',
        passage('قَبْلَ أَنْ يَخْرُجَ أَحْمَدُ، لَبِسَ مِعْطَفَهُ.', 'يَخْرُجُ = il sort · مِعْطَف = manteau',
          question('Que fait Ahmed en premier ?', 'Il met son manteau.', 'Il sort.', 'Il rentre.', 'قَبْلَ أَنْ يَخْرُجَ signifie « avant de sortir ». Ahmed enfile donc son manteau d’abord.')),
        passage('بَعْدَ أَنْ عَادَتْ هُدَى مِنَ الْمَدْرَسَةِ، تَنَاوَلَتِ الْغَدَاءَ. ثُمَّ قَرَأَتْ قِصَّةً.', 'عَادَتْ = elle est rentrée · الْغَدَاء = déjeuner · ثُمَّ = puis',
          question('D’où revient Houda ?', 'De l’école', 'Du marché', 'Du parc', 'مِنَ indique le point de départ. Le mot qui suit est الْمَدْرَسَةِ.'),
          question('Que fait-elle juste après son retour ?', 'Elle déjeune.', 'Elle lit.', 'Elle repart.', 'بَعْدَ أَنْ عَادَتْ introduit le retour. Le repas تَنَاوَلَتِ الْغَدَاءَ vient ensuite.'),
          question('Que fait-elle en dernier ?', 'Elle lit une histoire.', 'Elle prépare le repas.', 'Elle va à l’école.', 'ثُمَّ annonce l’action suivante. قَرَأَتْ قِصَّةً signifie qu’elle lit une histoire.')),
        passage('قَبْلَ أَنْ يَزْرَعَ سَعِيدٌ الْبُذُورَ، حَفَرَ حُفْرَةً صَغِيرَةً. وَبَعْدَ الزَّرْعِ سَقَى التُّرَابَ.', 'الْبُذُور = graines · حَفَرَ = il a creusé · سَقَى = il a arrosé',
          question('Quelle est la première action de Saïd ?', 'Il creuse un trou.', 'Il plante les graines.', 'Il arrose la terre.', 'قَبْلَ أَنْ يَزْرَعَ indique ce qui doit se passer avant de semer. Il faut d’abord creuser.'),
          question('Que fait-il entre les deux autres actions ?', 'Il sème.', 'Il cueille.', 'Il arrose.', 'Le trou est creusé avant les semis. L’arrosage a lieu après.'),
          question('Quelle expression annonce la dernière étape ?', 'Après les semis', 'Avant les semis', 'Au lever du jour', 'بَعْدَ الزَّرْعِ signifie « après les semis » et introduit l’arrosage.'))),

      mission('reference', 'À quoi renvoie ce petit mot ?', 'Je retrouve ce que remplace un pronom.',
        'Dans رَأَيْتُهَا, « je l’ai vue », هَا reprend un nom féminin. Dans رَأَيْتُهُ, هُ reprend un nom masculin. Vérifie aussi le sens de l’action.',
        passage('وَجَدْتُ قِطَّةً عِنْدَ الْبَابِ فَأَطْعَمْتُهَا.', 'وَجَدْتُ = j’ai trouvé · أَطْعَمْتُ = j’ai nourri',
          question('Qui a reçu à manger ?', 'La chatte', 'Un oiseau', 'Un garçon', 'Dans أَطْعَمْتُهَا, هَا reprend قِطَّةً. C’est elle qui reçoit de la nourriture.')),
        passage('أَخَذَتْ سَارَةُ كِتَابًا وَمِسْطَرَةً. تَرَكَتْهَا عَلَى الْمَكْتَبِ وَوَضَعَتْهُ فِي الْحَقِيبَةِ.', 'مِسْطَرَة = règle · تَرَكَتْ = elle a laissé · مَكْتَب = bureau',
          question('Quels objets Sarah prend-elle ?', 'Un livre et une règle', 'Un livre et un stylo', 'Une règle et une gomme', 'Le و entre كِتَابًا et مِسْطَرَةً associe les deux objets.'),
          question('Que range-t-elle dans son sac ?', 'Le livre', 'La règle', 'Les deux objets', 'Le pronom هُ de وَضَعَتْهُ reprend le nom masculin كِتَاب.'),
          question('Où reste la règle ?', 'Sur le bureau', 'Dans le livre', 'Dans le sac', 'La fin هَا de تَرَكَتْهَا reprend مِسْطَرَة, nom féminin. عَلَى الْمَكْتَبِ précise le lieu.')),
        passage('اِشْتَرَى زَيْدٌ خُبْزًا وَجُبْنَةً. قَطَعَهَا وَوَضَعَهَا فِي طَبَقٍ، أَمَّا الْخُبْزُ فَتَرَكَهُ فِي الْكِيسِ.', 'جُبْنَة = fromage · قَطَعَ = il a coupé · كِيس = sachet',
          question('Que coupe Zayd ?', 'Le fromage', 'Le pain', 'Le sachet', 'Le هَا de قَطَعَهَا renvoie à جُبْنَة, nom féminin en arabe.'),
          question('Que contient l’assiette ?', 'Le fromage coupé', 'Le pain entier', 'Le pain et le fromage', 'Le même pronom هَا est repris dans وَضَعَهَا. C’est le fromage qui va dans l’assiette.'),
          question('Où est le pain ?', 'Dans le sachet', 'Sur l’assiette', 'Dans le four', 'أَمَّا الْخُبْزُ recentre la phrase sur le pain. Le هُ de تَرَكَهُ le reprend.'))),

      mission('reason', 'Pourquoi ce changement ?', 'Je distingue la cause de la conséquence.',
        'لِأَنَّ introduit la raison d’une action. لِذَلِكَ annonce ce qui en résulte. Pour vérifier, raconte la scène avec « parce que » ou « donc ».',
        passage('أَغْلَقَتْ آيَةُ النَّافِذَةَ لِأَنَّ الْجَوَّ بَارِدٌ.', 'الْجَوّ = le temps · بَارِد = froid',
          question('Pourquoi Aya ferme-t-elle la fenêtre ?', 'Il fait froid.', 'Il fait nuit.', 'Il y a du bruit.', 'La raison suit لِأَنَّ. L’expression الْجَوَّ بَارِدٌ décrit le froid.')),
        passage('أَرَادَ سَامِي أَنْ يَلْعَبَ فِي الْحَدِيقَةِ، لَكِنَّ الْمَطَرَ كَانَ غَزِيرًا. لِذَلِكَ لَعِبَ فِي الْبَيْتِ مَعَ أَخِيهِ.', 'أَرَادَ = il voulait · لَكِنَّ = mais · غَزِير = abondant',
          question('Où Sami voulait-il jouer ?', 'Dans le jardin', 'Dans la maison', 'À l’école', 'Le projet suit أَرَادَ. فِي الْحَدِيقَةِ signifie « dans le jardin ».'),
          question('Qu’est-ce qui a changé son projet ?', 'La forte pluie', 'Le départ de son frère', 'La nuit', 'لَكِنَّ signale un obstacle. الْمَطَرَ كَانَ غَزِيرًا décrit une forte pluie.'),
          question('Quelle est la conséquence ?', 'Les frères jouent à la maison.', 'Les frères sortent.', 'Sami joue seul au jardin.', 'Après لِذَلِكَ, on apprend le résultat. Il joue chez lui avec son frère.')),
        passage('رَكِبَتْ مَرْيَمُ الْحَافِلَةَ لِأَنَّ دَرَّاجَتَهَا مَكْسُورَةٌ. وَصَلَتْ إِلَى الْمَكْتَبَةِ مُبَكِّرًا، فَقَرَأَتْ قَلِيلًا قَبْلَ الدَّرْسِ.', 'حَافِلَة = bus · دَرَّاجَة = vélo · مُبَكِّرًا = tôt',
          question('Pourquoi Mariam prend-elle le bus ?', 'Son vélo est cassé.', 'La bibliothèque est fermée.', 'Elle a raté son cours.', 'La raison vient après لِأَنَّ. مَكْسُورَةٌ signifie « cassée » et se rapporte à دَرَّاجَة.'),
          question('Où arrive-t-elle ?', 'À la bibliothèque', 'Au garage', 'Au stade', 'إِلَى الْمَكْتَبَةِ indique la destination.'),
          question('Que lui permet son arrivée en avance ?', 'Lire un peu avant le cours', 'Rentrer avant le cours', 'Réparer son vélo', 'Le فَ de فَقَرَأَتْ relie la lecture au temps gagné en arrivant tôt.')))
    ]),
    unit(18, 'Je lis les écrits du quotidien', 'Au quotidien', 'Lis sans voyelles, retrouve une consigne et applique-la à une situation.', 'تفتح المكتبة كل يوم إلا الجمعة.', [
      mission('notice', 'Les horaires de la bibliothèque', 'Je lis un horaire et je repère une exception.',
        'Cherche le lieu, puis les jours et les heures. Le mot إِلَّا retire un cas de la règle. Dans ce modèle, le musée est fermé le lundi.',
        passage('يَفْتَحُ الْمَتْحَفُ كُلَّ يَوْمٍ إِلَّا يَوْمَ الاِثْنَيْنِ. يَبْدَأُ الدُّخُولُ فِي السَّاعَةِ التَّاسِعَةِ صَبَاحًا.', 'الْمَتْحَف = musée · الدُّخُول = entrée',
          question('Peut-on entrer mardi à neuf heures du matin ?', 'Oui, dès l’ouverture.', 'Non, le musée est fermé.', 'Seulement à midi.', 'Le mardi ne fait pas partie de l’exception. التَّاسِعَةِ صَبَاحًا correspond à neuf heures du matin.')),
        passage('تَفْتَحُ الْمَكْتَبَةُ كُلَّ يَوْمٍ مِنَ السَّاعَةِ التَّاسِعَةِ صَبَاحًا إِلَى السَّاعَةِ الْخَامِسَةِ مَسَاءً، إِلَّا يَوْمَ الْجُمُعَةِ. يَوْمَ السَّبْتِ تَبْدَأُ سَاعَةُ الْقِصَّةِ عِنْدَ الظُّهْرِ.', 'مِنْ … إِلَى = de … à · عِنْدَ الظُّهْرِ = à midi',
          question('Quel jour la bibliothèque est-elle fermée ?', 'Le vendredi', 'Le samedi', 'Le dimanche', 'Après إِلَّا, on lit يَوْمَ الْجُمُعَةِ. Le vendredi est exclu des jours d’ouverture.'),
          question('Quand a lieu l’heure du conte ?', 'Le samedi à midi', 'Le vendredi à midi', 'Le samedi à neuf heures', 'يَوْمَ السَّبْتِ donne le jour, puis عِنْدَ الظُّهْرِ donne l’heure. Ne confonds pas le conte et l’ouverture.'),
          question('Samedi à seize heures, que peut-on affirmer ?', 'La bibliothèque est encore ouverte.', 'La bibliothèque est fermée.', 'Le conte commence alors.', 'الْخَامِسَةِ مَسَاءً signifie dix-sept heures. À seize heures, il reste encore une heure avant la fermeture.')),
        passage('يَنْطَلِقُ الْقِطَارُ فِي السَّاعَةِ الثَّامِنَةِ صَبَاحًا كُلَّ يَوْمٍ مَا عَدَا الْأَحَدَ. يَوْمَ الْأَحَدِ يَنْطَلِقُ بَعْدَ ذَلِكَ بِسَاعَةٍ. يُغْلَقُ بَابُ الرَّصِيفِ قَبْلَ الْمَوْعِدِ بِخَمْسِ دَقَائِقَ.', 'يَنْطَلِقُ = part · مَا عَدَا = sauf · الرَّصِيف = quai',
          question('Qu’est-ce qui change le dimanche ?', 'Le départ est retardé d’une heure.', 'Le train est supprimé.', 'Le départ est avancé d’une heure.', 'مَا عَدَا annonce un horaire particulier. بَعْدَ ذَلِكَ بِسَاعَةٍ situe ce départ une heure plus tard.'),
          question('À quelle heure le train part-il le lundi ?', 'À huit heures', 'À neuf heures', 'À dix heures', 'Le lundi suit l’horaire habituel الثَّامِنَةِ صَبَاحًا. Seul le dimanche y déroge.'),
          question('À quelle heure l’accès au quai ferme-t-il le dimanche ?', 'À 8 h 55', 'À 7 h 55', 'À 9 h 05', 'Le dimanche, le départ est à neuf heures. قَبْلَ الْمَوْعِدِ بِخَمْسِ دَقَائِقَ signifie cinq minutes avant le départ.'))),

      mission('conditions', 'Une consigne à suivre', 'Je repère la condition qui change la consigne.',
        'إِذَا annonce une condition. Lis jusqu’à la virgule pour savoir à qui elle s’applique. Après la virgule, le petit فَ introduit souvent ce qu’il faut faire.',
        passage('إِذَا كُنْتَ تَحْمِلُ بِطَاقَةَ الْمَكْتَبَةِ، فَأَبْرِزْهَا عِنْدَ الْمَدْخَلِ.', 'بِطَاقَة = carte · أَبْرِزْهَا = présente-la',
          question('À qui s’adresse cette consigne ?', 'Aux personnes qui ont la carte', 'Aux personnes qui ont perdu la carte', 'Aux visiteurs sans carte', 'La condition تَحْمِلُ بِطَاقَةَ الْمَكْتَبَةِ désigne les personnes qui ont leur carte avec elles.')),
        passage('لِلْمُشَارَكَةِ فِي وَرْشَةِ الرَّسْمِ، اُكْتُبْ اِسْمَكَ فِي الْقَائِمَةِ. إِذَا لَمْ تَكُنْ لَدَيْكَ أَلْوَانٌ، فَاطْلُبْ عُلْبَةً مِنَ الْمُشْرِفَةِ. أَعِدِ الْعُلْبَةَ عِنْدَ نِهَايَةِ الْوَرْشَةِ.', 'وَرْشَة = atelier · قَائِمَة = liste · مُشْرِفَة = responsable',
          question('Comment s’inscrire à l’atelier ?', 'Écrire son nom sur la liste', 'Apporter un tableau', 'Acheter une boîte', 'اُكْتُبْ اِسْمَكَ est la consigne pour participer. فِي الْقَائِمَةِ indique où écrire.'),
          question('Tu as oublié tes couleurs. Quelle solution est prévue ?', 'Demander une boîte à la responsable', 'Revenir le lendemain', 'Sortir de l’atelier', 'لَمْ marque la négation. Sans couleurs, tu peux suivre la consigne فَاطْلُبْ عُلْبَةً.'),
          question('Quand faut-il rendre ce qui a été prêté ?', 'À la fin de l’atelier', 'Avant de commencer', 'La semaine suivante', 'أَعِدِ signifie « rends ». عِنْدَ نِهَايَةِ الْوَرْشَةِ fixe le moment du retour.')),
        passage('يَجْتَمِعُ نَادِي الْقِرَاءَةِ فِي الْحَدِيقَةِ. إِذَا هَطَلَ الْمَطَرُ، فَسَنَلْتَقِي فِي قَاعَةِ الْمَدْرَسَةِ. أَحْضِرْ قِصَّةً قَصِيرَةً، وَإِنْ لَمْ تَجِدْ قِصَّةً فَاخْتَرْ وَاحِدَةً مِنْ مَكْتَبَةِ النَّادِي.', 'نَادِي الْقِرَاءَةِ = club de lecture · هَطَلَ = est tombée, pour la pluie · قَاعَة = salle',
          question('Où est prévu le rendez-vous habituel ?', 'Dans le jardin', 'Dans le hall de la gare', 'Dans la salle de l’école', 'La première phrase fixe le lieu habituel. فِي الْحَدِيقَةِ signifie « dans le jardin ».'),
          question('Que faut-il faire en cas de pluie ?', 'Rejoindre la salle de l’école', 'Annuler la rencontre', 'Attendre dans le jardin', 'Après إِذَا هَطَلَ الْمَطَرُ, la réponse à la condition commence par فَسَنَلْتَقِي, « nous nous retrouverons ».'),
          question('Tu viens sans histoire. Que prévoit le club ?', 'En choisir une à la bibliothèque du club', 'Écrire une histoire sur place', 'Écouter sans participer', 'إِنْ لَمْ تَجِدْ propose un autre cas. فَاخْتَرْ وَاحِدَةً invite à en choisir une.'))),

      mission('message', 'Le rendez-vous déplacé', 'Je distingue un ancien projet de la décision finale.',
        'Dans un message, le premier lieu cité peut avoir changé. بَدَلًا مِنْ signifie « à la place de ». Le lieu qui suit cette expression est celui que l’on abandonne.',
        passage('سَنَلْتَقِي عِنْدَ النَّافُورَةِ بَدَلًا مِنْ بَابِ الْحَدِيقَةِ. الْمَوْعِدُ نَفْسُهُ.', 'نَافُورَة = fontaine · الْمَوْعِدُ نَفْسُهُ = même horaire',
          question('Quel renseignement faut-il corriger ?', 'Le lieu du rendez-vous', 'Le jour du rendez-vous', 'L’heure du rendez-vous', 'La fontaine remplace l’entrée du jardin. الْمَوْعِدُ نَفْسُهُ confirme que l’heure reste la même.')),
        passage('يَا نُورُ، كُنَّا سَنَلْتَقِي أَمَامَ الْمَخْبَزِ عِنْدَ الْعَصْرِ. وَجَدْتُ الطَّرِيقَ مُغْلَقًا، فَانْتَظِرِينِي أَمَامَ مَكْتَبَةِ الْحَيِّ فِي الْوَقْتِ نَفْسِهِ. سَأَحْمِلُ حَقِيبَةً خَضْرَاءَ.', 'مَخْبَز = boulangerie · مُغْلَق = fermé · الْحَيّ = quartier',
          question('Pourquoi le projet a-t-il changé ?', 'La route est fermée.', 'La boulangerie a déménagé.', 'Le sac est trop lourd.', 'Dans الطَّرِيقَ مُغْلَقًا, le mot « fermé » décrit la route. Le texte ne donne aucun horaire de magasin.'),
          question('Où Nour doit-elle attendre ?', 'Devant la bibliothèque du quartier', 'Devant la boulangerie', 'Derrière la bibliothèque', 'كُنَّا سَنَلْتَقِي rappelle l’ancien projet. فَانْتَظِرِينِي indique le nouveau lieu, précédé de أَمَامَ, « devant ».'),
          question('Comment reconnaître la personne qui arrivera ?', 'Elle portera un sac vert.', 'Elle portera une robe verte.', 'Elle tiendra un livre vert.', 'خَضْرَاءَ précise la couleur de حَقِيبَةً. Le sac est le signe de reconnaissance.')),
        passage('تَنْبِيهٌ لِلْعَائِلَاتِ. نُقِلَ عَرْضُ الدُّمَى مِنْ يَوْمِ الْخَمِيسِ إِلَى يَوْمِ السَّبْتِ بِسَبَبِ أَعْمَالِ الصِّيَانَةِ. سَيُقَامُ الْعَرْضُ فِي الْمَسْرَحِ نَفْسِهِ. تَبْقَى التَّذَاكِرُ الْقَدِيمَةُ صَالِحَةً.', 'عَرْضُ الدُّمَى = spectacle de marionnettes · صِيَانَة = entretien · صَالِحَة = valables',
          question('Quelle date retenir pour le spectacle ?', 'Samedi', 'Jeudi', 'Dimanche', 'مِنْ introduit le jour de départ, le jeudi. إِلَى introduit le jour retenu, le samedi.'),
          question('Où les familles doivent-elles aller ?', 'Au théâtre prévu au départ', 'Dans un autre théâtre', 'Dans une salle de classe', 'Dans الْمَسْرَحِ نَفْسِهِ, le mot نَفْسِهِ insiste sur le maintien du lieu.'),
          question('Que faire avec un billet déjà acheté ?', 'Le garder pour samedi', 'L’échanger obligatoirement', 'Acheter un second billet', 'تَبْقَى signifie « restent ». Les anciens billets restent valables malgré le changement de jour.')))
    ]),

    unit(19, 'Je lis entre les lignes', 'Lecture autonome', 'Croise plusieurs indices pour déduire, nuancer et justifier une réponse.', 'لم يقل شيئا، لكن ابتسامته كانت كافية.', [
      mission('implicit', 'Un geste en dit long', 'Je déduis une intention à partir de plusieurs indices.',
        'Quand une émotion n’est pas nommée, cherche deux indices qui vont ensemble. Ici, le regard dirigé vers la porte et la question répétée font comprendre que quelqu’un est attendu.',
        passage('نَظَرَتْ لَيْلَى إِلَى الْبَابِ مَرَّةً بَعْدَ أُخْرَى وَسَأَلَتْ أُمَّهَا مِنْ جَدِيدٍ عَنْ مَوْعِدِ وُصُولِ جَدَّتِهَا.', 'مَرَّةً بَعْدَ أُخْرَى = à plusieurs reprises · وُصُول = arrivée',
          question('Quelle interprétation est la mieux appuyée ?', 'Leïla attend sa grand-mère avec impatience.', 'Leïla veut réparer la porte.', 'Leïla a oublié le nom de sa grand-mère.', 'La répétition du regard et la question sur l’arrivée de la grand-mère pointent vers l’impatience.')),
        passage('عِنْدَمَا وَصَلَ الْمُعَلِّمُ، أَخْفَى التَّلَامِيذُ لَوْحَةً كَبِيرَةً خَلْفَ الْبَابِ. سَأَلَهُمْ عَنْ سَبَبِ صَمْتِهِمْ فَابْتَسَمُوا. وَقَبْلَ أَنْ يُغَادِرَ الْفَصْلَ، رَفَعُوا اللَّوْحَةَ وَقَرَؤُوا مَعًا مَا كَتَبُوهُ عَلَيْهَا «شُكْرًا لِمَنْ عَلَّمَنَا أَنْ نُحِبَّ الْقِرَاءَةَ».', 'أَخْفَى = a caché · صَمْت = silence · لَوْحَة = panneau',
          question('Quelle explication donne le plus de sens au silence des élèves ?', 'Ils préparent une surprise.', 'Ils n’ont pas terminé le panneau.', 'Ils ont perdu leur livre.', 'Le panneau caché, le sourire et le message lu ensemble révèlent une surprise préparée à l’avance.'),
          question('Qui est visé par لِمَنْ عَلَّمَنَا ?', 'Le professeur', 'Le groupe d’élèves', 'Un lecteur inconnu', 'لِمَنْ عَلَّمَنَا signifie « à celui qui nous a appris ». Les élèves attendent que leur professeur soit là pour lire le message.'),
          question('De quoi les élèves le remercient-ils précisément ?', 'De leur avoir donné le goût de lire', 'De leur avoir offert un tableau', 'De les avoir laissés sortir plus tôt', 'أَنْ نُحِبَّ الْقِرَاءَةَ signifie « à aimer la lecture ». C’est le complément du verbe عَلَّمَنَا.')),
        passage('وَقَفَ رَجُلٌ عِنْدَ بَابِ الْحَافِلَةِ يَحْمِلُ طِفْلًا نَائِمًا. لَمْ يَبْقَ مَقْعَدٌ فَارِغٌ. جَمَعَ عُمَرُ كُتُبَهُ بِسُرْعَةٍ وَوَقَفَ، ثُمَّ أَشَارَ إِلَى مَكَانِهِ. هَزَّ الرَّجُلُ رَأْسَهُ شَاكِرًا وَجَلَسَ دُونَ أَنْ يُوقِظَ الطِّفْلَ.', 'مَقْعَد = siège · أَشَارَ = a montré d’un geste · يُوقِظ = réveille',
          question('Quelle difficulté rencontre le voyageur ?', 'Il porte un enfant et toutes les places sont prises.', 'Il ne trouve plus son billet.', 'Il a perdu ses livres.', 'La première phrase précise ce qu’il porte. لَمْ يَبْقَ مَقْعَدٌ فَارِغٌ explique qu’il ne reste aucun siège libre.'),
          question('Pourquoi Omar se lève-t-il probablement ?', 'Pour lui céder sa place', 'Pour fermer la porte', 'Pour réveiller l’enfant', 'Il se lève, puis montre son siège. Le voyageur s’y installe en le remerciant.'),
          question('Quel détail montre que le voyageur a compris le geste ?', 'Il remercie Omar et s’assoit.', 'Il regarde la porte.', 'Il réveille le petit.', 'شَاكِرًا exprime la gratitude. وَجَلَسَ confirme qu’il a accepté l’offre.'))),

      mission('perspective', 'Deux points de vue', 'Je distingue une opinion, une objection et le compromis choisi.',
        'Repère qui parle à chaque changement de voix. Les expressions فِي رَأْيِي et أَرَى أَنَّ introduisent des opinions. Pour savoir ce qui est décidé, cherche un verbe comme اِتَّفَقَ, « se mettre d’accord ».',
        passage('قَالَتْ هِنْدٌ «فِي رَأْيِي، نَقْرَأُ أَوَّلًا». فَضَّلَ أَخُوهَا اللَّعِبَ. وَفِي النِّهَايَةِ اِتَّفَقَا عَلَى قِرَاءَةِ صَفْحَةٍ وَاحِدَةٍ قَبْلَ اللَّعِبِ.', 'فَضَّلَ = a préféré · صَفْحَة = page',
          question('Quel choix tient compte des deux avis ?', 'Lire une page puis jouer', 'Lire tout le livre', 'Jouer sans lire', 'اِتَّفَقَا signale une décision commune. La page est lue avant le jeu, comme le précise قَبْلَ.')),
        passage('اِقْتَرَحَ سَلِيمٌ أَنْ يَزْرَعَ أَهْلُ الْحَيِّ أَشْجَارًا فِي السَّاحَةِ لِتَوْفِيرِ الظِّلِّ. وَافَقَتْ نَدَى عَلَى الْفِكْرَةِ، غَيْرَ أَنَّهَا خَشِيَتْ أَنْ تَضِيقَ مِسَاحَةُ اللَّعِبِ. وَبَعْدَ النِّقَاشِ، قَرَّرَ السُّكَّانُ زِرَاعَةَ الْأَشْجَارِ عَلَى أَطْرَافِ السَّاحَةِ وَتَرْكَ وَسَطِهَا خَالِيًا.', 'الظِّلّ = ombre · غَيْرَ أَنَّ = cependant · أَطْرَاف = bords',
          question('Que souhaite Salim en proposant des arbres ?', 'Créer des zones d’ombre', 'Agrandir la place', 'Interdire les jeux', 'Le لِ de لِتَوْفِيرِ indique le but. الظِّلِّ est l’ombre recherchée.'),
          question('Quelle réserve Nada exprime-t-elle ?', 'Elle craint que les jeux manquent de place.', 'Elle refuse toute plantation.', 'Elle veut que les arbres occupent le centre.', 'وَافَقَتْ marque son accord. غَيْرَ أَنَّهَا introduit sa crainte de voir diminuer l’espace de jeu.'),
          question('Comment la décision concilie-t-elle les deux avis ?', 'Le bord sera planté et le centre restera libre.', 'La place sera entièrement plantée.', 'Le projet est abandonné.', 'عَلَى أَطْرَافِ السَّاحَةِ permet de créer de l’ombre. تَرْكَ وَسَطِهَا خَالِيًا préserve le centre pour jouer.')),
        passage('رَأَتْ سَمِيرَةُ أَنَّ قِرَاءَةَ الْقِصَصِ بِصَوْتٍ عَالٍ تُشَجِّعُ الصِّغَارَ عَلَى الْمُشَارَكَةِ. أَمَّا يُوسُفُ فَذَكَّرَ الْجَمِيعَ بِأَنَّ بَعْضَ الزُّوَّارِ يَحْتَاجُونَ إِلَى الْهُدُوءِ. لِهَذَا خَصَّصَتِ الْمَكْتَبَةُ غُرْفَةً لِلْقِرَاءَةِ الْجَمَاعِيَّةِ وَأَبْقَتْ قَاعَةَ الْمُطَالَعَةِ هَادِئَةً.', 'بِصَوْتٍ عَالٍ = à voix haute · خَصَّصَتْ = a réservé · الْمُطَالَعَة = lecture',
          question('Quel avantage Samira voit-elle à lire à voix haute ?', 'Encourager les petits à participer', 'Faire partir les visiteurs', 'Rendre la salle plus calme', 'تُشَجِّعُ الصِّغَارَ عَلَى الْمُشَارَكَةِ précise l’effet que Samira attend de la lecture à voix haute.'),
          question('Que rappelle Youssef ?', 'Certains visiteurs souhaitent du calme.', 'Tous les enfants lisent déjà à voix haute.', 'La bibliothèque ferme à midi.', 'أَمَّا يُوسُفُ signale un changement de point de vue. بَعْضَ الزُّوَّارِ indique qu’il parle de certains visiteurs.'),
          question('Quelle règle correspond au nouvel aménagement ?', 'Lire en groupe dans une pièce dédiée', 'Garder le silence dans chaque pièce', 'Lire à voix haute partout', 'La bibliothèque réserve une pièce au groupe et maintient la salle de lecture au calme.'))),

      mission('evidence', 'Ce que le texte permet de dire', 'Je distingue ce qui est établi de ce qui reste à vérifier.',
        'Un bilan peut décrire un résultat sans en prouver la cause. Relève les faits observés, puis cherche les mots de prudence comme رُبَّمَا, « peut-être », ou لَا نَعْرِفُ, « nous ignorons ».',
        passage('حَضَرَ عَشَرَةُ أَطْفَالٍ أَمْسِ وَخَمْسَةَ عَشَرَ الْيَوْمَ. رُبَّمَا جَذَبَتْهُمُ الْأَلْعَابُ الْجَدِيدَةُ.', 'حَضَرَ = est venu · جَذَبَ = a attiré',
          question('Quel fait est établi ?', 'Cinq enfants de plus sont venus.', 'Tous sont venus pour les jeux.', 'Demain, vingt enfants viendront.', 'Les nombres dix et quinze établissent une différence de cinq. رُبَّمَا présente le rôle des jeux comme une hypothèse.')),
        passage('فِي الْأُسْبُوعِ الْأَوَّلِ، اِسْتَعَارَ التَّلَامِيذُ عِشْرِينَ كِتَابًا مِنَ الْمَكْتَبَةِ. وَفِي الْأُسْبُوعِ الثَّانِي، عَرَضَتِ الْمَكْتَبَةُ كُتُبًا جَدِيدَةً وَفَتَحَتْ أَبْوَابَهَا سَاعَةً إِضَافِيَّةً كُلَّ يَوْمٍ. فَارْتَفَعَ عَدَدُ الْكُتُبِ الْمُسْتَعَارَةِ إِلَى ثَلَاثِينَ. وَلَمْ يَسْأَلْ أَحَدٌ التَّلَامِيذَ عَنْ سَبَبِ اِخْتِيَارِهِمْ.', 'اِسْتَعَارَ = a emprunté · إِضَافِيَّة = supplémentaire · اِرْتَفَعَ = a augmenté',
          question('Qu’a-t-on compté ?', 'Les livres empruntés', 'Les élèves inscrits', 'Les heures de lecture', 'عَدَدُ الْكُتُبِ الْمُسْتَعَارَةِ désigne le nombre de livres empruntés. Un élève peut en emprunter plusieurs.'),
          question('Quelle comparaison résume les chiffres ?', 'Dix livres de plus la deuxième semaine', 'Dix élèves de plus la deuxième semaine', 'Deux fois plus de livres', 'Les emprunts passent de عِشْرِينَ, vingt, à ثَلَاثِينَ, trente. La hausse est de dix livres.'),
          question('Pourquoi est-il difficile d’expliquer cette hausse ?', 'Deux choses ont changé et les élèves n’ont pas été interrogés.', 'La bibliothèque ne connaît aucun chiffre.', 'Aucun nouveau titre n’a été présenté.', 'L’offre de livres et les horaires ont changé ensemble. La dernière phrase précise que les élèves n’ont pas expliqué leur choix.')),
        passage('نَشَرَتْ مَجَلَّةُ الْمَدْرَسَةِ سُؤَالًا عَنِ الرِّيَاضَةِ الْمُفَضَّلَةِ. أَجَابَ أَرْبَعُونَ تِلْمِيذًا مِنْ أَصْلِ مِئَتَيْ تِلْمِيذٍ. اِخْتَارَ خَمْسَةٌ وَعِشْرُونَ مِنْهُمْ كُرَةَ الْقَدَمِ. فَكَتَبَ أَحَدُ الْمُحَرِّرِينَ «أَغْلَبِيَّةُ تَلَامِيذِ الْمَدْرَسَةِ تُفَضِّلُ كُرَةَ الْقَدَمِ». طَلَبَتْ زَمِيلَتُهُ أَنْ يُعِيدَ النَّظَرَ فِي الْعُنْوَانِ.', 'مِنْ أَصْلِ = sur un total de · أَغْلَبِيَّة = majorité · الْعُنْوَان = titre',
          question('Combien d’élèves ont répondu ?', 'Quarante', 'Deux cents', 'Vingt-cinq', 'أَجَابَ أَرْبَعُونَ signifie que quarante ont répondu. مِئَتَيْ indique l’effectif total.'),
          question('À qui renvoie مِنْهُمْ après le nombre vingt-cinq ?', 'Aux élèves qui ont répondu', 'Aux rédacteurs du journal', 'Aux professeurs de sport', 'Le pronom هُمْ reprend les quarante élèves de la phrase précédente. Vingt-cinq d’entre eux ont choisi le football.'),
          question('Quel titre est justifié par ces réponses ?', 'La majorité des répondants préfère le football.', 'Toute l’école aime le football.', 'Le football est le seul sport pratiqué.', 'Vingt-cinq sur quarante forment une majorité parmi les répondants. Les préférences des autres élèves restent inconnues.')))
    ])
  ];
})();
