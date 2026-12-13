const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Serve the repository root on TEST_ORIGIN. Use a fresh guest profile per engine.
const url = new URL('/applications/lis-arabe/?guest=1', process.env.TEST_ORIGIN || 'http://127.0.0.1:4319');

async function check(browser) {
  const page = await browser.newPage({
    viewport:{width:320,height:580}, locale:'fr-FR', hasTouch:true, isMobile:true
  });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.setDefaultTimeout(7500);
  await page.route('https://**', route =>
    new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
  await page.goto(url.href, {waitUntil:'domcontentloaded'});

  async function tap(selector) {
    await page.locator(selector).tap();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Horizontal overflow after '+selector);
  }
  const listen = clip => page.waitForFunction(name => {
    const audio = document.getElementById('pronunciationAudio');
    return audio.currentSrc.endsWith('/'+name+'.mp3') && audio.currentTime > 0;
  }, clip);

  const current = () => page.evaluate(() => {
    const {resume} = JSON.parse(KMActivityProgress.storage.getItem('kmw-read-course-v2'));
    const ba = {...KMCurriculum.units[0].missions[0],unit:0};
    return KMCourseState.sequence(ba,resume)[resume.step];
  });

  // Exercise the new lesson with its randomly assigned vowels.
  await tap('[data-resume]');
  await tap('.lag-learn');
  await listen('letter-02');
  await tap('#next');
  await listen('sound-02-a');
  assert.equal(await page.locator('.vowel-tile.explored').count(),1);
  await tap('.vowel-name');
  await listen('letter-02');
  await tap('[data-sound="a"]');
  await listen('sound-02-a');
  await tap('#next');
  await listen('sound-02-u');
  await tap('[data-exit]');
  await page.reload({waitUntil:'domcontentloaded'});
  await tap('[data-resume]');
  assert.equal(await page.locator('.vowel-tile.explored').count(),2);
  assert.equal(await page.locator('.vowel-tile[aria-pressed="true"]').getAttribute('data-sound'),'u');
  await tap('#next');
  await listen('sound-02-i');
  assert.equal(await page.locator('.vowel-tile.explored').count(),3);
  await tap('#next');
  const fish = await current();
  await listen('sound-02-'+fish.vowel);
  await tap('.lag-fish[data-value="'+fish.ar+'"]');
  await tap('#next');
  await tap('[data-choice="Bâ"]');
  await tap('#next');
  const sign = await current();
  await listen('sound-02-'+sign.vowel);
  await tap('[data-sign="'+sign.vowel+'"]');
  await tap('#next');
  await tap('[data-silent]');
  await tap('.lag-fish[data-value="1"]');
  await tap('#next');
  const decode = await current();
  assert.equal(new Set([fish.vowel,sign.vowel,decode.vowel]).size,3);
  await tap('[data-try-reading]');
  await tap('[data-decode-text]');
  await tap('.decode-keys button:text-is("'+decode.phon+'")');
  await tap('.task-content button:text-is("Vérifier")');
  await tap('#next');
  await listen('letter-02');

  // Trace the bar first, then correct the missing dot without losing the reading score.
  const slate = page.locator('.km-ardoise');
  const model = await page.evaluate(() => KMArabicStrokes[1]);
  async function stroke(points) {
    await slate.scrollIntoViewIfNeeded();
    const box = await slate.boundingBox();
    for (const [i,[x,y]] of points.entries()) {
      await page.mouse.move(box.x+x*box.width/768, box.y+y*box.height/768);
      if (!i) await page.mouse.down();
    }
    await page.mouse.up();
  }
  await stroke(model.strokes[0].points);
  await tap('.dict-check');
  assert.match(await page.locator('.dict-message[data-answer="retry"]').innerText(),/point/);
  for (const dot of model.dots) await stroke([dot]);
  await tap('.dict-check');
  await page.locator('.dict-message[data-answer="right"]').waitFor();
  await tap('#next');
  assert.match(await page.locator('.finish').innerText(), /4\s*\/\s*5/);
  await tap('[data-follow]');
  assert.match(await page.locator('h1').innerText(), /Alif/);
  const ba = await page.evaluate(() =>
    JSON.parse(KMActivityProgress.storage.getItem('kmw-read-course-v2')).results['letter-1']);
  assert.equal(ba.passed, false);
  assert.equal(ba.audioLater, true);
  assert.deepEqual(ba.missed, ['letter-1:2']);
  await tap('[data-exit]');
  await tap('nav [data-nav="progress"]');
  await tap('[data-review]');
  await tap('.lag-prompt');
  await listen('letter-02');
  await tap('.lag-fish[data-value="1"]');
  await tap('#next');
  const after = await page.evaluate(() =>
    JSON.parse(KMActivityProgress.storage.getItem('kmw-read-course-v2')).results['letter-1']);
  assert.ok(after.passed && !after.audioLater);

  // Restore a pre-vowel lesson. Saved step numbers and the two audio controls must still work.
  await page.evaluate(() => KMActivityProgress.storage.setItem('kmw-read-course-v2', JSON.stringify({
    version:2, resume:{id:'letter-1',edition:5,step:0,variant:0,review:false}
  })));
  await page.reload({waitUntil:'domcontentloaded'});
  async function bothSounds() {
    for (const clip of ['letter-02','sound-02-a']) {
      await page.locator('[data-file="'+clip+'"]').waitFor({state:'visible'});
    }
  }
  await tap('[data-resume]');
  await tap('.lag-learn');
  await listen('letter-02');
  await tap('#next');
  await bothSounds();
  await listen('sound-02-a');
  const initialPosition = await page.locator('#next').boundingBox();
  assert.ok(initialPosition.y + initialPosition.height <= page.viewportSize().height);
  for (const clip of ['letter-02','sound-02-a']) {
    await tap('[data-file="'+clip+'"]');
    await listen(clip);
    assert.deepEqual(await page.locator('#next').boundingBox(), initialPosition);
  }
  await tap('[data-exit]');
  await page.reload({waitUntil:'domcontentloaded'});
  await tap('[data-resume]');
  await bothSounds();
  await page.route('**/sound-02-a.mp3', route => route.abort());
  await tap('[data-file="sound-02-a"]');
  await page.locator('.sound-notice').waitFor();
  await tap('#next');
  await page.locator('.lag-fish[data-value="1"]').waitFor();
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(engine === chromium && process.env.CHROMIUM_PATH ?
      {executablePath:process.env.CHROMIUM_PATH, args:['--disable-gpu']} : {});
    try {
      await check(browser);
      console.log(engine.name(), 'Bâ, three vowels, dictation, silent review, Alif and v5 resume OK');
    } finally { await browser.close(); }
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
