(() => {
  'use strict';
  const status=value=>['confirmed','retry','solo','help'].includes(value)?value:null;
  function pair(value){
    const safe=text=>typeof text==='string' && text.trim() && text.length<=120;
    if(!value || !safe(value.expected) || !safe(value.chosen) || value.chosen===value.expected)return null;
    const result={chosen:value.chosen,expected:value.expected,count:Math.max(1,Math.min(99,Number(value.count)||1))};
    if(safe(value.prompt)) {
      result.prompt=value.prompt;
      result.variant=value.variant===1?1:0;
    }
    return result;
  }
  function createState(raw, ids) {
    const known = new Set(ids);
    const state = {version:2, results:{}, stories:{}, dictations:{}, resume:null, start:0, lastReview:false};
    if (raw?.version !== 2) return state;
    state.dictations=window.KMDictee?.restore(raw.dictations)||{};
    for(const story of window.KMHistoires?.stories||[]){
      const record=raw.stories?.[story.id];
      if(record?.total===2 && [0,1,2].includes(record.correct))state.stories[story.id]={correct:record.correct,total:2};
    }
    state.lastReview = raw.lastReview===true;
    if (Number.isInteger(raw.start) && raw.start >= 0) state.start = raw.start;
    for (const [id, r] of Object.entries(raw.results || {})) {
      if (!known.has(id) || !r || typeof r !== 'object') continue;
      state.results[id] = {
        transfer:status(r.transfer), contrast:pair(r.contrast),
        seen:!!r.seen, passed:!!r.passed, score:Math.max(0,Number(r.score)||0), total:Math.max(0,Number(r.total)||0),
        checkedAt:Number(r.checkedAt)||0, due:Number(r.due)||0, streak:Math.max(0, Math.min(4, Number(r.streak)||0)),
        oral:r.oral==='alone'||r.oral==='help' ? r.oral : null,
        missed:Array.isArray(r.missed) ? r.missed.filter(key => typeof key==='string') : [],
        variant:r.variant===1 ? 1:0, audioLater:r.audioLater===true&&!r.passed
      };
    }
    const saved = raw.resume;
    if (known.has(saved?.id) && Number.isInteger(saved.step) && saved.step>=0) {
      // Continue an older in-flight lesson with its original prompts and order.
      state.resume = {
        id:saved.id, step:saved.step, review:!!saved.review, answers:{}, mistakes:{}, oral:saved.oral || null,
        transfer:status(saved.transfer), contrast:pair(saved.contrast),
        modelPosition:Number.isInteger(saved.modelPosition)?saved.modelPosition:0,
        silent:Array.isArray(saved.silent)?saved.silent.filter(id=>typeof id==='string'):[],
        variant:saved.variant===1 ? 1:0, edition:[3,4,5,6,7].includes(saved.edition) ? saved.edition : 2,
        known:Array.isArray(saved.known)?saved.known.filter(n=>Number.isInteger(n)&&n>=0&&n<28):[],
        stretch:Number.isInteger(saved.stretch)&&saved.stretch>=0&&saved.stretch<6?saved.stretch:0,
        seed:Number.isSafeInteger(saved.seed) && saved.seed>=0 ? saved.seed%100000000:0,
        vowelsSeen:Array.isArray(saved.vowelsSeen)?saved.vowelsSeen.filter(v=>['a','u','i'].includes(v)):[],
        vowelLast:['a','u','i'].includes(saved.vowelLast)?saved.vowelLast:null,
        pen:saved.pen||null
      };
      for (const [k,v] of Object.entries(saved.answers||{})) if (typeof v==='boolean') state.resume.answers[k]=v;
      for (const [k,v] of Object.entries(saved.mistakes||{})) if (v===true) state.resume.mistakes[k]=true;
    }
    return state;
  }

  function result(previous, checks, answers, now, oral=null, variant=0, silent=[]) {
    const missed = checks.filter(t => answers[t.id] !== true).map(t => t.id);
    const total = checks.length;
    const passed = total>0 && !missed.length;
    const streak = passed ? Math.min(4,(previous?.streak||0)+1):0;
    const due = passed ? now + [1,3,7,14][streak-1]*86400000 : now;
    // Audio skipped by choice stays uncredited and available in Progrès.
    // A genuine mistake still needs the ordinary targeted retry.
    const audioLater=missed.length>0 && missed.every(id=>silent.includes(id));
    return {seen:true, passed, score:total-missed.length, total, checkedAt:now, due, streak, oral, missed, variant, audioLater};
  }

  function sequence(mission, session, previous) {
    let source = session.edition===2 ? mission.tasks : window.KMReadingPractice.tasksFor(mission,session.variant);
    if (session.edition>=4) source = window.KMDecoding.extend(mission,source,session.variant,session.edition);
    if (session.edition>=6 && mission.unit<2) {
      source=window.KMVowels.sequence(mission,source,session,previous);
      if(session.edition===6 && !session.review)source.push(...window.KMDictee.tasks(mission,session));
    }
    if (session.review) {
      const checks = source.filter(task => task.check);
      const focus = session.edition!==2 && previous?.missed?.length ?
        checks.filter(task => previous.missed.includes(task.id)) : [];
      source=focus.length ? focus : checks;
    }
    // Preserve step numbers for already started lessons.
    if (session.edition>=5) {
      if(session.review && previous?.contrast && (session.edition<7 || mission.unit>=2 ||
        window.KMVowels.safeContrast(mission,session,previous.contrast))) {
        source.unshift({kind:'contrast',title:'Deux repères à distinguer',
          id:mission.id+':contrast',...previous.contrast});
      }
      const oral=window.KMOral.task(mission,session.variant);
      if(oral && (!session.review || !previous?.missed?.length || ['help','retry'].includes(previous.transfer)))source.push(oral);
    }
    return source;
  }
  function plan(missions, due, state, stage) {
    const passed = mission => state.results[mission.id]?.passed;
    const start = stage ?? state.start;
    const path = missions.filter(mission => mission.unit >= start);
    const deferred = mission => state.results[mission.id]?.audioLater;
    const next = path.find(mission => !passed(mission) && !deferred(mission));
    // A placement should always introduce the requested unit, even with older reviews due.
    if (stage !== null && next?.unit !== stage) return {mission:path[0], review:true};
    const retry = due.find(mission => mission.unit === next?.unit && !passed(mission) && !deferred(mission));
    if (retry) return {mission:retry, review:true};
    // Keep previously learned units in rotation. Offer at most one spaced review
    // between new lessons and give a re-read no power to move the learner back.
    const spaced = due.find(mission => !deferred(mission) && (passed(mission) || mission.unit < start));
    if (spaced && stage === null && (!state.lastReview || !next)) return {mission:spaced, review:true};
    if (next) return {mission:next};
    const listening=path.find(deferred);
    if (listening)return {mission:listening, review:true};
    return {mission:path[0], review:true, complete:true};
  }
  window.KMCourseState={createState,result,sequence,plan};
})();
