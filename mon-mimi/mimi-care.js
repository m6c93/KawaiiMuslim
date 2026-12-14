/* Mimi's care is saved separately from her wardrobe and prayer history. */
(function (world) {
  'use strict';
  const HOUR = 60 * 60 * 1000;
  const LOW_LEVEL = 35;
  const REVIEW_INTERVAL = 24 * HOUR;
  const MEAL_KEY = 'care.appetite.v1';
  const FIRST_VISIT_KEY = 'care.first-visit.v1';
  const REVIEW_KEY = 'care.recitation.v1';
  const BATH_KEY = 'care.bath.v1';
  const PLAY_KEY = 'care.play.v1';
  const WAKE_KEY = 'care.last-wake.v1';
  const FLOWER_KEY = 'care.keepsake-flower.v1';
  const foods = Object.freeze({
    fraise: {name: 'Fraise', article: 'la fraise', reduction: 36},
    poire: {name: 'Poire', article: 'la poire', reduction: 48},
    myrtilles: {name: 'Myrtilles', article: 'les myrtilles', reduction: 26}
  });

  const dhikr = Object.freeze({
    bismillah: 'Bismillah',
    alhamdoulillah: 'Al-hamdoulillah',
    subhanallah: 'Subhân Allah'
  });

  function localDay(time) {
    const date=new Date(time);
    return date.getFullYear()*10000 + (date.getMonth()+1)*100 + date.getDate();
  }
  function fruitDays(meal, id) {
    const count=meal.tastes?.[id]?.days;
    return Number.isSafeInteger(count) && count>0 ? count : 0;
  }
  function favorite(meal) {
    let best=null, days=1;
    for (const id of Object.keys(foods)) {
      const count=fruitDays(meal,id);
      if (count>days) {best=id;days=count;}
    }
    return best;
  }

  function createMimiCare({storage, now = Date.now, locks, scope = '', active = () => true, changed = () => {}}) {
    const fallback = new Map();
    function read(key) {
      if (fallback.has(key)) return fallback.get(key);
      let raw;
      try { raw = storage.getItem(key); }
      catch { return null; }
      if (!raw) return null;
      try { return JSON.parse(raw); } catch { return null; }
    }
    function write(key, value) {
      if (!active()) return false;
      try {
        storage.setItem(key, JSON.stringify(value));
        fallback.delete(key);
      } catch { fallback.set(key, value); }
      return true;
    }
    function appetite(time, initialize = true) {
      let meal = read(MEAL_KEY);
      let newMeal = false;
      if (!meal || !Number.isFinite(meal.at) || !Number.isFinite(meal.hunger) ||
          meal.hunger < 0 || meal.hunger > 100 || !Number.isSafeInteger(meal.turn) || meal.turn < 0) {
        meal = {hunger: 62, at: time, turn: 0};
        newMeal = true;
        if (initialize) {
          if (read(FIRST_VISIT_KEY) === null) write(FIRST_VISIT_KEY, time);
          write(MEAL_KEY, meal);
        }
      }
      const elapsed = Math.max(0, time - meal.at);
      return {meal, newMeal, hunger: Math.min(100, meal.hunger + elapsed / HOUR * 5)};
    }
    // A real rinse or completed game tops up the bar. These two indicators
    // never interrupt the child, affect prayer history or create a missed task.
    function activityLevel(key, time, initial, hours) {
      const at = read(key);
      if (!Number.isFinite(at) || at < 0) return initial;
      const elapsed = Math.max(0, time - at);
      return Math.max(0, Math.round(100 * (1 - elapsed / (hours * HOUR))));
    }
    function completeActivity(key, kind) {
      if (write(key, now())) changed(kind);
    }
    function snapshot(initialize) {
      const time = now();
      const {meal, newMeal, hunger: precise} = appetite(time, initialize);
      const hunger = Math.floor(precise);
      const last = read(REVIEW_KEY);
      const lastReviewedAt = last && Number.isFinite(last.at) && Number.isInteger(last.chapter) && last.chapter >= 1 && last.chapter <= 114 ? last.at : null;
      // Existing readers keep their recorded time. The welcome gauge never records a reading.
      const baseline = lastReviewedAt ?? read(FIRST_VISIT_KEY) ?? (newMeal ? time : null);
      const elapsed = Number.isFinite(baseline) ? Math.max(0, time - baseline) : REVIEW_INTERVAL;
      const review = Math.max(0, Math.round(100 * (1 - elapsed / REVIEW_INTERVAL)));
      const fullness = 100 - hunger;
      const wantsQuran = review <= LOW_LEVEL;
      return {
        hunger, fullness, bellyLow: fullness <= LOW_LEVEL, wantsFood: hunger >= 28, mealTurn: meal.turn,
        favoriteFruit: favorite(meal),
        cleanliness: activityLevel(BATH_KEY, time, 70, 24),
        fun: activityLevel(PLAY_KEY, time, 50, 16),
        hungerLabel: hunger < 28 ? 'Rassasiée' : hunger < 55 ? 'Un petit creux' : 'J’ai faim',
        review, wantsQuran,
        reviewDue: elapsed >= REVIEW_INTERVAL,
        reviewLabel: wantsQuran ? 'Envie de lire' : review === 100 ? 'Jauge pleine' : 'À ton rythme',
        lastReviewedAt, lastSurah: lastReviewedAt === null ? null : last.chapter
      };
    }
    const state = () => snapshot(true);
    const peekState = () => snapshot(false);

    function needRequest(needs) {
      if (needs.wantsQuran) {
        const mark=read('review.bookmark.v1.1');
        const continuing=Number.isSafeInteger(mark?.round) && mark.round>=0 && Number.isInteger(mark.at) && mark.at>0 && mark.at<7;
        return {to:'review',line:continuing?'On écoute la suite d’Al-Fâtiha ensemble ?':'Je veux lire le Coran.',
          action:continuing?'Reprendre au verset '+(mark.at+1):'Lire ensemble',bubble:true,pose:'gentle'};
      }
      if (needs.hunger >= 55) return {to:'snack', line:'J’ai faim !', action:'Nourrir mon compagnon', bubble:true, pose:'gentle'};
      const time = now(), hour = new Date(time).getHours();
      if ((hour >= 19 || hour < 6) && time - (Number(read(WAKE_KEY)) || 0) >= 4 * HOUR) {
        return {to:'sleep', line:'J’ai sommeil…', action:'Aller au coussin', bubble:true, pose:'sleepy'};
      }
      return null;
    }
    function mutually(key, task) {
      if (locks?.request) return locks.request('mon-mimi-care:' + scope + ':' + key, task);
      return Promise.resolve(task());
    }
    function shareMeal(expectedTurn, reduction, prepare) {
      return mutually(MEAL_KEY, () => {
        if (!active()) return {status: 'unavailable'};
        const time = now(), {meal, hunger} = appetite(time);
        if (meal.turn !== expectedTurn) return {status: 'changed'};
        if (hunger < 28) return {status: 'full'};
        const next = {...meal, hunger:Math.max(0, hunger - reduction), at:Math.max(meal.at,time), turn:meal.turn+1};
        const remembers = prepare(next, meal, time);
        if (!write(MEAL_KEY, next)) return {status: 'unavailable'};
        changed('meal');
        return {status:'fed', state:state(), remembers};
      });
    }
    function feed(foodId, expectedTurn, companion = null) {
      if (!Object.hasOwn(foods, foodId)) return Promise.resolve({status:'unavailable'});
      return shareMeal(expectedTurn, foods[foodId].reduction, (next, meal, time) => {
        const today=localDay(time), history=meal.tastes?.[foodId];
        const lastDay=Number.isSafeInteger(history?.lastDay) ? history.lastDay : 0;
        const newDay=today>lastDay;
        next.tastes={...meal.tastes,[foodId]:{days:fruitDays(meal,foodId)+Number(newDay),lastDay:Math.max(lastDay,today)}};
        next.fruit=foodId;
        next.companion=companion;
        next.fruitAt=next.at;
        next.fruitTurn=next.turn;
        return newDay && favorite(meal)===foodId;
      });
    }
    function shareDhikr(word, expectedTurn) {
      if (!Object.hasOwn(dhikr, word)) return Promise.resolve({status:'unavailable'});
      // A word of dhikr is a moment together, never a substitute for a meal.
      return mutually(MEAL_KEY,()=>{
        if(!active())return {status:'unavailable'};
        const current=state();
        return {status:current.mealTurn===expectedTurn?'shared':'changed',state:current};
      });
    }
    function completeReview(chapterId) {
      return mutually(REVIEW_KEY, () => {
        const chapter = Number(chapterId);
        if (!active() || !Number.isInteger(chapter) || chapter < 1 || chapter > 114) return {status: 'unavailable'};
        const previous = read(REVIEW_KEY);
        const at = Math.max(Number.isFinite(previous?.at) ? previous.at : 0, now());
        if (!write(REVIEW_KEY, {at, chapter})) return {status: 'unavailable'};
        changed('review');
        return {status: 'reviewed', state: state()};
      });
    }
    function keepFlower(id) {
      return mutually(FLOWER_KEY,()=>{
        if(!active())return false;
        const saved=read(FLOWER_KEY);
        return saved ? saved===id : write(FLOWER_KEY,id);
      });
    }
    function lastSnack() {
      const meal = read(MEAL_KEY);
      if (!meal || !Object.hasOwn(foods,meal.fruit) || !Number.isSafeInteger(meal.turn) || !Number.isFinite(meal.at)) return null;
      return {fruit:meal.fruit, companion:meal.companion, turn:meal.fruitTurn ?? meal.turn, at:meal.fruitAt ?? meal.at};
    }
    return {state, lastSnack, peekState, needRequest, recordWake:()=>write(WAKE_KEY,now()), feed, dhikr, shareDhikr, completeReview, foods, keepFlower, keptFlower:()=>read(FLOWER_KEY),
      completeBath:()=>completeActivity(BATH_KEY,'bath'), completePlay:()=>completeActivity(PLAY_KEY,'play')};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {createMimiCare};
  if (typeof document === 'undefined') return;
  const signal = kind => document.dispatchEvent(new CustomEvent('mimi-care-change',{detail:{kind},bubbles:true}));
  world.MimiCare = createMimiCare({
    storage: mimiStorage, scope: mimiProfile?.scope || 'visit',
    active: () => !mimiProfile || mimiProfile.isCurrent(), locks: navigator.locks, changed: signal
  });
  window.addEventListener('storage', event => {
    const key = mimiLogicalKey(event.key);
    if (key === BATH_KEY || key === PLAY_KEY) signal(key === BATH_KEY ? 'bath' : 'play');
    else if (event.key === null || key === MEAL_KEY || key === REVIEW_KEY || key === FLOWER_KEY) signal('sync');
  });
})(globalThis);
