const assert = require('node:assert/strict');
const { webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Run against the static site to catch WebKit canvas regressions during a real room visit.
async function checkRoomMotion() {
  const browser = await webkit.launch({ headless:true });
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'], locale:'fr-FR' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:4319';
    await page.goto(new URL('/mon-mimi/?guest=1', origin).href, { waitUntil:'domcontentloaded' });
    await page.getByRole('button', { name:'Habiller Mimi' }).tap();
    await page.getByRole('button', { name:'Nœud', exact:true }).tap();
    const bow = page.locator('.dress-first-styles [data-value="pastel-corail"]');
    await bow.tap();
    assert.equal(await bow.getAttribute('aria-pressed'), 'true');
    await page.locator('.dress-done').tap();
    await page.locator('#bird').scrollIntoViewIfNeeded();

    const reference = await page.evaluateHandle(async () => {
      const portrait = document.createElement('canvas');
      await paintDressedBird(portrait, 'happy', () => true);
      return portrait;
    });
    await page.waitForSelector('#bird[data-room-gesture="flutter"]', { timeout:16000 });
    const sample = await page.evaluate(async reference => {
      const canvas = document.querySelector('#mimi-room-gesture');
      const { width, height } = reference;
      const pixels = element => element.getContext('2d').getImageData(0, 0, width, height).data;
      const still = pixels(reference);
      let bodyArea = 0;
      for (let i=3; i<still.length; i+=4) if (still[i] >= 128) bodyArea++;
      let leastArea = Infinity, mostWingChanges = 0, frames = 0;
      // The left quarter of the open-wing pose contains a wing tip, away from the bow.
      for (let t=0; t<12 && !canvas.hidden; t++) {
        const moving = pixels(canvas);
        let area = 0, wingChanges = 0;
        for (let y=0; y<height; y++) {
          for (let x=0; x<width; x++) {
            const alpha = (y*width+x)*4+3;
            const opaque = moving[alpha] >= 128;
            if (opaque) area++;
            if (x<width/4 && opaque !== (still[alpha]>=128)) wingChanges++;
          }
        }
        frames++;
        leastArea = Math.min(leastArea, area);
        mostWingChanges = Math.max(mostWingChanges, wingChanges);
        await new Promise(resolve => setTimeout(resolve, 40));
      }
      return { frames, bodyArea, leastArea, mostWingChanges };
    }, reference);
    assert.ok(sample.frames>=4 && sample.bodyArea>0, 'Sample several painted frames');
    assert.ok(sample.leastArea >= sample.bodyArea*0.85, 'The entire bird must remain visible during the wingbeat');
    assert.ok(sample.mostWingChanges >= sample.bodyArea*0.003, 'The wing tip must actually move');

    await page.emulateMedia({ reducedMotion:'reduce' });
    await page.waitForFunction(() => {
      const bird = document.querySelector('#bird');
      return !bird.dataset.roomLife && bird.querySelector('#mimi-room-gesture').hidden &&
        getComputedStyle(bird.querySelector('.mimi-room-portrait')).animationName === 'none';
    });
    assert.deepEqual(errors, []);
    console.log('PASS: WebKit keeps the dressed bird visible, moves its wing and respects reduced motion.', sample);
  } finally {
    await browser.close();
  }
}

checkRoomMotion().catch(error => { console.error(error); process.exitCode = 1; });
