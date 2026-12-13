/* Each recording has a meaning, two contexts and two other sentences to assemble.
   The final chunk of each context is the word in its grammatical form. */
(() => {
  'use strict';
  // The missing colour is always masculine singular here. Every distractor
  // therefore fits the sentence grammatically, without giving away the answer.
  function color(id,ar,phon,paint,ending,examples){
    return {id,ar,phon,color:paint,fr:id,examples:examples.map(([fr,line])=>[fr,line+'|'+ending])};
  }
  const colors=[
    color('rouge','أَحْمَر','Aḥmar','#dc3650','أَحْمَرُ',[
      ['Voici un ballon rouge.','هَذَا|بَالُونٌ'],
      ['Le cœur est rouge.','الْقَلْبُ'],
      ['J’ai une chemise rouge.','عِنْدِي|قَمِيصٌ'],
      ['Au sol, il y a un crayon rouge.','عَلَى|الْأَرْضِ|قَلَمٌ']
    ]),
    color('bleu','أَزْرَق','Azraq','#2d71cd','أَزْرَقُ',[
      ['Voici un crayon bleu.','هَذَا|قَلَمٌ'],
      ['La mer est bleue.','الْبَحْرُ'],
      ['Mon livre est bleu.','كِتَابِي|لَوْنُهُ'],
      ['Dans ma trousse, il y a un stylo bleu.','فِي|مِقْلَمَتِي|قَلَمٌ']
    ]),
    color('jaune','أَصْفَر','Aṣfar','#ffda43','أَصْفَرُ',[
      ['Le poussin est jaune.','الصُّوصُ'],
      ['Le citron est jaune.','اللَّيْمُونُ'],
      ['Dans la boîte, il y a un ruban jaune.','فِي|الْعُلْبَةِ|شَرِيطٌ'],
      ['Mon frère a un ballon jaune.','عِنْدَ|أَخِي|بَالُونٌ']
    ]),
    color('vert','أَخْضَر','Akhḍar','#339664','أَخْضَرُ',[
      ['L’herbe est verte.','الْعُشْبُ'],
      ['La lumière est verte.','الضَّوْءُ'],
      ['Au printemps, le jardin est vert.','فِي|الرَّبِيعِ|الْبُسْتَانُ'],
      ['Ce cahier est vert.','هَذَا|الدَّفْتَرُ']
    ]),
    color('rose','وَرْدِيّ','Wardî','#ff96bc','وَرْدِيٌّ',[
      ['Son nez est rose.','أَنْفُهُ'],
      ['Ce foulard est rose.','هَذَا|الْوِشَاحُ'],
      ['Sa robe est rose.','لَوْنُ|فُسْتَانِهَا'],
      ['Sur le lit, il y a une couverture rose.','عَلَى|السَّرِيرِ|غِطَاءٌ']
    ]),
    color('violet','بَنَفْسَجِيّ','Banafsajî','#9257be','بَنَفْسَجِيٌّ',[
      ['Le raisin est violet.','الْعِنَبُ'],
      ['Mon sac est violet.','كِيسِي'],
      ['Sur mon dessin, il y a un chat violet.','فِي|رَسْمِي|قِطٌّ'],
      ['Aujourd’hui, mon foulard est violet.','الْيَوْمَ|حِجَابِي']
    ]),
    color('blanc','أَبْيَض','Abyaḍ','#ffffff','أَبْيَضُ',[
      ['Le lait est blanc.','الْحَلِيبُ'],
      ['La neige est blanche.','الثَّلْجُ'],
      ['Dans le champ, il y a un lapin blanc.','فِي|الْحَقْلِ|أَرْنَبٌ'],
      ['Mon couvre-lit est blanc.','غِطَاءُ|سَرِيرِي']
    ]),
    color('noir','أَسْوَد','Aswad','#272635','أَسْوَدُ',[
      ['Le corbeau est noir.','الْغُرَابُ'],
      ['Ma chaussure est noire.','حِذَائِي'],
      ['Le cheval de mon père est noir.','حِصَانُ|أَبِي'],
      ['Sur l’arbre, il y a un oiseau noir.','عَلَى|الشَّجَرَةِ|عُصْفُورٌ']
    ])
  ];
  function word(id,ar,phon,fr,icon,examples){
    return {id,ar,phon,fr,icon,examples};
  }
  const topics={
    colors:{name:'Les couleurs',stamp:'🌈',words:colors},
    alphabet:{name:'Les lettres',stamp:'🦆',words:[
      word('alphabet-0','بَطَّة','Baṭṭa','Canard','🦆',[
        ['Voici un canard.','هَذِهِ|بَطَّةٌ'],
        ['Sur le lac, il y a un canard.','فِي|الْبُحَيْرَةِ|بَطَّةٌ'],
        ['Dans le jardin, il y a un canard.','فِي|الْحَدِيقَةِ|بَطَّةٌ'],
        ['Aya a un canard.','عِنْدَ|آيَةَ|بَطَّةٌ']
      ]),
      word('alphabet-1','تُفَّاحَة','Touffâḥa','Pomme','🍎',[
        ['Voici une pomme.','هَذِهِ|تُفَّاحَةٌ'],
        ['Dans le panier, il y a une pomme.','فِي|السَّلَّةِ|تُفَّاحَةٌ'],
        ['Sur la table, il y a une pomme.','عَلَى|الطَّاوِلَةِ|تُفَّاحَةٌ'],
        ['Dans le sac, il y a une pomme.','فِي|الْحَقِيبَةِ|تُفَّاحَةٌ']
      ]),
      word('alphabet-2','ثَلْج','Thalj','Neige','❄️',[
        ['Voici de la neige.','هَذَا|ثَلْجٌ'],
        ['Sur la montagne, il y a de la neige.','عَلَى|الْجَبَلِ|ثَلْجٌ'],
        ['Sur le toit, il y a de la neige.','عَلَى|السَّطْحِ|ثَلْجٌ'],
        ['Dans le jardin, il y a de la neige.','فِي|الْحَدِيقَةِ|ثَلْجٌ']
      ])
    ]},
    corps:{name:'Le corps',stamp:'👋',words:[
      word('corps-0','عَيْن','ʿAyn','Œil','👁️',[
        ['Voici un œil.','هَذِهِ|عَيْنٌ'],
        ['Sur le dessin, il y a un œil.','فِي|الرَّسْمِ|عَيْنٌ'],
        ['Je vois la lune avec mes yeux.','أَرَى|الْقَمَرَ|بِعَيْنَيَّ'],
        ['Je ferme les yeux la nuit.','لَيْلًا|أُغْمِضُ|عَيْنَيَّ']
      ]),
      word('corps-1','أُذُن','Oudhoun','Oreille','👂',[
        ['Voici une oreille.','هَذِهِ|أُذُنٌ'],
        ['Sur le dessin, il y a une oreille.','فِي|الرَّسْمِ|أُذُنٌ'],
        ['J’entends les oiseaux avec mes oreilles.','أَسْمَعُ|الطُّيُورَ|بِأُذُنَيَّ'],
        ['Je couvre mes oreilles avec mes mains.','أُغَطِّي|أُذُنَيَّ|بِيَدَيَّ']
      ]),
      word('corps-2','رَأْس','Raʾs','Tête','🙂',[
        ['Voici une tête.','هَذَا|رَأْسٌ'],
        ['Sur le dessin, il y a une tête.','فِي|الرَّسْمِ|رَأْسٌ'],
        ['Je lève lentement la tête.','أَرْفَعُ|رَأْسِي|بِبُطْءٍ'],
        ['Je pose ma main sur ma tête.','أَضَعُ|يَدِي|عَلَى|رَأْسِي']
      ])
    ]},
    ecole:{name:'L’école',stamp:'🎒',words:[
      word('ecole-0','مَدْرَسَة','Madrasa','École','🏫',[
        ['Voici une école.','هَذِهِ|مَدْرَسَةٌ'],
        ['Dans mon quartier, il y a une école.','فِي|حَيِّي|مَدْرَسَةٌ'],
        ['Je vais à l’école.','أَذْهَبُ|إِلَى|الْمَدْرَسَةِ'],
        ['J’étudie à l’école.','أَدْرُسُ|فِي|الْمَدْرَسَةِ']
      ]),
      word('ecole-1','مَكْتَبَة','Maktaba','Bibliothèque','📚',[
        ['Voici une bibliothèque.','هَذِهِ|مَكْتَبَةٌ'],
        ['Dans mon école, il y a une bibliothèque.','فِي|مَدْرَسَتِي|مَكْتَبَةٌ'],
        ['Je lis dans la bibliothèque.','أَقْرَأُ|فِي|الْمَكْتَبَةِ'],
        ['Je vais à la bibliothèque.','أَذْهَبُ|إِلَى|الْمَكْتَبَةِ']
      ]),
      word('ecole-2','سَاحَة','Sâḥa','Cour','🛝',[
        ['Voici une cour.','هَذِهِ|سَاحَةٌ'],
        ['Dans mon école, il y a une cour.','فِي|مَدْرَسَتِي|سَاحَةٌ'],
        ['Je joue dans la cour.','أَلْعَبُ|فِي|السَّاحَةِ'],
        ['Je cours dans la cour.','أَرْكُضُ|فِي|السَّاحَةِ']
      ])
    ]},
    jours:{name:'Les jours',stamp:'🗓️',words:[
      word('jours-0','الْجُمُعَة','Al-joumouʿa','Vendredi','ven.',[
        ['Aujourd’hui, c’est vendredi.','الْيَوْمُ|يَوْمُ|الْجُمُعَةِ'],
        ['Demain, c’est vendredi.','غَدًا|يَوْمُ|الْجُمُعَةِ'],
        ['Je lis le vendredi.','أَقْرَأُ|يَوْمَ|الْجُمُعَةِ'],
        ['Je rends visite à ma grand-mère le vendredi.','أَزُورُ|جَدَّتِي|يَوْمَ|الْجُمُعَةِ']
      ]),
      word('jours-1','الِاثْنَيْن','Al-ithnayn','Lundi','lun.',[
        ['Aujourd’hui, c’est lundi.','الْيَوْمُ|يَوْمُ|الِاثْنَيْنِ'],
        ['Demain, c’est lundi.','غَدًا|يَوْمُ|الِاثْنَيْنِ'],
        ['Je joue le lundi.','أَلْعَبُ|يَوْمَ|الِاثْنَيْنِ'],
        ['Je vais à l’école le lundi.','أَذْهَبُ|إِلَى|الْمَدْرَسَةِ|يَوْمَ|الِاثْنَيْنِ']
      ]),
      word('jours-2','السَّبْت','As-sabt','Samedi','sam.',[
        ['Aujourd’hui, c’est samedi.','الْيَوْمُ|يَوْمُ|السَّبْتِ'],
        ['Demain, c’est samedi.','غَدًا|يَوْمُ|السَّبْتِ'],
        ['Je nage le samedi.','أَسْبَحُ|يَوْمَ|السَّبْتِ'],
        ['Je vais au marché le samedi.','أَذْهَبُ|إِلَى|السُّوقِ|يَوْمَ|السَّبْتِ']
      ])
    ]}
  };
  const sets=[
    {topic:'colors',name:'Premiers crayons',stamp:'🖍️',words:colors.slice(0,3)},
    {topic:'colors',name:'De nouvelles couleurs',stamp:'🌷',words:colors.slice(3,6)},
    {topic:'colors',name:'Mon arc-en-ciel',stamp:'🌈',words:colors.slice(6)},
    ...['alphabet','corps','ecole','jours'].map(topic=>({topic,...topics[topic]}))
  ];
  window.AyaVocabulary={topics,sets};
})();
