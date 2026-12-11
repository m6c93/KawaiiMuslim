const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:4319';
const dataDir = path.resolve(__dirname, '../applications/coran/data');

// Only the identity and subscription response are fixtures. The real family access client,
// wardrobe, chapter files, Arabic text rendering and reader run as on the static site.
async function profile(browser, {mobile,classic=false,allowed=false}) {
  const page = await browser.newPage(mobile ? devices['iPhone 13'] : {viewport:{width:1280,height:800}});
  page.setDefaultTimeout(7500);
  const access = {allowed, chapters:[]};
  await page.route('**/km-auth.js*', route => route.fulfill({ contentType:'application/javascript', body:`
    window.KMAuth={getSession:async()=>({access_token:'local-fixture'}),
      client:()=>({auth:{onAuthStateChange(){}}})};` }));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({
    contentType:'application/javascript', body:'window.supabase={};' }));
  await page.route('**/api/mimi-family*', async route => {
    assert.equal(route.request().headers().authorization, 'Bearer local-fixture');
    const id = new URL(route.request().url()).searchParams.get('chapter');
    if (id) access.chapters.push(Number(id));
    if (!access.allowed) return route.fulfill({status:403, json:{access:'subscribe'}});
    if (!id) return route.fulfill({json:{access:'allowed'}});
    assert.match(id, /^\d{1,3}$/);
    const chapter = JSON.parse(await fs.readFile(path.join(dataDir,id+'.json'),'utf8'));
    await route.fulfill({json:{access:'allowed',chapter}});
  });
  await page.addInitScript(classic => {
    const childId='mimi-collection-test-child';
    localStorage.setItem('km-active-profile-v2',JSON.stringify({type:'child',id:childId}));
    const key='kmw.monmimi.profile:child:'+childId+':kmw.monmimi.dressing.v1';
    if (classic && !localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({scarf:'pastel-iris'}));
  },classic);
  await page.goto(new URL('/mon-mimi/',origin).href, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(status => KMFamilyAccess.status()===status,allowed ? 'allowed' : 'subscribe');
  return {page,access};
}

async function checkPages(page, list, expected, allowed) {
  await page.locator(`[data-review-list="${list}"]`).click();
  const found=[];
  for (let i=0; i<=expected.length; i++) {
    const rows = page.locator('.rv-results [data-review-chapter]');
    await rows.first().waitFor();
    const entries=await rows.evaluateAll(items=>items.map(node=>({
      id:Number(node.dataset.reviewChapter), locked:node.classList.contains('rv-locked')
    })));
    for (const {id,locked} of entries) {
      assert.equal(locked,!allowed && id!==1,`Reading access for chapter ${id}`);
      found.push(id);
    }
    const next = page.locator('[data-review-action="page-next"]');
    if (!await next.isVisible() || !await next.isEnabled()) break;
    await next.click();
  }
  assert.deepEqual(found,expected,`Exact chapter order and count for ${list}`);
}

