(() => {
  'use strict';
  function createState(raw, ids) {
    const known = new Set(ids);
    const state = {version:2, results:{}, resume:null, start:0, lastReview:false};
    if (raw?.version !== 2) return state;
    state.lastReview = raw.lastReview===true;
    if (Number.isInteger(raw.start) && raw.start >= 0) state.start = raw.start;
    for (const [id, r] of Object.entries(raw.results || {})) {
      if (!known.has(id) || !r || typeof r !== 'object') continue;
      state.results[id] = {
        seen:!!r.seen, passed:!!r.passed, score:Math.max(0,Number(r.score)||0), total:Math.max(0,Number(r.total)||0),
        checkedAt:Number(r.checkedAt)||0, due:Number(r.due)||0, streak:Math.max(0, Math.min(4, Number(r.streak)||0)),
        oral:r.oral==='alone'||r.oral==='help' ? r.oral : null,
        missed:Array.isArray(r.missed) ? r.missed.filter(key => typeof key==='string') : [],
        variant:r.variant===1 ? 1:0
      };
    }
    const saved = raw.resume;
    if (known.has(saved?.id) && Number.isInteger(saved.step) && saved.step>=0) {
      // Continue an older in-flight lesson with its original prompts and order.
      state.resume = {
        id:saved.id, step:saved.step, review:!!saved.review, answers:{}, mistakes:{}, oral:saved.oral || null,
        variant:saved.variant===1 ? 1:0, edition:[3,4].includes(saved.edition) ? saved.edition : 2
      };
      for (const [k,v] of Object.entries(saved.answers||{})) if (typeof v==='boolean') state.resume.answers[k]=v;
      for (const [k,v] of Object.entries(saved.mistakes||{})) if (v===true) state.resume.mistakes[k]=true;
    }
    return state;
  }

  function result(previous, checks, answers, now, oral=null, variant=0) {
    const missed = checks.filter(t => answers[t.id] !== true).map(t => t.id);
    const total = checks.length;
    const passed = total>0 && !missed.length;
    const streak = passed ? Math.min(4,(previous?.streak||0)+1):0;
    const due = passed ? now + [1,3,7,14][streak-1]*86400000 : now;
    return {seen:true, passed, score:total-missed.length, total, checkedAt:now, due, streak, oral, missed, variant};
  }

  function sequence(mission, session, previous) {
    let source = session.edition===2 ? mission.tasks : window.KMReadingPractice.tasksFor(mission,session.variant);
    if (session.edition===4) source = window.KMDecoding.extend(mission,source,session.variant);
    if (!session.review) return source;
    const checks = source.filter(task => task.check);
    if (session.edition===2 || !previous?.missed?.length) return checks;
    const focus = checks.filter(task => previous.missed.includes(task.id));
    return focus.length ? focus : checks;
  }
  function plan(missions, due, state, stage) {
    const passed = mission => state.results[mission.id]?.passed;
    const start = stage ?? state.start;
    const path = missions.filter(mission => mission.unit >= start);
    const next = path.find(mission => !passed(mission));
    // A placement should always introduce the requested unit, even with older reviews due.
    if (stage !== null && next?.unit !== stage) return {mission:path[0], review:true};
    const retry = due.find(mission => mission.unit === next?.unit && !passed(mission));
    if (retry) return {mission:retry, review:true};
    // Keep previously learned units in rotation. Offer at most one spaced review
    // between new lessons and give a re-read no power to move the learner back.
    const spaced = due.find(mission => passed(mission) || mission.unit < start);
    if (spaced && stage === null && (!state.lastReview || !next)) return {mission:spaced, review:true};
    if (next) return {mission:next};
    return {mission:path[0], review:true, complete:true};
  }
  window.KMCourseState={createState,result,sequence,plan};
})();
