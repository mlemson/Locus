// Browser checks for campaign and bonus shops. The long journey simulates won rounds.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  const errors = [];
  try {
    for (const touch of [false,true]) {
      const page = await browser.newPage({viewport:touch ? {width:390,height:844} : {width:1366,height:768},hasTouch:touch,isMobile:touch});
      page.setDefaultTimeout(4500);
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => {
        localStorage.setItem('locus_tutorial_v1_done','1');
        let seed=101;
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      });
      const url = process.env.LOCUS_TEST_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
      await page.goto(url);
      const click = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
      const state = () => page.evaluate(() => [currentLevel,getSpendableCoinCount(),ownedDeckBlueprints.length,
        drawPile.length + currentHand.length]);
      const yellow = await page.evaluate(() => {
        closePreworldPickModal();
        preLevelStarterPicksInProgress=false;
        preLevelStarterPicksDone=true;
        starterPicksDoneByWorld={1:true,2:true,3:true,4:true};
        startLevel(1,{openingSeed:123,openingObjective:'level-1-yellow-6'});
        const zone = document.querySelector('#yellow-zone');
        const text = () => document.querySelector('#objective-current').textContent;
        const before = text();
        addBonusCharge('yellow',1);
        const coins = getCoinStateSnapshot();
        const result = placeShape(zone,0,12,getBonusShape('yellow'),colors.find(c => c.name==='geel'));
        finalizeBonusPlacement(result,coins,{colorKey:'yellow'});
        const after = text();
        undoInlineAllowUndoAt = 0;
        undo();
        return [before,after,text()];
      });
      assert.match(yellow[0],/0\/6/);
      assert.match(yellow[1],/2\/6/);
      assert.equal(yellow[0],yellow[2]);
      await page.evaluate(() => {
        startLevel(10);
        resetCoins();
        for(let i=0;i<24;i++) addCoin();
        openRandomFreeBonusUpgradeModal();
      });
      await click('#shop-bonus-container button');
      const initial = await page.evaluate(() => bonusInventory.yellow);
      await page.evaluate(() => openBonusShopModal('yellow'));
      await click('#shop-bonus-container button');
      assert.deepEqual(await page.evaluate(()=>[getSpendableCoinCount(),bonusInventory.yellow]),[19,initial+1]);
      await page.evaluate(() => {currentLevel=11;openShopModal(()=>startLevel(currentLevel))});
      for (const [width,height] of touch ? [[320,568],[667,375],[844,390],[768,1024],[390,844]] : [[1366,768],[1024,600],[1920,1080]]) {
        await page.setViewportSize({width,height});
        await page.waitForTimeout(300);
        const issues = await page.evaluate(() => {
          const q=s=>document.querySelector(s), box=el=>el.getBoundingClientRect();
          const bad=[];
          const wallet=q('#shop-coin-balance');
          if (wallet.textContent!=='19' || parseFloat(getComputedStyle(wallet).paddingLeft)<parseFloat(getComputedStyle(wallet,'::before').width)
            || box(wallet).right>box(q('#shop-modal-close')).left) bad.push('wallet');
          const body=q('#shop-modal .shop-content-grid');
          const next=box(q('#shop-modal-skip'));
          if (next.bottom>innerHeight || next.height<42 || next.top<box(body).bottom || next.right>innerWidth) bad.push('footer');
          if (!box(q('#shop-modal-message')).height || body.scrollWidth>body.clientWidth+1) bad.push('scroll');
          for (const card of q('#shop-card-options').children) {
            const b=box(card);
            if (b.right>innerWidth || b.left<0 || b.bottom>box(body).bottom+1 || b.width<60) bad.push('card');
            for (const piece of card.querySelectorAll('i,button,.offer-label')) {
              const r=box(piece);
              if (r.width<1 || r.left<b.left || r.right>b.right || r.bottom>b.bottom || piece.scrollWidth>piece.clientWidth+1) bad.push(piece.tagName);
            }
          }
          return bad;
        });
        assert.deepEqual(issues,[],width+'px');
      }
      await click('.shop-card-fixed:first-child button');
      assert.equal(await page.locator('.shop-card-fixed:first-child button').isDisabled(),true);
      assert.match(await page.locator('#shop-deck-count').textContent(),/7 kaarten · 3 handen/);
      const before = await state();
      const bought = await page.evaluate(() => {
        const dup = document.querySelector('.shop-card-fixed button');
        dup.dispatchEvent(new Event('click'));
        const mystery = document.querySelector('.shop-card-random button');
        mystery.click();
        mystery.dispatchEvent(new Event('click'));
        return [getSpendableCoinCount(),ownedDeckBlueprints.length,mystery.disabled,JSON.parse(localStorage.locusGameSave).ownedDeckBlueprints.length];
      });
      assert.deepEqual(bought,[before[1]-6,8,true,8]);
      await click('#shop-modal-skip');
      assert.deepEqual(await state(),[11,bought[0],8,8]);
      await page.reload();
      assert.deepEqual(await state(),[11,bought[0],8,8]);
      console.log('PASS yellow progress + undo, bonus shops, layout, purchases, reload',touch?'touch':'mouse');
      if (!touch) {
        const journey = await page.evaluate(() => {
          logWorldProgress=()=>{};
          starterPicksDoneByWorld={1:true};
          resetCoins();
          startLevel(1);
          let auto=0;
          openShopModal(()=>auto++);
          const changes=[];
          for (let level=1;level<=30;level++) {
            addCoin(); addCoin(); addCoin();
            showRoundModal(true,50,getSpendableCoinCount());
            roundModalNext.click();
            hideUnlockModal();
            if (!shopModalLayer.matches('.campaign-shop.show') || currentLevel!==level+1) throw Error('transition '+level);
            const next=getWorldAndSubLevel(level+1);
            const cost=getEffectiveUpgradeCost('portals');
            if (currentLevel>=5) for(const id of Object.keys(UPGRADES)) {
              if (isUpgradeAvailable(id) !== !!document.querySelector('[data-upgrade="'+id+'"]')) throw Error('unlock '+level+' '+id);
            }
            if (next.subLevel===1) changes.push([currentLevel,cost]);
            if (level%5===0) document.querySelector('.shop-card-fixed button').click();
            const size=ownedDeckBlueprints.length;
            document.querySelector('#shop-modal-close').click();
            if(next.subLevel===1) {
              if (!preworldPickLayer.classList.contains('show')) throw Error('starter '+level);
              for (const n of [4,5]) document.querySelector('#preworld-pick-grid [data-cost="'+n+'"]').click();
              document.querySelector('#preworld-pick-confirm').click();
            }
            if(currentWorld!==next.world || currentLevel!==level+1 || cost!==getEffectiveUpgradeCost('portals')
              || ownedDeckBlueprints.length!==size+2*Number(next.subLevel===1) || !currentHand.length) throw Error('start '+[level,currentWorld,currentLevel,cost,getEffectiveUpgradeCost('portals'),size,ownedDeckBlueprints.length,currentHand.length,preworldPickLayer.className,document.querySelector('#preworld-pick-confirm').disabled]);
          }
          return [auto,changes,ownedDeckBlueprints.length];
        });
        assert.deepEqual(journey,[1,[[11,40],[21,40],[31,40]],20]);
        console.log('PASS 30 transitions, purchases, world picks and prices');
      }
      await page.evaluate(() => {
        startLevel(8);
        resetCoins();
        for (let i=0;i<8;i++) addCoin();
        saveGameState();
        openShopModal(()=>startLevel(8));
      });
      const n = (await state())[2];
      await click('[data-upgrade="miniPack34"] button');
      for (let i=1;i<=3;i++) {
        await click('#golden-unlock-content > :first-child');
        await page.waitForFunction(count => ownedDeckBlueprints.length===count,n+i);
        const saved = await page.evaluate(()=>JSON.parse(localStorage.locusGameSave).ownedDeckBlueprints.length);
        assert.equal(saved, i===3 ? n+3 : n);
        await page.waitForFunction(() => !goldenUnlockLayer.classList.contains('show') ||
          !goldenUnlockContent.classList.contains('selection-disabled'));
      }
      assert.equal(await page.locator('#shop-coin-balance').textContent(),'0');
      assert.match(await page.locator('#shop-deck-count').textContent(),new RegExp('^'+(n+3)+' kaarten'));
      await click('#shop-modal-close');
      assert.deepEqual(await state(),[8,0,n+3,n+3]);
      console.log('PASS Compact Deck, three rewards and exact balance');
      await page.evaluate(() => {
        startLevel(20);
        // Golden Cards unlock in world 2 (18 x 2), Multicolour in world 1 (13).
        resetCoins();
        for (let i=0;i<49;i++) addCoin();
        openShopModal(()=>startLevel(20));
      });
      for (const id of ['goldenCards','wildcardCards']) {
        const selector = '[data-upgrade="'+id+'"] button';
        if (!await page.locator(selector).isVisible()) await click('.shop-more-upgrades summary');
        const size = (await state())[2];
        await click(selector);
        await click('#golden-unlock-content > :first-child');
        await page.waitForFunction(count => ownedDeckBlueprints.length===count,size+1);
        assert.match(await page.locator('#shop-deck-count').textContent(),new RegExp('^'+(size+1)+' kaarten'));
      }
      await click('#shop-modal-skip');
      assert.equal((await state())[1],0);
      console.log('PASS golden and multicolour rewards');
      if (!touch) {
        // The middle 2x2 square completes the innermost yellow ring in world 3.
        // Neither the purchase nor the next board should undo that ring.
        for (const name of ['geel','multikleur',null]) {
          const scores = await page.evaluate(name => {
            startLevel(28,{openingSeed:123});
            const score = () => Number(document.getElementById('yellow-score').textContent);
            const zone = document.getElementById('yellow-zone');
            const square = [[1,1],[1,1]];
            const yellow = colors.find(c => c.name==='geel');
            placeShape(zone,5,5,square,yellow);
            const earned = score();
            currentLevel = 29;
            resetCoins();
            for(let i=0;i<20;i++) addCoin();
            openShopModal(()=>startLevel(29,{openingSeed:124}));
            if (name) {
              const offer = createShopCard();
              offer.color = colors.find(c => c.name===name);
              handleShopPurchase(offer,6,document.querySelector('.shop-card-fixed'));
              if (ownedDeckBlueprints.at(-1).blueprintId!==offer.blueprintId) throw Error('purchase failed: '+name);
            }
            const shop = score();
            skipShop();
            const opening = score();
            updateScore();
            const afterRefresh = score();
            placeShape(zone,5,5,square,yellow);
            return [earned,shop,opening,afterRefresh,score()];
          },name);
          assert.deepEqual(scores,[12,12,0,0,12],'yellow ring after shop: '+name);
        }
        console.log('PASS yellow ring after yellow purchase, wildcard purchase and skipping');
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
