/* Each activity owns its detailed records. The hub reads a small local summary
   per skill and profile, without turning a visit or a placement into credit. */
(() => {
  'use strict';
  const owner = window.KMActivityProgress;
  if (!owner || window.KMArabicPath) return;
  const skills = ['read', 'write', 'listen', 'play'];
  const prefix = 'arabic-path-v1:';
  function load(skill) {
    if (!owner.isCurrent()) return null;
    try { return JSON.parse(owner.storage.getItem(prefix + skill)); }
    catch { return null; }
  }
  function save(skill, value) {
    if (!owner.isCurrent()) return;
    try {
      const key = prefix + skill;
      const encoded = JSON.stringify(value);
      if (encoded !== owner.storage.getItem(key)) owner.storage.setItem(key, encoded);
    } catch { /* Full or disabled storage must never interrupt an exercise. */ }
  }
  const valid = n => Number.isSafeInteger(n) && n >= 0 && n <= 10000;
  function summary(data) {
    if (!data || !valid(data.total) || !data.total || !valid(data.done) || data.done > data.total) return null;
    const { done, total, review, next, locked, stage, reviewing, reviewAt } = data;
    return {
      done, total, review: valid(review) ? review : 0,
      next: typeof next === 'string' ? next.trim().slice(0, 100) : '',
      locked: locked === true,
      reviewing: typeof reviewing === 'boolean' ? reviewing : review > 0,
      reviewAt: Number.isSafeInteger(reviewAt) && reviewAt > 0 ? reviewAt : null,
      stage: valid(stage) && stage < 20 ? stage : null
    };
  }
  function report(skill, data) {
    if (!skills.includes(skill) || !owner.isCurrent()) return;
    const result = summary(data);
    if (!result) return;
    save(skill, result);
  }
  function snapshot() {
    return Object.fromEntries(skills.map(skill => {
      const row = summary(load(skill));
      // A reminder may become due while the learner is away. Only the exercise
      // itself can determine the exact count or record a successful review.
      if ((skill === 'read' || skill === 'listen') && row?.reviewAt && row.reviewAt <= Date.now() && !row.reviewing) {
        row.reminder = true;
        row.reviewing = true;
        row.next = skill === 'read' ? 'Relire une leçon' : 'Retrouver les mots appris';
        row.stage = null;
        row.locked = false;
      }
      return [skill, row];
    }));
  }
  // Placement is only a suggested starting point. It is separate from results.
  function placement() {
    const value = load('placement');
    return valid(value) && value < 20 ? value : null;
  }
  function place(stage) {
    if (valid(stage) && stage < 20) save('placement', stage);
  }
  function startedReading() {
    if (placement() !== null) save('placement', null);
  }
  window.KMArabicPath = { report, snapshot, placement, place, startedReading };
})();
