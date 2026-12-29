// node --test scripts/family-checkout.test.mjs (Node 22.13+). No network or provider credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const source = path => stripTypeScriptTypes(readFileSync(
  new URL('../supabase/functions/' + path, import.meta.url), 'utf8'));
const billing = source('_shared/billing.ts').replace(/^export /gm, '');
const checkout = source('create-checkout-session/index.ts').replace(/^import .*;$/gm, '');
const { SITE_URL, PLANS } = vm.runInNewContext(billing + '\n;({ SITE_URL, PLANS })');
const planCode = 'family_1_child';
const episode = '/applications/kawaii-muslim-story/?episode=4';
const now = Date.parse('2026-12-29T12:05:00Z');
const appleAccess = { user_id: 'p1', environment: 'Production', apple_status: 1,
  revoked_at: null, expires_at: new Date(now + 60000).toISOString() };

function setup({ id = 'p1', profile = {}, subscription = {}, apples = [], failed, time = now } = {}) {
  const customers = [], sessions = [], reads = [];
  let handler;
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [time])); }
    static now() { return time; }
  }
  class Stripe {
    customers = { create: async (body, options) => {
      customers.push({ body, ...options });
      return { id: 'cus_mock' };
    }};
    checkout = { sessions: { create: async (body, options) => {
      sessions.push({ body, ...options });
      return { url: 'https://checkout.example.test/session' };
    }}};
  }
  // Apply the actual Supabase filters to the fixture rows, including ownership.
  function from(table) {
    reads.push(table);
    let rows = {
      profiles: [{ id, role: 'parent', is_active: true, ...profile }],
      subscriptions: [{ user_id: 'unrelated', stripe_subscription_id: 'sub_other', status: 'active' },
        ...(subscription ? [{ user_id: id, ...subscription }] : [])],
      apple_subscriptions: apples,
    }[table];
    const result = data => failed === table
      ? { data: null, error: { message: 'read failed' } }
      : { data, error: null };
    return {
      select() { return this; },
      eq(k, v) { rows = rows.filter(row => row[k] === v); return this; },
      is(k, v) { return this.eq(k, v); },
      in(k, values) { rows = rows.filter(row => values.includes(row[k])); return this; },
      gt(k, v) { rows = rows.filter(row => row[k] > v); return this; },
      single() { return result(rows.length === 1 ? rows[0] : null); },
      maybeSingle() { return this.single(); },
      limit(n) { return result(rows.slice(0, n)); },
    };
  }
  function createClient(_url, _key, options) {
    if (!options) return { from };
    const valid = options.global.headers.Authorization === 'Bearer test';
    return { auth: { getUser: async () => ({ data: { user: valid ? { id } : null },
      error: valid ? null : { message: 'invalid session' } }) } };
  }
  vm.runInNewContext(checkout, {
    PLANS, SITE_URL, Stripe, createClient, Date: Clock, crypto: webcrypto, TextEncoder, Response,
    Deno: { env: { get: () => 'mock' }, serve: fn => { handler = fn; } },
  });
  async function send(body = { planCode }, method = 'POST', signedIn = true) {
    const req = new Request('https://edge.example.test/checkout', {
      method, headers: signedIn ? { Authorization: 'Bearer test' } : {},
      ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
    });
    return handler(req);
  }
  return { send, customers, sessions, reads };
}

async function refused(config, expected, body, provider) {
  const app = setup(config);
  const response = await app.send(body);
  assert.equal(response.status, expected);
  const data = await response.json();
  assert.ok(data.error);
  if (provider) assert.equal(data.provider, provider);
  assert.equal(app.customers.length + app.sessions.length, 0);
}

test('Preflight, wrong method and unauthenticated requests never read billing or touch Stripe', async () => {
  const app = setup();
  const preflight = await app.send({}, 'OPTIONS', false);
  assert.equal(preflight.status, 200);
  assert.equal(preflight.headers.get('access-control-allow-origin'), SITE_URL);
  assert.equal((await app.send({}, 'GET')).status, 405);
  assert.equal((await app.send({ planCode }, 'POST', false)).status, 401);
  assert.equal(app.reads.length + app.customers.length + app.sessions.length, 0);
});

test('Only active parent profiles can create a checkout for a listed plan', async () => {
  for (const profile of [{ role: 'admin' }, { role: 'support' }, { is_active: false }])
    await refused({ profile }, 403);
  for (const code of ['', 'unknown', '__proto__', 'constructor', 'toString', undefined])
    await refused({}, 400, { planCode: code });
});

test('Existing Stripe obligations prevent duplicate signups', async () => {
  for (const status of ['active', 'trialing', 'past_due', 'unpaid', 'paused'])
    await refused({ subscription: { stripe_subscription_id: 'sub_mock', status } }, 409, undefined, 'stripe');
});

test('Active or grace-period Apple access blocks checkout even alongside a Stripe trial', async () => {
  for (const apple_status of [1, 4])
    await refused({ apples: [{ ...appleAccess, apple_status }] }, 409, undefined, 'apple');
  await refused({ apples: [appleAccess], subscription: { stripe_subscription_id: 'sub_mock',
    status: 'trialing' } }, 409);
});

