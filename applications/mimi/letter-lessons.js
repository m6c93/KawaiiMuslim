/* Guided practice is independent of the arcade timer and its legacy alphabet counter. */
(function (world) {
  'use strict';
  const hints = {
    ا:'Un trait droit', ب:'Un point en bas', ت:'Deux points en haut', ث:'Trois points en haut',
    ج:'Un point dans le creux', ح:'Pas de point', خ:'Un point en haut',
    د:'Un angle sans point', ذ:'Un point en haut', ر:'Une courbe sans point', ز:'Un point en haut',
    س:'Trois dents sans point', ش:'Trois points en haut', ص:'Une boucle sans point', ض:'Un point en haut',
    ط:'Une tige sans point', ظ:'Une tige et un point', ع:'Un creux sans point', غ:'Un point en haut',
    ف:'Un point en haut', ق:'Deux points en haut', ك:'Un petit signe à l’intérieur',
    ل:'Un crochet en bas', م:'Une boucle et une queue', ن:'Un point dans le bol',
    ه:'Une petite boucle fermée', و:'Une queue qui s’arrondit', ي:'Deux points en bas'
  };
  const families = [
    ['Les grands traits', 'ال'],
    ['Où sont les points ?', 'بتث'],
    ['Le grand creux', 'جحخ'],
    ['Les petits angles', 'دذ'],
    ['Les courbes', 'رز'],
    ['Les petites dents', 'سش'],
    ['La grande boucle', 'صض'],
    ['La tige et la boucle', 'طظ'],
    ['La double courbe', 'عغ'],
    ['Un ou deux points ?', 'فق'],
    ['Au-dessus ou en dessous ?', 'ني'],
    ['Les formes à distinguer', 'كمهو']
  ];
  function row(glyphs, position, options = glyphs, meaning = '') {
    // Character positions use logical reading order, independent of screen coordinates.
    const base = glyphs.replace(/[\u064b-\u065f]/g, '');
    return {glyphs, position, answer:base[position], options, meaning};
  }
  const lessons = families.map(([title, shapes]) => ({
    title, shapes, tasks:Array.from(shapes, answer => ({answer, options:shapes}))
  }));
  lessons.push(
    {
      title:'De droite à gauche', goal:'Lire de droite à gauche', example:row('بتث',0),
      tasks:[row('حجم',0), row('ذرا',2), row('صطع',0), row('فكي',2)]
    },
    {
      title:'L’ordre des lettres', goal:'Retrouver une lettre dans une suite', example:row('قعغر',1),
      tasks:[row('تمذن',2), row('ضجقل',1), row('خاعب',3), row('وسشق',0)]
    },
    {
      title:'Au début du mot', goal:'Reconnaître le début d’un mot', example:row('بَاب',0,'بتث','Porte'),
      tasks:[
        row('تُوت',0,'تثب','Mûres'), row('قَلَم',0,'قنف','Crayon'),
        row('حُوت',0,'حجخ','Baleine'), row('شَمْس',0,'شسض','Soleil')
      ]
    },
    {
      title:'Dans les mots', goal:'Distinguer les lettres liées', example:row('كَتِف',1,'ثتب','Épaule'),
      tasks:[
        row('جَمَل',1,'هموك','Chameau'), row('بَيْت',2,'تثنب','Maison'),
        row('فِيل',1,'ينبت','Éléphant'), row('كِتَاب',3,'بتثي','Livre')
      ]
    }
  );

  function shuffle(items) {
    const result = Array.from(items);
    for (let n=result.length-1;n>0;n--) {
      const pick = Math.floor(Math.random()*(n+1));
      [result[n],result[pick]] = [result[pick],result[n]];
    }
    return result;
  }

  function progress(value) {
    const done = Array.isArray(value?.done) ? value.done : [];
    const review = Array.isArray(value?.review) ? value.review : [];
    const valid = id => Number.isInteger(id) && Boolean(lessons[id]);
    return {
      recent:valid(value?.recent)?value.recent:null,
      done:[...new Set(done.filter(valid))],
      review:[...new Set(review.filter(key=>{
        if (typeof key!=='string' || !/^\d+:\d+$/.test(key)) return false;
        const [id,index]=key.split(':').map(Number);
        return key===id+':'+index && Boolean(lessons[id]?.tasks[index]);
      }))]
    };
  }
  function nextLesson(state) {
    if (state.review.length) return Number(state.review[0].split(':')[0]);
    // Continue an advanced starting point before circling back to untouched families.
    const onward = lessons.findIndex((_,id)=>id>=(state.recent??0) && !state.done.includes(id));
    if (onward!==-1) return onward;
    return lessons.findIndex((_,id)=>!state.done.includes(id));
  }
  function session(id, state) {
    const {tasks} = lessons[id];
    const pending = state.review.filter(key=>key.startsWith(id+':')).map(key=>Number(key.split(':')[1]));
    const other = shuffle(tasks.keys()).filter(index=>!pending.includes(index));
    const queue = [...pending,...other];
    const earned = new Set();
    function answer(choice) {
      const index = queue.shift();
      const task = tasks[index];
      const key = id+':'+index;
      const correct = choice===task.answer;
      if (correct) {
        earned.add(index);
      } else {
        earned.delete(index);
        // Keep a different question between the explanation and the unaided retry.
        if (!queue.length) queue.push(shuffle(tasks.keys()).find(n=>n!==index));
        queue.push(index);
      }
      return {key, correct, complete:!queue.length};
    }
    return {
      answer, get task() { return tasks[queue[0]]; },
      get mastered() { return earned.size; }
    };
  }
  function apply(state, id, result) {
    const review = new Set(state.review);
    if (result.correct) review.delete(result.key);
    else review.add(result.key);
    const done = new Set(state.done);
    if (result.complete) done.add(id);
    return {recent:id,done:[...done],review:[...review]};
  }
  const course = {hints,lessons,shuffle,progress,nextLesson,session,apply};
  if (typeof module!=='undefined' && module.exports) module.exports=course;
  else world.MimiLetterCourse=course;
})(globalThis);
