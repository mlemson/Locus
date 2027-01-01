// End-of-level recovery. A controlled yellow board gives a known winning move.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  const errors = [];
  try {
    for (const touch of [true,false]) {
      const viewport = touch ? {width:390,height:844} : {width:1366,height:768};
      const page = await browser.newPage({viewport,hasTouch:touch,isMobile:touch});
      page.setDefaultTimeout(5000);
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('locus_tutorial_v1_done','1'));
      await page.goto(process.env.LOCUS_TEST_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href);
      const click = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
      const shot = async name => {
        if (!process.env.LOCUS_SHOTS) return;
        await page.waitForTimeout(300);
        await page.screenshot({path:path.join(process.env.LOCUS_SHOTS,viewport.width+name+'.png')});
      };
      const setup = () => page.evaluate(() => {
        hideAllModals();
        closePreworldPickModal();
        preLevelStarterPicksInProgress=false;
        preLevelStarterPicksDone=true;
        starterPicksDoneByWorld={1:true,2:true,3:true,4:true};
        startLevel(1,{openingSeed:123,openingObjective:'level-1-yellow-6'});
        const card = (name,color,matrix) => instantiateBlueprint(createCardBlueprint(
          {name,category:'standard',matrix},colors.find(c=>c.name===color)));
        const domino = card('Domino','geel',[[1],[1]]);
        currentHand = [domino,card('T','paars',[[1,1,1],[0,1,0]]),
          {...card('Kopie','blauw',[[1]]),isDeckCopy:true}];
        discardPile = [];
        discardCurrentHand();
        const line = card('I','geel',[[1],[1],[1],[1]]);
        currentHand = [line,card('Vierkant','blauw',[[1,1],[1,1]]),
          card('Hoek','groen',[[1,0],[1,1]])];
        drawPile = [];
        selectedCardId = line.id;
        const before = getCoinStateSnapshot();
        const placed = placeShape(document.querySelector('#yellow-zone'),0,10,line.matrix,line.color);
        finalizeCardPlacement(placed,before);
        resetCoins();
        for(let i=0;i<3;i++) addCoin();
        const available = getLastChanceCards();
        if (!available.includes(domino) || available.includes(line) || available.some(c=>c.isDeckCopy)) throw Error('eligibility');
        return {id:domino.id,hand:currentHand.map(c=>c.id),pile:discardPile.map(c=>c.id)};
      });
      const state = () => page.evaluate(() => ({
        coins:getSpendableCoinCount(),used:lastChanceUsed,won:isCurrentObjectiveCompleted(),
        hand:currentHand.map(c=>c.id),pile:discardPile.map(c=>c.id)
      }));
      const offer = page.locator('#table-end-block');
      await setup();
      assert.ok(await offer.isVisible(),'offer a single square when all remaining cards are locked');
      await shot('locked');
      await click('#table-end-block');
      assert.equal((await state()).coins,1);
      await shot('paid');
      await page.evaluate(()=>{restoreBonusCharge('purchased');clearPurchasedPlacement()});
      await click('#undo-inline-btn');
      assert.ok(await offer.isHidden(),'undo restores normal final-hand cards');
      const start = await setup();
      const initial = await state();
      const domino = '#last-chance-options [data-card-id="'+start.id+'"]';
      await click('#new-cards-btn');
      await page.waitForSelector('#last-chance[open]');
      await shot('last');
      for (const [width,height] of touch ? [[320,568],[667,375],[390,844]] : [[1024,600],[1366,768]]) {
        await page.setViewportSize({width,height});
        await page.waitForTimeout(200);
        const ok = await page.evaluate(()=>{
          const d = document.querySelector('#last-chance');
          const actions = d.querySelector('footer').getBoundingClientRect();
          const grid = d.querySelector('#last-chance-options');
          return actions.bottom<=innerHeight && d.scrollWidth<=d.clientWidth+1 && grid.scrollWidth<=grid.clientWidth+1 &&
            [...grid.querySelectorAll('i')].every(i => {
              const b=i.getBoundingClientRect(),box=i.closest('button').getBoundingClientRect();
              return b.width>0 && b.left>=box.left && b.right<=box.right && b.bottom<=box.bottom;
            });
        });
        assert.ok(ok,'fit '+width);
      }
      if (touch) await click('#last-chance [data-back]');
      else await page.keyboard.press('Escape');
      assert.deepEqual(await state(),initial);
      await click('#new-cards-btn');
      await click('#last-chance-options button:first-child');
      await click('#new-cards-btn');
      await click(domino);
      assert.ok(await offer.isHidden(),'last chance card stays playable');
      assert.deepEqual(await state(),initial);
      assert.equal(await page.locator('#card-options .card-option:not(.selection-disabled)').count(),1);
      await shot('picked');
      assert.equal(await page.evaluate(() => {
        selectedCardId = lastChanceCard.id;
        const invalid = placeShape(document.querySelector('#yellow-zone'),0,10,lastChanceCard.matrix,lastChanceCard.color);
        selectedCardId = null;
        return invalid;
      }),null);
      assert.deepEqual(await state(),initial);
      const play = async () => {
        if (touch) {
          await click('#card-options .card-option');
          await page.getByRole('button',{name:'Geel speelgebied',exact:true}).tap();
          await page.waitForTimeout(350);
          await click('#yellow-zone .cell[data-x="0"][data-y="8"]');
        } else {
          await click('#card-options .card-option');
          const cells = await Promise.all([8,9].map(y => page.locator('#yellow-zone .cell[data-x="0"][data-y="'+y+'"]').boundingBox()));
          const x = cells[0].x+cells[0].width/2, y = (cells[0].y+cells[1].y+cells[0].height)/2;
          await page.mouse.move(x,y,{steps:10});
          await page.waitForTimeout(300);
          assert.deepEqual(await page.evaluate(()=>[lastBaseX,lastBaseY]),[0,8]);
          await page.mouse.click(x,y);
        }
      };
      await play();
      const end = await state();
      assert.equal(end.used,true);
      assert.equal(end.won,true);
      assert.deepEqual(end.pile,initial.pile);
      assert.deepEqual(end.hand,initial.hand);
      assert.equal(end.coins,await page.evaluate(()=>coinsCollectedThisLevel - cardPlacementHistory.at(-1).progressBefore.coinsCollectedThisLevel));
      await page.waitForTimeout(450);
      await click('#undo-inline-btn');
      assert.deepEqual(await state(),initial);
      await click('#new-cards-btn');
      await click(domino);
      await play();
      assert.deepEqual(await state(),end);
      await click('#new-cards-btn');
      await page.evaluate(()=>{if(confirmCompleteLayer.classList.contains('show')) confirmCompleteYes.click()});
      assert.ok(await page.evaluate(()=>lastRoundWasSuccess && !lastChanceDialog.open));
      console.log('PASS Last Chance, change, invalid move, win, undo, replay',touch?'touch':'mouse');
      if (!touch) {
        await setup();
        const guards = await page.evaluate(()=>{
          const tests=[];
          const blocked=()=>tests.push(getLastChanceCards().length===0);
          spendCoins(1);blocked();addCoin();
          bonusEchoExtraTurns=1;blocked();bonusEchoExtraTurns=0;
          drawPile.push(currentHand[0]);blocked();drawPile=[];
          window._locusScenarioMode=true;blocked();window._locusScenarioMode=false;
          nonGoldenCardPlayedThisTurn=false;blocked();nonGoldenCardPlayedThisTurn=true;
          const blue=currentHand[0], zone=document.querySelector('#blue-zone');
          offerLastChance();
          const choose=()=>[...lastChanceOptions.children].find(b=>b.dataset.cardId===String(blue.id)).click();
          choose();
          for(let i=0;i<4;i++)addCoin();
          const m=getZoneMetrics(zone);
          for(let x=m.minX;x<=m.maxX;x++){
            const y=m.maxY-1;
            if(!canPlace(zone,x,y,blue.matrix))continue;
            selectedCardId=blue.id;
            const before=getCoinStateSnapshot();
            finalizeCardPlacement(placeShape(zone,x,y,blue.matrix,blue.color),before);
            break;
          }
          tests.push(lastChanceUsed && !isCurrentObjectiveCompleted() && currentHand.length===1 && getSpendableCoinCount()>=4);
          blocked();
          undoInlineAllowUndoAt=0;undo();
          tests.push(!lastChanceUsed && getSpendableCoinCount()===7 && currentHand[0]===blue);
          offerLastChance();choose();spendCoins(6);
          selectedCardId=blue.id;
          tests.push(!placeShape(zone,m.minX,m.maxY-1,blue.matrix,blue.color) && !lastChanceUsed && getSpendableCoinCount()===1);
          return tests;
        });
        assert.ok(guards.every(Boolean),JSON.stringify(guards));
        await setup();
        await click('#new-cards-btn');
        await click('#last-chance [data-finish]');
        assert.ok(await page.evaluate(()=>!lastRoundWasSuccess && !lastChanceUsed && roundModalLayer.classList.contains('show')));
        console.log('PASS price, copies, bonus priority, locked hand, one use and declining');
      }
      if (!touch) {
        await page.evaluate(()=>{
          hideAllModals();
          startLevel(31);
          const green = currentHand.find(c=>c.color.name==='groen');
          green.matrix = [[1]];
          drawPile = [];
          discardCurrentHand();
          resetCoins();
          for(let i=0;i<8;i++) addCoin();
          saveGameState();
        });
        const citadel = await page.evaluate(()=>{
          const card = getLastChanceCards().find(c=>c.color.name==='groen');
          if (!card || !offerLastChance()) return false;
          [...lastChanceOptions.children].find(el=>el.dataset.cardId===String(card.id)).click();
          const zone = document.querySelector('#green-zone');
          const start = zone.querySelector('.w4-green-start');
          selectedCardId=card.id;
          const before=getCoinStateSnapshot();
          finalizeCardPlacement(placeShape(zone,+start.dataset.x,+start.dataset.y,card.matrix,card.color),before);
          return lastChanceUsed && getSpendableCoinCount()>=5 && !card.unplayedDiscard;
        });
        assert.ok(citadel);
        const ended = await state();
        await page.reload();
        const restarted = await state();
        assert.equal(restarted.coins,ended.coins,'restarting does not refund the paid move');
        assert.equal(restarted.used,false);
        assert.ok(restarted.hand.length>0 && restarted.pile.length===0);
        assert.equal(await page.evaluate(()=>getLastChanceCards().length),0);
        console.log('PASS Citadel paid placement and fresh hand after reload');
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