test('Expired, revoked, sandbox and unrelated Apple rows do not prevent checkout', async () => {
  const apples = [{ apple_status: 2 }, { expires_at: new Date(now).toISOString() },
    { revoked_at: new Date(now - 1000).toISOString() }, { environment: 'Sandbox' },
    { user_id: 'another_parent' }].map(values => ({ ...appleAccess, ...values }));
  const app = setup({ apples, subscription: { stripe_customer_id: 'cus_return',
    stripe_subscription_id: 'sub_old', status: 'canceled' } });
  assert.equal((await app.send()).status, 200);
  assert.equal(app.customers.length, 0);
  assert.equal(app.sessions[0].body.customer, 'cus_return');
});

test('Unavailable profile or billing reads fail closed before creating any customer', async () => {
  for (const failed of ['profiles', 'subscriptions', 'apple_subscriptions'])
    await refused({ failed }, 503);
});

test('Each family plan keeps the selected price, trial and safe confirmation/cancellation destinations', async () => {
  for (const [planCode, plan] of Object.entries(PLANS)) {
    const app = setup({ subscription: null });
    const res = await app.send({ planCode, next: episode, priceId: 'ignored', trial_period_days: 30 });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).url, 'https://checkout.example.test/session');
    const { body } = app.sessions[0];
    assert.equal(body.mode, 'subscription');
    assert.equal(body.customer, 'cus_mock');
    assert.equal(body.client_reference_id, 'p1');
    assert.equal(body.line_items[0].price, plan.priceId);
    assert.equal(body.line_items[0].quantity, 1);
    assert.equal(body.payment_method_collection, 'always');
    assert.equal(body.subscription_data.trial_period_days, 7);
    assert.equal(body.subscription_data.metadata.plan_code, planCode);
    assert.equal(body.success_url, SITE_URL + '/Profils.dc.html?abonnement=confirme&setup=1&session_id={CHECKOUT_SESSION_ID}&next=' + encodeURIComponent(episode));
    assert.equal(body.cancel_url, SITE_URL + '/Compte.dc.html?paiement=annule&plan=' + planCode + '&next=' + encodeURIComponent(episode) + '#planOptions');
  }
});

test('Only allowlisted content survives both redirects', async () => {
  for (const next of [undefined, 'https://example.test/', '//example.test/', '/Compte.dc.html',
    episode + '&extra=1', encodeURIComponent(episode), '/books/tawakkul.html?leaf=5',
    '/books/miracles-du-coran.html?leaf=6', '/books/hijabi-girls.html', episode.slice(0, -1) + '5']) {
    const app = setup();
    assert.equal((await app.send({ planCode, next })).status, 200);
    const { success_url, cancel_url } = app.sessions[0].body;
    const valid = next?.startsWith('/books/') || next?.endsWith('episode=5');
    for (const target of [success_url, cancel_url]) {
      const url = new URL(target);
      assert.equal(url.origin, SITE_URL);
      assert.equal(url.searchParams.get('next'), valid ? next : null);
      assert.equal(url.searchParams.has('extra'), false);
    }
  }
});

test('Concurrent retries use stable Stripe parameters and separate keys by account, offer and destination', async () => {
  const app = setup();
  const intent = { planCode, next: episode };
  const responses = await Promise.all([app.send(intent), app.send(intent)]);
  assert.ok(responses.every(r => r.status === 200));
  const [first, retry] = app.sessions;
  assert.ok(first.idempotencyKey && app.customers[0].idempotencyKey);
  assert.deepEqual(first, retry);
  assert.deepEqual(app.customers[0], app.customers[1]);
  await app.send({ ...intent, planCode: 'family_2_children' });
  await app.send({ planCode });
  assert.equal(new Set(app.sessions.map(s => s.idempotencyKey)).size, 3);
  assert.equal(new Set(app.customers.map(s => s.idempotencyKey)).size, 1);
  for (const config of [{ id: 'p2' }, { time: now + 1800000 }]) {
    const other = setup(config);
    assert.equal((await other.send(intent)).status, 200);
    assert.notEqual(other.sessions[0].idempotencyKey, first.idempotencyKey);
    assert.notEqual(other.customers[0].idempotencyKey, app.customers[0].idempotencyKey);
  }
});

test('Aya uses only a whitelisted channel, only on the two locked episodes and only on the checkout',async()=>{
  for (const [next,ayaSource,accepted] of [[episode,'instagram',true],[episode,'email@invalid',false],
    [episode,'https://example.test',false],['/books/tawakkul.html?leaf=5','instagram',false],
    [episode.replace('=4','=5'),'tiktok',true],[null,'partenaire',false]]){
    const app=setup();
    assert.equal((await app.send({planCode,next,ayaSource})).status,200);
    const {body}=app.sessions[0];
    assert.equal(body.metadata.aya_source,accepted?ayaSource:undefined);
    assert.equal(body.subscription_data.metadata.aya_source,undefined);
    assert.equal(new URL(body.cancel_url).searchParams.get('aya_source'),accepted?ayaSource:null);
    assert.equal(new URL(body.success_url).searchParams.has('aya_source'),false);
    assert.equal(body.subscription_data.trial_period_days,7);
  }
});
