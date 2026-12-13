const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Serve the repository root on TEST_ORIGIN. Includes the real web shell and return links.
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:4319';
const url = new URL('/Applications.dc.html?guest=1#mon-coin-arabe', origin).href;

async function check(browser,width,height) {
  const page = await browser.newPage({viewport:{width,height},locale:'fr-FR',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(7500);
  await page.route('https://**', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const frame = page.frameLocator('iframe.is-active');
  const app = frame.locator('#mon-coin-arabe');
  const read = expression => app.evaluate(expression);
  await app.waitFor();
  assert.ok(await read(()=>document.body.scrollWidth <= innerWidth));
  assert.equal(await read(()=>document.querySelector('.arabic-scene img').getAnimations().length),0);
  const links = () => app.locator('.arabic-choice').evaluateAll(nodes=>nodes.map(a=>a.id));
  const order = await links();
  const tap = selector => app.locator(selector).click();
  async function answer(text) {
    await app.locator('.check-options').getByRole('button',{name:text,exact:true}).click();
    await tap('#check-content .arabic-primary');
  }
  await tap('#arabic-assess');
  const bottom = await page.locator('.km-app-nav').boundingBox();
  const modal = await app.locator('dialog').boundingBox();
  assert.ok(!bottom || modal.y + modal.height <= bottom.y, 'Bottom navigation must not cover answers');
  await answer('ث');
  assert.match(await app.locator('#check-title').textContent(), /Tâ/);
  await answer('ب');
  assert.match(await app.locator('#check-title').textContent(), /trois lettres/);
  await tap('#check-close');
  assert.equal(await read(()=>KMArabicPath.placement()), null);
  await tap('#arabic-assess');
  for(const text of ['ب','خ','بِ','ت','قِطَّة','Un livre','Sous la chaise','Sara','Il s’est mis à pleuvoir','À dix heures du matin']) {
    await answer(text);
  }
  await tap('button.check-extra');
  assert.equal(await read(()=>KMArabicPath.placement()),19);
  assert.equal(await read(()=>KMArabicPath.snapshot().read),null);
  assert.match(await app.locator('#arabic-next').getAttribute('href'), /etape=19/);
  await read(()=>{
    KMArabicPath.startedReading();
    KMActivityProgress.remember('/applications/lis-arabe/');
    KMArabicPath.report('read',{done:3,total:110,stage:1,next:'Découvrir Thâ'});
  });
  assert.match(await app.locator('#arabic-next').getAttribute('href'), /colorie-ecris/);
  await read(()=>KMArabicPath.report('play',{done:1,total:16,next:'Où sont les points ?',review:1}));
  assert.match(await app.locator('#arabic-next').getAttribute('href'), /mode=letters/);
  assert.deepEqual(await links(),order);
  await tap('#arabic-assess');
  await tap('button.check-extra');
  await tap('#check-content .arabic-primary');
  await page.waitForURL('**/applications/lis-arabe/**');
  assert.equal(new URL(page.url()).searchParams.get('etape'),'0');
  assert.equal(new URL(page.url()).searchParams.get('guest'),'1');
  await page.locator('[data-resume]').click();
  assert.equal(await page.evaluate(()=>KMArabicPath.placement()),null);
  assert.equal(await page.evaluate(()=>KMArabicPath.snapshot().read.done),0);
  await page.close();
}

(async()=>{
  for(const engine of [chromium,webkit]){
    const browser = await engine.launch(engine===chromium && process.env.CHROMIUM_PATH ?
      {executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']} : {});
    try {
      await check(browser,320,580);
      await check(browser,810,1080);
      console.log(engine.name(), 'placement, review, guest links and touch layouts OK');
    } finally { await browser.close(); }
  }
})().catch(err=>{console.error(err); process.exitCode=1;});
