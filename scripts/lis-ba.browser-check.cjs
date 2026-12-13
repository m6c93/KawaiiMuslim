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
    return audio.currentSrc && new URL(audio.currentSrc).pathname.endsWith('/'+name+'.mp3') && audio.currentTime > 0;
  }, clip);

  const current = () => page.evaluate(() => {
    const {resume} = JSON.parse(KMActivityProgress.storage.getItem('kmw-read-course-v2'));
    const ba = {...KMCurriculum.units[0].missions[0],unit:0};
    return KMCourseState.sequence(ba,resume)[resume.step];
  });

  // At first even the guest workshop must not suggest a mixed dictation.
  await tap('nav [data-nav="workshop"]');
  assert.equal(await page.locator('[data-dict-size]').count(),0);
  await tap('nav [data-nav="home"]');
  await tap('[data-unit="0"]');
  assert.equal(await page.locator('[data-mission]').count(),1);
  await tap('[data-mission="letter-1"]');
  await tap('.lag-learn');
  await listen('letter-02');
  await tap('#next');
  await listen('sound-02-a');
  const short = async (value) => {
    assert.equal(await page.locator('.single-sound').count(),1);
    assert.equal(await page.locator('.single-sound .vowel-form').textContent(),value);
    const box = await page.locator('#next').boundingBox();
    assert.ok(box.y + box.height <= page.viewportSize().height);
  };
  await short('بَ');
  await tap('.vowel-name');
  await listen('letter-02');
  await tap('[data-sound="a"]');
  await listen('sound-02-a');
  await tap('#next');
  await listen('sound-02-u');
  await short('بُ');
  await tap('[data-exit]');
  await page.reload({waitUntil:'domcontentloaded'});
  await tap('[data-resume]');
  await short('بُ');
  await tap('#next');
  await listen('sound-02-i');
  await short('بِ');
  await tap('.vowel-name');
  await listen('letter-02');
  await tap('.single-sound');
  await listen('sound-02-i');
  await tap('#next');
  const fish = await current();
  await listen('sound-02-'+fish.vowel);
  assert.deepEqual(new Set(await page.locator('.lag-fish').evaluateAll(nodes=>nodes.map(el=>el.dataset.value))),
    new Set(['بَ','بُ','بِ']));
  await tap('[data-vowel-silent]');
  await tap('.lag-fish[data-value="'+fish.ar+'"]');
  await tap('#next');
  const sign = await current();
  await listen('sound-02-'+sign.vowel);
  await tap('[data-sign="'+sign.vowel+'"]');
  await tap('#next');
  const decode = await current();
  assert.equal(new Set([fish.vowel,sign.vowel,decode.vowel]).size,3);
  await tap('[data-try-reading]');
  await tap('[data-decode-text]');
  await tap('.decode-keys button:text-is("'+decode.phon+'")');
  await tap('.task-content button:text-is("Vérifier")');
  for(const [key,base,extended] of [['a','بَ','بَا'],['u','بُ','بُو'],['i','بِ','بِي']]){
    await tap('#next');
    await listen('sound-02-'+key);
    await short(base);
    await tap('#next');
    await listen('long-02-'+key);
    await short(extended);
    if(key==='u'){
      await tap('[data-exit]');
      await page.reload({waitUntil:'domcontentloaded'});
      await tap('[data-resume]');
      await short(extended);
      await tap('.sound-back');
      await short(base);
      await tap('#next');
      await listen('long-02-u');
    }
  }
  await tap('#next');
  const length = await current();
  await tap('[data-choice="'+length.answer+'"]');
  await tap('#next');
  await listen('letter-02');
  await tap('.dict-keyboard');
  assert.deepEqual(await page.locator('.dict-key').allTextContents(),['ب']);
  await tap('.dict-keyboard');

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
  assert.match(await page.locator('.finish').innerText(), /3\s*\/\s*4/);
  await tap('[data-follow]');
  assert.match(await page.locator('h1').innerText(), /Alif/);
  const ba = await page.evaluate(() =>
    JSON.parse(KMActivityProgress.storage.getItem('kmw-read-course-v2')).results['letter-1']);
  assert.equal(ba.passed, false);
  assert.equal(ba.audioLater, true);
  assert.deepEqual(ba.missed, [fish.id]);
  await tap('[data-exit]');
  await tap('nav [data-nav="progress"]');
  await tap('[data-review]');
  await tap('.syllable-prompt');
  await listen('sound-02-'+fish.vowel);
  await tap('.lag-fish[data-value="'+fish.ar+'"]');
  await tap('#next');
  const after = await page.evaluate(() =>
    JSON.parse(KMActivityProgress.storage.getItem('kmw-read-course-v2')).results['letter-1']);
  assert.ok(after.passed && !after.audioLater);

  // No old name quiz with unseen letters may reappear, even after an upgrade.
  for(const [edition,step] of [[5,1],[6,3]]){
    await page.evaluate(([edition,step])=>KMActivityProgress.storage.setItem('kmw-read-course-v2', JSON.stringify({
      version:2, resume:{id:'letter-1',edition,step,variant:0,review:false}
    })),[edition,step]);
    await page.reload({waitUntil:'domcontentloaded'});
    await tap('[data-resume]');
    await short('بَ');
    if(edition===6){
      await page.route('**/sound-02-a.mp3*', route => route.abort());
      await tap('[data-sound="a"]');
      await page.getByText('Son indisponible.',{exact:false}).waitFor();
      await page.unroute('**/sound-02-a.mp3*');
      await tap('#next');
      await listen('sound-02-u');
    }
  }
  // An older saved quiz still prints its answers in Latin characters.
  await page.evaluate(()=>KMActivityProgress.storage.setItem('kmw-read-course-v2', JSON.stringify({
    version:2, resume:{id:'short-1-1',edition:2,step:3,variant:0,review:false}
  })));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{window.KMArabicAccess={full:true};});
  await tap('[data-resume]');
  assert.equal(await page.locator('.spoken-choice [data-french]').count(),0);
  for(const [label,key] of [['ba','a'],['bou','u'],['bi','i']]){
    await tap('.spoken-choice:has([data-choice="'+label+'"]) .voice-key');
    await listen('sound-02-'+key);
  }
  // Resume the length lesson and check the recorded pairs on both engines.
  for(const [n,letter] of [[14,'ض'],[16,'ظ']]){
    await page.evaluate(n=>KMActivityProgress.storage.setItem('kmw-read-course-v2', JSON.stringify({
      version:2, resume:{id:'letter-'+n,edition:7,step:5,variant:0,review:false}
    })),n);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{window.KMArabicAccess={full:true};});
    await tap('[data-resume]');
    await tap('.single-sound');
    for(const [key,mark,extension] of [['a','َ','ا'],['u','ُ','و'],['i','ِ','ي']]){
      if(key!=='a')await tap('#next');
      await listen('sound-'+(n+1)+'-'+key);
      await short(letter+mark);
      const duration=await page.locator('#pronunciationAudio').evaluate(audio=>audio.duration);
      await tap('#next');
      await listen('long-'+(n+1)+'-'+key);
      await short(letter+mark+extension);
      const longer=await page.locator('#pronunciationAudio').evaluate(audio=>audio.duration);
      assert.ok(longer >= duration + 0.30, letter+mark+' should have a distinct long vowel');
      await page.waitForFunction(()=>document.getElementById('pronunciationAudio').ended);
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(engine === chromium && process.env.CHROMIUM_PATH ?
      {executablePath:process.env.CHROMIUM_PATH, args:['--disable-gpu']} : {});
    try {
      await check(browser);
      console.log(engine.name(), 'Bâ alone, short and long vowels including ض and ظ, dictation, silent review, Alif and v5/v6 upgrade OK');
    } finally { await browser.close(); }
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
