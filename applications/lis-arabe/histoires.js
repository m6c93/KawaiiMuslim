(() => {
  'use strict';
  // Each pair keeps the complete vocalised line for audio, even when the page
  // initially hides vowel marks. Indices in the two checks are zero-based.
  const stories = [
    {
      id:'dessins', title:'Deux dessins', unit:14,
      pages:[
        ['مَعَ آيَةَ قَلَمٌ.', 'Aya a un crayon.'],
        ['رَسَمَتْ آيَةُ شَمْسًا.', 'Aya a dessiné un soleil.'],
        ['رَسَمَتْ مِيمِي قَمَرًا.', 'Mimi a dessiné une lune.']
      ],
      spot:[1, 'Touche le mot qui veut dire « un soleil ».', 'شَمْسًا'],
      question:['Qui a dessiné une lune ?', 'Mimi', 'Aya', 'Aya et Mimi'],
      proof:[2, 'Après le nom de Mimi, قَمَرًا désigne son dessin, une lune.']
    },
    {
      id:'bruit', title:'Un petit bruit', unit:15,
      pages:[
        ['فِي الْبَيْتِ قِطَّةٌ.', 'Il y a un chat dans la maison.'],
        ['سَمِعَتْ مِيمِي صَوْتًا.', 'Mimi a entendu un bruit.'],
        ['فَتَحَتْ آيَةُ الْبَابَ.', 'Aya a ouvert la porte.'],
        ['خَرَجَتِ الْقِطَّةُ مِنَ الْبَيْتِ.', 'Le chat est sorti de la maison.']
      ],
      spot:[2, 'Touche le mot qui veut dire « la porte ».', 'الْبَابَ'],
      question:['Que fait le chat après qu’Aya a ouvert la porte ?', 'Il sort de la maison.', 'Il entre dans la maison.', 'Il s’endort.'],
      proof:[3, 'Le verbe خَرَجَتِ indique que le chat sort. مِنَ الْبَيْتِ signifie « de la maison ».']
    },
    {
      id:'cle', title:'La clé de Mimi', unit:16,
      pages:[
        ['حَمَلَتْ مِيمِي مِفْتَاحًا.', 'Mimi a pris une clé.'],
        ['وَضَعَتْهُ تَحْتَ الْكِتَابِ.', 'Elle l’a posée sous le livre.'],
        ['بَحَثَتْ آيَةُ عَنِ الْمِفْتَاحِ.', 'Aya a cherché la clé.'],
        ['أَشَارَتْ مِيمِي إِلَى الْكِتَابِ.', 'Mimi a montré le livre.']
      ],
      spot:[1, 'Touche le mot qui veut dire « sous ».', 'تَحْتَ'],
      question:['Que doit soulever Aya pour trouver la clé ?', 'Le livre', 'Le tapis', 'Le coussin'],
      proof:[1, 'La fin de وَضَعَتْهُ renvoie à la clé. تَحْتَ الْكِتَابِ indique qu’elle est sous le livre.']
    },
    {
      id:'gouttes', title:'À l’abri', unit:17,
      pages:[
        ['رَأَتْ مِيمِي قَطَرَاتٍ عَلَى النَّافِذَةِ.', 'Mimi a vu des gouttes sur la fenêtre.'],
        ['قَبْلَ أَنْ تَخْرُجَ آيَةُ، أَخَذَتْ مِظَلَّةً.', 'Avant de sortir, Aya a pris un parapluie.'],
        ['فِي الطَّرِيقِ، اِشْتَدَّ الْمَطَرُ.', 'En chemin, la pluie est devenue plus forte.'],
        ['فَتَحَتْ آيَةُ مِظَلَّتَهَا، فَطَارَتْ مِيمِي تَحْتَهَا.', 'Aya a ouvert son parapluie et Mimi a volé dessous.']
      ],
      spot:[1, 'Touche le mot qui veut dire « avant ».', 'قَبْلَ'],
      question:['Quand Aya a-t-elle pris son parapluie ?', 'Avant de sortir.', 'En chemin, quand la pluie a redoublé.', 'Après avoir vu Mimi voler dessous.'],
      proof:[1, 'قَبْلَ أَنْ تَخْرُجَ situe la scène avant la sortie. Aya a pris le parapluie à la maison et l’a ouvert en chemin.']
    },
    {
      id:'billet', title:'Le billet d’Aya', unit:18, hideFrom:1,
      pages:[
        ['كَتَبَتْ آيَةُ رِسَالَةً لِمِيمِي.', 'Aya a écrit un message à Mimi.'],
        ['«اِذْهَبِي إِلَى الْحَدِيقَةِ قَبْلَ الْغُرُوبِ.', '« Va au jardin avant le coucher du soleil.'],
        ['عِنْدَ الْبَابِ سَلَّتَانِ.', 'Il y a deux paniers près de la porte.'],
        ['خُذِي السَّلَّةَ الصَّغِيرَةَ وَاتْرُكِي الْكَبِيرَةَ.»', 'Prends le petit panier et laisse le grand. »']
      ],
      spot:[2, 'Touche le mot qui signifie « deux paniers ».', 'سَلَّتَانِ'],
      question:['Si Mimi suit le message, que restera-t-il près de la porte ?', 'Le grand panier', 'Le petit panier', 'Les deux paniers'],
      proof:[3, 'خُذِي signifie « prends » et اتْرُكِي signifie « laisse ». Mimi emporte donc le petit panier.']
    },
    {
      id:'graines', title:'Deux graines, une pousse', unit:19, hideFrom:0,
      pages:[
        ['زَرَعَتْ آيَةُ حَبَّةَ قَمْحٍ فِي أَصِيصٍ.', 'Aya a planté un grain de blé dans un pot.'],
        ['زَرَعَتْ مِيمِي حَبَّةً أُخْرَى فِي أَصِيصٍ ثَانٍ.', 'Mimi a planté un autre grain dans un deuxième pot.'],
        ['وَضَعَتَا الْأَصِيصَيْنِ قُرْبَ النَّافِذَةِ.', 'Elles ont posé les deux pots près de la fenêtre.'],
        ['سَقَتْ آيَةُ حَبَّتَهَا كُلَّ يَوْمٍ، وَنَسِيَتْ مِيمِي أَنْ تَسْقِيَ حَبَّتَهَا.', 'Aya a arrosé son grain chaque jour. Mimi a oublié d’arroser le sien.'],
        ['بَعْدَ أَيَّامٍ، ظَهَرَتْ نَبْتَةٌ وَاحِدَةٌ.', 'Quelques jours plus tard, une seule plante est apparue.']
      ],
      spot:[2, 'Touche le mot qui désigne « les deux pots ».', 'الْأَصِيصَيْنِ'],
      question:['Dans quel pot la plante a-t-elle probablement poussé ?', 'Dans celui d’Aya.', 'Dans celui de Mimi.', 'Dans les deux pots.'],
      proof:[3, 'Aya a arrosé son grain. Mais Mimi a oublié de le faire. C’est un indice. Le récit ne dit pas dans quel pot la plante a poussé.']
    }
  ];

  // Keep the illustration small and off the line of text. No picture clues
  // are shown during the word search or the comprehension question.
  const stamps = {
    dessins:'<path d="M37 37l21-25 8 7-22 24-12 5z" fill="#ffca70"/><path d="M37 37l7 6M53 18l8 7" fill="none"/>',
    bruit:'<path d="M38 43c9-11 0-22 10-28s21 7 11 15c-6 4-7 12-10 15-3 3-8 3-11-2Z" fill="#ffd7cc"/><path d="M48 23q8-9 10 0M34 22l-5-3m4 10h-6" fill="none"/>',
    cle:'<path d="M45 32l-11 11 4 5 5-5 4 4 5-5-4-4 4-4a12 12 0 1 0-7-2Z" fill="#ffda85"/><circle cx="55" cy="21" r="4" fill="#fffdf5"/>',
    gouttes:'<path d="M48 10Q24 38 48 41Q72 38 48 10Z" fill="#99dcf1"/><path d="M41 32q1 3 5 3" stroke="#fff"/>',
    billet:'<rect x="29" y="12" width="38" height="27" rx="4" fill="#ffdbdc"/><path d="M30 15l18 13 18-13" fill="#fffaf4"/>',
    graines:'<path d="M48 41V28C41 26 33 28 31 16Q46 15 48 28Q50 10 67 11Q65 26 48 28Z" fill="#9bd9ad"/><path d="M41 40h14"/>'
  };
  function book(story) {
    return `<svg class="conte-book" viewBox="0 0 96 76" aria-hidden="true" fill="#fffefb" stroke="#754452" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="48" cy="67" rx="40" ry="5" fill="#efdbd0" stroke="none"/>
      <path d="M8 39q19-7 40 7 21-14 40-7v25q-23-5-40 5-17-10-40-5z" fill="#f3a5b1"/>
      <path d="M12 32q20-2 36 14 16-16 36-14v26q-19-2-36 8-17-10-36-8Z"/>
      <path d="M48 48v17M20 42q10 0 17 6M76 42q-10 0-17 6M20 49q10 0 17 6M76 49q-10 0-17 6" fill="none" stroke="#cc9984"/>
      <g class="conte-stamp">${stamps[story.id]}</g>
    </svg>`;
  }
  const plain = ar => ar.replace(/[\u064b-\u0652\u0670]/g,'');
  const words = ar => ar.replace(/[.،«»]/g,'').split(' ');
  function node(tag,cls,text='') {
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    return el;
  }
  function button(cls,text,click) {
    const el=node('button',cls,text);
    el.type='button';
    el.onclick=click;
    return el;
  }
  function arabic(el) {
    el.lang='ar';
    el.dir='rtl';
    return el;
  }
  function shuffled(items) {
    const list=items.slice();
    for(let i=list.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function spoken(label,text) {
    const key=button('voice-key','',()=>window.KMVoix.fr(text,key));
    key.setAttribute('aria-label',label);
    key.innerHTML=window.KMLagoon?.speaker||'▶';
    return key;
  }
  function render(root,story,{listen,finish,back,stop}) {
    const {pages,hideFrom=Infinity}=story;
    const screen=node('section','conte');
    const header=node('div','conte-head');
    const step=node('span','eyebrow');
    const title=node('h1','',story.title);
    const progress=node('progress','');
    progress.max=pages.length+2;
    progress.setAttribute('aria-label','Ma lecture');
    header.append(button('secondary','‹ Retour',back),step);
    const card=node('div','panel conte-card');
    const focus=node('p','conte-instruction');
    focus.tabIndex=-1;
    screen.append(header,progress,title,card);
    root.replaceChildren(screen);
    let correct=0;
    function open(index,prompt) {
      progress.value=index+1;
      step.textContent=index<pages.length ? 'Phrase '+(index+1)+' / '+pages.length : 'Défi '+(index-pages.length+1)+' / 2';
      stop?.();
      focus.replaceChildren(spoken('Écouter la consigne',prompt),node('span','',prompt));
      card.replaceChildren(focus);
      window.scrollTo({top:0,behavior:'instant'});
      focus.focus({preventScroll:true});
    }
    function page(index) {
      const [ar,fr]=pages[index];
      const unmarked=index>=hideFrom;
      const line=arabic(node('p','conte-line',unmarked?plain(ar):ar));
      const last=index===pages.length-1;
      open(index,'Lis cette phrase à voix haute.');
      const art=node('div','conte-art');
      art.innerHTML=book(story);
      const control=node('div','conte-controls');
      const next=button('primary','J’ai lu',()=>{
        stop?.();
        focus.textContent='Tu peux comparer ta lecture.';
        const tools=node('div','conte-tools');
        const hear=button('secondary','Écouter',()=>listen(ar,hear));
        if(window.KMLagoon?.speaker) hear.insertAdjacentHTML('afterbegin',window.KMLagoon.speaker);
        const meaning=node('p','conte-gloss',fr);
        meaning.prepend(spoken('Écouter le sens',fr));
        meaning.hidden=true;
        const show=button('secondary','Le sens',()=>{
          meaning.hidden=!meaning.hidden;
          show.setAttribute('aria-expanded',String(!meaning.hidden));
        });
        show.setAttribute('aria-expanded','false');
        tools.append(hear,show);
        if(unmarked) {
          const marks=button('secondary','Voyelles',()=>{
            const active=line.textContent===ar;
            line.textContent=active?plain(ar):ar;
            marks.setAttribute('aria-pressed',String(!active));
          });
          marks.setAttribute('aria-pressed','false');
          tools.append(marks);
        }
        const advance=button('primary',last?'Mes deux défis →':'Phrase suivante →',()=>last?check(0):page(index+1));
        control.replaceChildren(tools,meaning,advance);
        advance.focus({preventScroll:true});
      });
      control.append(next);
      card.append(art,line,control);
      if(index) card.append(button('quiet-link','Phrase précédente',()=>page(index-1)));
    }
    function check(number) {
      const search=number===0;
      const [where,prompt,target]=story.spot;
      const [question,answer,...others]=story.question;
      const [index,why]=story.proof;
      const source=search?where:index;
      const [ar,fr]=pages[source];
      const options=search?words(ar):shuffled([answer,...others]);
      const first=search?target:answer;
      const grid=node('div',search?'conte-words':'conte-options');
      const feedback=node('div','conte-feedback');
      feedback.setAttribute('role','status');
      let tried=false,done=false;
      open(pages.length+number,search?prompt:question);
      if(search) arabic(grid);
      else card.append(arabic(node('p','conte-clue',source>=hideFrom?plain(ar):ar)));
      for(const [i,value] of options.entries()) {
        const label=search && source>=hideFrom ? plain(value) : value;
        const choice=button('secondary',label,()=>{
          if(done)return;
          if(value!==first) {
            tried=true;
            choice.disabled=true;
            feedback.textContent=search?'Relis la phrase. '+fr:'Relis cet indice. '+fr;
            return;
          }
          done=true;
          if(!tried)correct++;
          choice.classList.add('conte-right');
          for(const item of grid.querySelectorAll('button.secondary'))item.disabled=true;
          feedback.replaceChildren(node('strong','',tried?'Tu as trouvé !':'Bien lu !'),
            search?arabic(node('p','conte-clue',ar)):node('p','',why));
          if(search)feedback.append(node('p','',fr));
          const advance=button('primary',search?'Dernier défi →':'Terminer l’histoire',()=>{
            if(search)check(1);
            else finish(correct,2);
          });
          card.append(advance);
          advance.focus({preventScroll:true});
          if(advance.getBoundingClientRect().bottom>innerHeight-86) advance.scrollIntoView({block:'center'});
        });
        if(search)grid.append(arabic(choice));
        else {
          const row=node('div','spoken-choice');
          row.append(spoken('Écouter la réponse '+(i+1),value),choice);
          grid.append(row);
        }
      }
      card.append(grid,feedback);
    }
    page(0);
  }
  window.KMHistoires={stories,render};
})();
