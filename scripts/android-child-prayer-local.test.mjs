import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../km-activity-sync.js', import.meta.url), 'utf8');
const journal = 'kmw-salah-journal-v1';
const invocation = 'kmw-weekly-dua-preview-v1';
const bedtime = 'kmw-dua-sleep-week-202612280000';
const songs = 'kmw-aya-chansons-v1';
const stamps = 'kmw-aya-premium-stamps';
const androidAgent = 'Mozilla/5.0 (Linux; Android 16) Chrome/145.0 Mobile KMWAndroid/1.0';

function session({ userAgent, scope = 'child:sample', entries = {}, rows = [] }) {
  const values = new Map(Object.entries(entries).map(([key, value]) => [key, JSON.stringify(value)]));
  const events = new Map();
  const timers = new Map();
  const reads = [];
  const writes = [];
  let timeoutId = 0;

  const storage = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    applyRemote: (key, value) => values.set(key, JSON.stringify(value)),
    keys: () => [...values.keys()],
    logicalKey: key => key,
  };
  const db = {
    auth: { getSession: async () => ({ data: { session: {} } }) },
    from(table) {
      assert.equal(table, 'child_activity_progress');
      const read = { child: null, keys: null };
      reads.push(read);
      return {
        select() { return this; },
        eq(column, child) {
          assert.equal(column, 'child_profile_id');
          read.child = child;
          return this;
        },
        in(column, keys) {
          assert.equal(column, 'progress_key');
          read.keys = Array.from(keys);
          return this;
        },
        then(resolve) {
          // Simulate an overbroad response to check the client independently of the query filter.
          return Promise.resolve({ data: rows }).then(resolve);
        },
      };
    },
    async rpc(name, data) {
      assert.equal(name, 'save_child_activity_progress');
      writes.push(data);
      return { data: { applied: true, revision: data.p_revision + 1, state: data.p_state } };
    },
  };
  const document = {
    hidden: false,
    readyState: 'complete',
    addEventListener(name, callback) { events.set(name, callback); },
    dispatchEvent() {},
  };
  vm.runInNewContext(source, {
    navigator: { userAgent },
    window: { KMActivityProgress: { scope, storage, isCurrent: () => true }, KMAuth: { client: () => db } },
    document,
    addEventListener(name, callback) { events.set(name, callback); },
    setTimeout(callback) { timers.set(++timeoutId, callback); return timeoutId; },
    clearTimeout(id) { timers.delete(id); },
    CustomEvent: class {},
    crypto: { randomUUID: () => 'test-operation' },
  });
  return {
    reads,
    writes,
    read: key => JSON.parse(values.get(key) || 'null'),
    write(key, value) {
      storage.setItem(key, JSON.stringify(value));
      events.get('km-activity-write')?.({ detail: key });
    },
    async flush() {
      for (let i = 0; i < 10 && timers.size; i++) {
        const [id, callback] = timers.entries().next().value;
        timers.delete(id);
        await callback();
      }
      assert.equal(timers.size, 0, 'Sync timer must settle');
    },
  };
}

test('Android child prayer stays local through startup, legacy retry and new writes', async () => {
  const priorAttempt = { revision: 1, state: { done: 1 }, pending: { id: 'legacy-id', state: { done: 2 } } };
  const app = session({
    userAgent: androidAgent,
    entries: { [journal]: { done: 2 }, ['sync:' + journal]: priorAttempt, [songs]: ['alif'] },
    rows: [
      { progress_key: journal, state: { done: 9 }, revision: 4 },
      { progress_key: invocation, state: { practiced: 8 }, revision: 2 },
      { progress_key: stamps, state: ['stamp'], revision: 1 },
    ],
  });
  await app.flush();

  assert.deepEqual(app.reads, [{ child: 'sample', keys: [songs, stamps] }]);
  assert.deepEqual(app.read(journal), { done: 2 });
  assert.deepEqual(app.read('sync:' + journal), priorAttempt);
  assert.equal(app.read(invocation), null);
  assert.deepEqual(app.read(stamps), ['stamp']);
  assert.deepEqual(app.writes.map(data => data.p_key), [songs]);

  app.write(journal, { done: 3 });
  app.write(invocation, { practiced: 1 });
  app.write(bedtime, 1);
  await app.flush();
  assert.deepEqual(app.read(journal), { done: 3 });
  assert.deepEqual(app.read(invocation), { practiced: 1 });
  assert.equal(app.read(bedtime), 1);
  assert.deepEqual(app.writes.map(data => data.p_key), [songs]);
});

for (const userAgent of ['Mozilla/5.0 Chrome/145.0', 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15']) {
  test('Existing child prayer sync is preserved on ' + userAgent, async () => {
    const app = session({ userAgent, entries: { [journal]: { done: 2 }, [invocation]: { practiced: 1 } } });
    await app.flush();
    assert.deepEqual(app.reads, [{ child: 'sample', keys: null }]);
    assert.deepEqual(app.writes.map(data => data.p_key), [journal, invocation]);
  });
}

test('Android parent retains the existing no-child-sync behaviour', async () => {
  const app = session({ userAgent: androidAgent, scope: 'parent:sample', entries: { [journal]: { done: 2 } } });
  await app.flush();
  assert.deepEqual(app.reads, []);
  assert.deepEqual(app.writes, []);
  assert.deepEqual(app.read(journal), { done: 2 });
});