async function readings(page,access) {
  const publicChapterRequests=[];
  page.on('request', request=>{
    const id = new URL(request.url()).pathname.match(/\/applications\/coran\/data\/(\d+)\.json$/);
    if (id) publicChapterRequests.push(Number(id[1]));
  });
  await page.locator('.room-book').click();
  await checkPages(page,'amma',Array.from({length:37},(_,i)=>114-i),access.allowed);
  await checkPages(page,'all',Array.from({length:114},(_,i)=>i+1),access.allowed);
  const search = page.locator('[data-review-search]');
  for (const [term,id] of [['١١٤',114],['البقرة',2],['Āl Fâtihâ',1]]) {
    await search.fill(term);
    await page.locator(`.rv-results [data-review-chapter="${id}"]`).waitFor();
    assert.equal(await page.locator('.rv-results [data-review-chapter]').count(),1);
  }
  await search.fill('2');
  await page.locator('[data-review-chapter="2"]').click();
  const readingMember=access.allowed;
  if (readingMember) {
    await page.locator('[data-review-step="1"]').waitFor();
    assert.match(await page.locator('.rv-position').textContent(),/286/);
    assert.ok((await page.locator('.rv-arabic').textContent()).trim());
    assert.deepEqual(access.chapters,[2]);
    access.allowed=false;
    await page.evaluate(()=>KMFamilyAccess.refresh(true));
  } else assert.deepEqual(access.chapters,[], 'Free readers cannot request protected chapters');
  await page.locator('[data-review-action="free"]').waitFor();
  assert.equal(await page.locator('.rv-arabic').count(),0,'Paid reading closed when unavailable');
  await page.locator('[data-review-action="free"]').click();
  await page.locator('[data-review-step="1"]').waitFor();
  await page.locator('[data-review-action="manual"]').click();
  await page.locator('[data-review-action="confirm"]').click();
  await page.locator('[data-review-step="2"]').waitFor();
  assert.deepEqual([...new Set(publicChapterRequests)],[1],'Only Al-Fatiha uses the free chapter route');
  if (readingMember) {
    assert.notEqual(await page.evaluate(()=>visibleStyle('scarf')),'pastel-iris','Membership ended, paid scarf becomes unavailable');
    access.allowed=true;
    await page.evaluate(()=>KMFamilyAccess.refresh(true));
    assert.equal(await page.evaluate(()=>visibleStyle('scarf')),'pastel-iris','Saved scarf returns when membership is restored');
  }
}

async function wardrobe(page,classic,allowed) {
  await page.getByRole('button',{name:'Habiller Mimi'}).click();
  const counts=await page.evaluate(()=>Object.entries(dressingGroups).map(([key,group])=>{
    MimiDressing.open(group.space,key);
    const choices=[...document.querySelectorAll('.dress-choice[data-level="0"]')].filter(node=>
      !['aucun','aucune'].includes(node.dataset.value));
    return {key,all:choices.length,available:choices.filter(node=>!node.disabled).length};
  }));
  assert.ok(counts.length>=20);
  for (const {key,all,available} of counts) {
    assert.equal(all,10,key+' visible styles');
    const restricted=['ribbons','scarf','satchel'].includes(key);
    assert.equal(available,restricted && !classic && !allowed ? 3 : 10,key+' accessible styles');
  }
  if (!classic && !allowed) {
    await page.evaluate(()=>MimiDressing.open('mimi','satchel'));
    for (let i=0; i<5; i++) {
      await page.getByRole('button',{name:'Surprends-moi !',exact:true}).click();
      assert.ok(['pastel-miel','pastel-caramel','pastel-iris'].includes(await page.evaluate(()=>visibleStyle('satchel'))));
    }
  }
  await page.evaluate(()=>MimiDressing.open('mimi','scarf'));
  const fourth=page.locator('.dress-choice[data-value="pastel-iris"]');
  if (classic || allowed) {
    assert.equal(await fourth.isEnabled(),true);
    await fourth.click();
    await page.waitForFunction(()=>visibleStyle('scarf')==='pastel-iris');
  } else {
    assert.equal(await fourth.isDisabled(),true);
    assert.equal(await fourth.locator('.lock-glyph').isVisible(),true);
  }
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(status=>KMFamilyAccess.status()===status,allowed?'allowed':'subscribe');
  assert.equal(await page.evaluate(()=>visibleStyle('scarf')==='pastel-iris'),classic||allowed);
}

async function run() {
  const engines={chromium,webkit};
  for (const name of process.env.TEST_BROWSER ? [process.env.TEST_BROWSER] : Object.keys(engines)) {
    const executablePath=name==='chromium'?process.env.CHROMIUM_EXECUTABLE_PATH:undefined;
    const browser=await engines[name].launch({headless:true,executablePath});
    try {
      for (const options of [{mobile:true},{mobile:false,classic:true},{mobile:false,allowed:true}]) {
        const {page,access}=await profile(browser,options);
        try {
          await wardrobe(page,Boolean(options.classic),Boolean(options.allowed));
          if (!options.classic) await readings(page,access);
        } finally { await page.context().close(); }
      }
      console.log(`PASS: ${name} checks starter, existing and family wardrobes and the guided Quran catalogue.`);
    } finally { await browser.close(); }
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
