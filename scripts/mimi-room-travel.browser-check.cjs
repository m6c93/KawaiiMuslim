const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:4319';
const roomURL = new URL('/mon-mimi/?guest=1', origin).href;
const routes = { snack:'.room-snack', sleep:'.room-pillow' };
const arrived = target => `#bird[data-travel-to="${target}"][data-travel-phase="arrived"]`;
const moving = target => `#bird[data-travel-to="${target}"][data-travel-phase="moving"]`;

async function openRoom(browser, { mobile, hungry, reduced=false }) {
  const screen = mobile ? devices['iPhone 13'] : { viewport:{width:1280, height:800} };
  const page = await browser.newPage({ ...screen, timezoneId:'UTC', locale:'fr-FR',
    reducedMotion:reduced?'reduce':'no-preference' });
  page.setDefaultTimeout(7500);
  const now = new Date(hungry ? '2026-12-10T12:00:00Z' : '2026-12-10T21:00:00Z');
  await page.clock.setFixedTime(now);
  await page.addInitScript(({at, hunger}) => {
    const prefix = 'kmw.monmimi.profile:guest:';
    if (!localStorage.getItem(prefix+'care.appetite.v1')) {
      localStorage.setItem(prefix+'care.appetite.v1', JSON.stringify({at, hunger, turn:0}));
      localStorage.setItem(prefix+'care.first-visit.v1', String(at));
    }
  }, {at:now.getTime(), hunger:hungry ? 75 : 12});
  await page.goto(roomURL, { waitUntil:'domcontentloaded' });
  return page;
}

// Normalised values compare the bird to the actual touchable furniture at every screen size.
async function position(page, target) {
  return page.evaluate(selector => {
    const rect = key => document.querySelector(key).getBoundingClientRect();
    const bird = rect('#bird'), prop = rect(selector), view = rect('.view');
    return {
      x:(bird.left+bird.width/2-view.left)/view.width,
      deltaX:(bird.left+bird.width/2-prop.left-prop.width/2)/view.width,
      footDeltaY:(bird.bottom-prop.bottom)/view.height
    };
  }, routes[target]);
}

async function arrival(browser, mobile, target) {
  const page = await openRoom(browser, {mobile, hungry:target==='snack'});
  try {
    await page.locator(moving(target)).waitFor();
    assert.equal(await page.evaluate(() => MimiBedtime.asleep()), false, 'Mimi should be awake in transit');
    const start = await position(page, target);
    await page.locator(arrived(target)).waitFor();
    const end = await position(page, target);
    if (target==='snack') {
      assert.ok(start.x-end.x>0.08 && end.deltaX>=-0.05 && end.deltaX<0.20, 'Walk left, next to the real basket');
      assert.ok(Math.abs(end.footDeltaY)<0.20, 'Stand by the basket on the floor');
      assert.equal(await page.locator('.room-snack .room-fruit-basket').isVisible(), true);
      assert.equal(await page.evaluate(() => section), 'home');
      const appetite = await page.evaluate(() => {
        const { hunger, mealTurn } = MimiCare.state();
        return { hunger, mealTurn };
      });
      assert.deepEqual(appetite, {hunger:75, mealTurn:0}, 'Reaching the basket must not feed the pet');
      await page.locator('.room-snack').click();
      await page.waitForFunction(() => section==='snack');
      assert.equal(await page.evaluate(() => MimiCare.state().mealTurn), 0);
    } else {
      assert.ok(end.x-start.x>0.08 && Math.abs(end.deltaX)<0.10 && Math.abs(end.footDeltaY)<0.20, 'Rest on the real cushion');
      await page.waitForFunction(() => MimiBedtime.asleep());
      await page.getByRole('button', {name:'Réveiller doucement Mimi',exact:true}).first().click();
      await page.waitForFunction(() => !MimiBedtime.asleep());
      // A stale arrival callback must not put an already awakened pet back to sleep.
      await page.waitForTimeout(2600);
      assert.equal(await page.evaluate(() => MimiBedtime.asleep()), false);
      assert.equal(await page.locator('#bird[data-travel-to="sleep"]').count(), 0);
    }
  } finally { await page.context().close(); }
}

async function interrupted(browser, activity) {
  const hungry = activity==='snack';
  const page = await openRoom(browser, {mobile:true, hungry});
  try {
    await page.locator(moving(hungry ? 'snack' : 'sleep')).waitFor();
    if (activity==='game') await page.locator('#mimi-play').click();
    else if (hungry) await page.locator('.room-snack').click();
    else await page.getByRole('button', {name:'Habiller Mimi'}).click();
    // Wait beyond the original journey duration, while the new activity stays open.
    await page.waitForTimeout(2600);
    if (activity==='game') await page.locator('#mimi-bubble').waitFor();
    else if (hungry) {
      assert.equal(await page.evaluate(() => section), 'snack');
      assert.equal(await page.evaluate(() => MimiCare.state().mealTurn), 0);
    } else await page.locator('.dress-quick').waitFor();
    assert.equal(await page.locator('#bird[data-travel-to]').count(), 0);
    assert.equal(await page.evaluate(() => MimiBedtime.asleep()), false);
  } finally { await page.context().close(); }
}

async function adoption(browser) {
  const page = await openRoom(browser, {mobile:true, hungry:true});
  try {
    await page.getByRole('button', {name:'Choisir mon compagnon'}).click();
    await page.getByRole('button', {name:'Chat', exact:true}).click();
    await page.locator('#pet-first-name').fill('Lila');
    await page.locator('.adopt-form button[type=submit]').click();
    await page.locator('.view').scrollIntoViewIfNeeded();
    // The adoption greeting supersedes the first need and cancels that journey.
    await page.locator('#bird[data-room-life="awake"][data-room-gesture="stretch"]').waitFor();
  } finally { await page.context().close(); }
}

async function reducedMotion(browser) {
  const page = await openRoom(browser, {mobile:true, hungry:true, reduced:true});
  try {
    await page.locator(arrived('snack')).waitFor({timeout:950});
    assert.equal(await page.locator(moving('snack')).count(), 0);
    assert.equal(await page.locator('#bird').evaluate(bird => bird.getAnimations({subtree:true}).some(
      animation => animation.playState==='running')), false);
    assert.equal(await page.evaluate(() => MimiCare.state().mealTurn), 0);
  } finally { await page.context().close(); }
}

async function run() {
  const engines = { webkit, chromium };
  const selected = process.env.TEST_BROWSER ? [process.env.TEST_BROWSER] : Object.keys(engines);
  for (const name of selected) {
    assert.ok(Object.hasOwn(engines,name), 'TEST_BROWSER must select webkit or chromium');
    const executablePath = name==='chromium' ? process.env.CHROMIUM_EXECUTABLE_PATH : undefined;
    const browser = await engines[name].launch({headless:true, executablePath});
    try {
      for (const mobile of [true,false]) {
        await arrival(browser,mobile,'snack');
        await arrival(browser,mobile,'sleep');
      }
      for (const activity of ['dressing','game','snack']) await interrupted(browser,activity);
      await adoption(browser);
      await reducedMotion(browser);
      console.log(`PASS: ${name} checks food, rest, wake, interruptions and reduced motion.`);
    } finally { await browser.close(); }
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
