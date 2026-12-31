/* Touch regression checks for the deck and card rewards. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const requested = new URL(req.url, 'http://localhost').pathname;
  const filename = path.resolve(root, '.' + (requested === '/' ? '/index.html' : requested));
  if (!filename.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  try {
    res.setHeader('Content-Type', filename.endsWith('.css') ? 'text/css' : filename.endsWith('.js') ? 'text/javascript' : 'text/html');
    res.end(fs.readFileSync(filename));
  } catch { res.writeHead(404).end(); }
});
let browser;
async function open(width, height, touch) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('locus_tutorial_v1_done','1');
    let seed=123456;
    Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  });
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.evaluate(() => {
    document.querySelectorAll('.modal-overlay').forEach(e => e.classList.remove('show','active'));
    const pick = document.getElementById('preworld-pick-modal');
    if (pick) pick.style.display = 'none';
    starterPicksDoneByWorld = {'1':true,'2':true,'3':true,'4':true};
    preLevelStarterPicksInProgress = false;
    startLevel(7,{openingSeed:123,openingObjective:'level-7-all-colors-10'});
  });
  await page.waitForTimeout(350);
  return {page, errors};
}

async function swipeUp(page) {
  const pos = await page.locator('#deck-modal-content').evaluate(el => {
    const rect = el.getBoundingClientRect();
    const card = [...el.querySelectorAll('.preworld-pick-card')].reverse().map(c=>c.getBoundingClientRect())
      .find(r => r.top+r.height/2 < rect.bottom-10 && r.top+r.height/2 > rect.top+60);
    return {x:card.left+card.width/2,y:card.top+card.height/2,end:rect.top+5};
  });
  const session = await page.context().newCDPSession(page);
  for (let i=0;i<=10;i++) {
    await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',
      touchPoints:[{x:pos.x,y:pos.y-(pos.y-pos.end)*i/10}]});
    await page.waitForTimeout(20);
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await session.detach();
  await page.waitForTimeout(400);
}

(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  for (const [width,height] of [[390,685],[320,568],[768,1024],[667,320]]) {
    const {page,errors}=await open(width,height,true);
    const shot = async name => {
      if (process.env.SHOTS) await page.screenshot({path:path.join(process.env.SHOTS,name+width+'.png')});
    };
    await shot('bonus');
    assert.equal(await page.locator('.objective-toast.start-bonus.show').count(),1);
    await page.evaluate(()=>{
      while (ownedDeckBlueprints.length<15) {
        const {blueprint,card}=buildRewardChoices({count:1,colorsPalette:NON_WILDCARD_COLORS})[0];
        ownedDeckBlueprints.push(blueprint);
        drawPile.push(card);
      }
    });
    await page.locator('#deck-preview').tap();
    const content=page.locator('#deck-modal-content');
    await page.waitForTimeout(300);
    await shot('deck');
    assert.equal(await page.locator('.objective-toast.start-bonus:visible').count(),0);
    assert.equal(await content.locator('.deck-modal-card').count(),15);
    const close=page.locator('#deck-modal-close');
    const before=await close.boundingBox();
    if (width<520 || height<430) {
      await swipeUp(page);
      assert.ok(await content.evaluate(el=>el.scrollTop>0),'swipe on card scrolls deck');
      for (let i=0;i<5 && await content.evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight>2);i++) await swipeUp(page);
      assert.ok(await content.evaluate(el=>el.lastElementChild.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1));
      assert.deepEqual(await close.boundingBox(),before);
      await shot('end');
    }
    await close.tap();
    await page.evaluate(()=>startMini34RewardSequence());
    for (let step=1;step<=3;step++) {
      await page.getByText('Kaart '+step+' van 3').waitFor();
      if(step===1) await shot('mini');
      assert.ok(await page.locator('#golden-unlock-content').evaluate(el=>
        el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1));
      await page.locator('.reward-card').nth(step-1).tap();
      assert.equal(await page.evaluate(()=>ownedDeckBlueprints.length),15+step);
    }
    await page.evaluate(()=>{UPGRADES.goldenCards.purchased=true; openGoldenUnlockModal()});
    await page.waitForTimeout(250);
    await shot('gold');
    await page.locator('.reward-card').first().tap();
    assert.ok(await page.evaluate(()=>ownedDeckBlueprints.at(-1).isGolden));
    await page.evaluate(()=>openMulticolorRewardPicker());
    await shot('multi');
    assert.ok(await page.locator('.reward-color').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.locator('.reward-card').last().tap();
    assert.equal(await page.evaluate(()=>ownedDeckBlueprints.at(-1).color.code),'rainbow');
    await page.evaluate(()=>openXLRewardPicker('xxl'));
    await shot('xl');
    await page.locator('.reward-card').last().tap();
    await page.evaluate(()=>openLevel2UpgradeModal(ownedDeckBlueprints,bp=>window.testPick=bp,'points'));
    await shot('upgrade');
    assert.equal(await content.evaluate(el=>el.scrollTop),0);
    if(width===390) {
      await swipeUp(page);
      assert.ok(await content.evaluate(el=>el.scrollTop>0));
      assert.ok(await page.evaluate(()=>!window.testPick),'swiping does not select a card');
    }
    await content.locator('button').first().tap();
    assert.ok(await page.evaluate(()=>window.testPick===ownedDeckBlueprints[0]));
    assert.deepEqual(errors,[]);
    console.log('PASS deck and rewards',width,height);
    await page.close();
  }
})().catch(err=>{console.error(err); process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
