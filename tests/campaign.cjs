const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
    page.setDefaultTimeout(5000);
    page.setDefaultNavigationTimeout(20000);
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('locus_tutorial_v1_done','1'));
    await page.goto(process.env.LOCUS_TEST_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const grid = page.locator('#preworld-pick-grid');
    await grid.waitFor();
    for (const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1366,768]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(300);
      const issues = await grid.evaluate(g => {
        const bad = [];
        for (const item of g.children) {
          const box = item.getBoundingClientRect();
          for (const child of item.querySelectorAll('i,.preworld-choice-name,.preworld-cost')) {
            const b = child.getBoundingClientRect();
            if (b.width < 1 || b.left < box.left-1 || b.right > box.right+1 || b.bottom > box.bottom+1 || b.top < box.top-1)
              bad.push(item.dataset.key);
          }
          if (item.querySelectorAll('i').length !== Number(item.dataset.cost)) bad.push('cost');
        }
        if (g.scrollWidth > g.clientWidth+1) bad.push('horizontal overflow');
        const confirm = document.querySelector('#preworld-pick-confirm').getBoundingClientRect();
        if (confirm.bottom > innerHeight || confirm.height < 44 || confirm.top < g.getBoundingClientRect().bottom) bad.push('confirm');
        return bad;
      });
      assert.deepEqual(issues,[], 'card layout ' + width);
    }
    const pick = cost => grid.locator('[data-cost="' + cost + '"]').first();
    await pick(5).tap();
    assert.equal(await pick(5).getAttribute('aria-pressed'),'true');
    assert.equal(await grid.locator('[data-cost="5"]:enabled').count(),1);
    await pick(5).tap();
    assert.equal(await page.locator('#preworld-pick-budget').textContent(),'9');
    for (const cost of [2,3,4]) await pick(cost).tap();
    assert.equal(await page.locator('#preworld-pick-budget').textContent(),'0');
    await page.locator('#preworld-pick-confirm').tap();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => ownedDeckBlueprints.length),9);
    const greenZoom = page.locator('.table-tab[aria-controls=green-zone]');
    await greenZoom.tap();
    assert.equal(await page.locator('[data-zone=green] .table-edge:visible').count(),0,
      'the full starter tree fits when enlarged');
    await page.locator('#table-all').tap();
    console.log('PASS starter shapes, touch, budget, green navigation');

    // Level 1.7 can roll either a single-colour goal or a goal for all five.
    const startSeven=goal=>page.evaluate(openingObjective=>{
      startLevel(7,{openingSeed:123,openingObjective});
    },goal);
    const counts=()=>page.evaluate(()=>BONUS_ORDER.map(key=>bonusInventory[key]));
    await page.evaluate(()=>startLevel(9,{openingSeed:123,openingObjective:'level-9-all-colors-15'}));
    assert.deepEqual(await counts(),[2,2,2,2,2],'other all-colour objectives retain two bonuses');
    await startSeven('level-7-all-colors-10');
    assert.match(await page.locator('.objective-toast').textContent(),/1 startbonus per kleur/);
    assert.deepEqual(await counts(),[1,1,1,1,1]);
    await page.evaluate(()=>{spendBonusCharge('purple');addBonusCharge('green',3);saveGameState()});
    await page.reload();
    assert.equal(await page.evaluate(()=>currentObjectiveId),'level-7-all-colors-10');
    assert.deepEqual(await counts(),[1,1,1,1,1],'restart resets opening bonuses');
    await startSeven('level-7-blue-purple');
    assert.deepEqual(await counts(),[0,0,0,0,0]);
    console.log('PASS level 1.7 objective-specific starting bonuses on start and reload');

    const snapshot = () => page.evaluate(() => ({
      level:currentLevel, objective:currentObjectiveId, coins:getSpendableCoinCount(),
      hand:currentHand.map(c => [c.blueprintId,c.shapeName,c.color.name,!!c.isDeckCopy,!!c.isLuckyCopy]),
      pile:drawPile.map(c => c.blueprintId),
      cells:[...document.querySelectorAll('#board .cell:not(.void-cell)')].map(c =>
        [c.dataset.zoneId,c.dataset.x,c.dataset.y,c.classList.contains('gold-cell'),c.classList.contains('bold-cell'),
          c.classList.contains('active'),c.classList.contains('portal-cell'),c.classList.contains('end-cell'),c.querySelector('.symbol')?.className].join('/'))
    }));
    for (const level of [1,12,22,32]) {
      await page.evaluate(n => {
        starterPicksDoneByWorld = {1:true,2:true,3:true,4:true};
        portalsActive = n >= 11;
        UPGRADES.coinMaster.purchased = true;
        UPGRADES.extraHandSize.purchased = true;
        UPGRADES.luckyDraw.purchased = true;
        startLevel(n, {openingSeed:8723+n});
      },level);
      const before = await snapshot();
      await page.reload();
      const after = await snapshot();
      for (const key of Object.keys(before)) assert.deepEqual(after[key],before[key], 'reload ' + level + ' ' + key);
    }
    console.log('PASS reload across four worlds, objectives, cards, coins and maps');

    // Level 3.9 used to roll a second objective requiring 75% board coverage.
    const goal = 'level-29-penultimate';
    const goals = await page.evaluate(() => {
      startLevel(29, {openingSeed:8752});
      return OBJECTIVE_TEMPLATES[29].map(o => o.id);
    });
    assert.deepEqual(goals, [goal]);
    const opening = await snapshot();
    assert.equal(opening.objective, goal);
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('locusGameSave'));
      save.currentObjectiveId = 'level-29-all-zones-active';
      localStorage.setItem('locusGameSave', JSON.stringify(save));
    });
    await page.reload();
    assert.deepEqual(await snapshot(), opening, 'old 3.9 save keeps its opening and gets the score goal');
    const objective = page.locator('#objective-current');
    assert.match(await objective.textContent(), /Scoor 600 punten totaal/);
    const reached = await page.evaluate(() => [599,600,601,599].map(total => {
      // Check the displayed total, including bonuses and any unassigned penalty.
      updateObjectives({yellow:100,red:100,green:100,purple:100,blue:101,bonus:100,total,trapPenalty:601-total});
      return [isCurrentObjectiveCompleted(), document.getElementById('objective-current').textContent.includes('(voltooid)')];
    }));
    assert.deepEqual(reached, [[false,false],[true,true],[true,true],[false,false]]);
    console.log('PASS level 3.9 score target, completion text and old save');

    const checks = await page.evaluate(() => {
      const checks = {};
      const back = () => { undoInlineAllowUndoAt = 0; undo(); };
      // Use a fixed board containing a coin in purple. Some valid random boards have none.
      startLevel(1,{openingSeed:123});
      const zone = document.getElementById('purple-zone');
      const color = colors.find(c => c.name === 'paars');
      const testCard = (extras) => {
        const card = currentHand[0];
        Object.assign(card, {color, matrix:[[1]],isBonusBoost:false,isBonusEcho:false}, extras);
        selectedCardId = card.id;
        const coins = getCoinStateSnapshot();
        const result = placeShape(zone,3,3,card.matrix,color);
        if (card.isBonusEcho) result.bonuses = [{},{}];
        finalizeCardPlacement(result,coins);
      };
      const count = currentHand.length;
      testCard({isBonusEcho:true,bonusEchoVariant:'replay'});
      checks.echo = currentHand.some(c => c.isBonusEchoReplayCopy);
      back();
      checks.undoEcho = currentHand.length === count && !currentHand.some(c => c.isBonusEchoReplayCopy);
      testCard({isBonusBoost:true});
      checks.boost = bonusBoostActiveColors.size === 1;
      back();
      checks.undoBoost = bonusBoostActiveColors.size === 0;
      freePlacementsRemaining = 1;
      const coins = getCoinStateSnapshot();
      finalizeBonusPlacement(placeShape(zone,3,3,[[1]],color),coins,{colorKey:'free'});
      checks.spent = freePlacementsRemaining === 0;
      back();
      checks.refunded = freePlacementsRemaining === 1 && !zone.querySelector('.cell.active');
      const gold = zone.querySelector('.gold-cell:not(.void-cell)');
      const balance = getSpendableCoinCount(), collected = coinsCollectedThisLevel;
      const previous = getCoinStateSnapshot();
      if (!gold) throw Error('Expected purple test coin on board 123');
      const goldPlacement = placeShape(zone,+gold.dataset.x,+gold.dataset.y,[[1]],color);
      selectedCardId = currentHand[0].id;
      finalizeCardPlacement(goldPlacement,previous);
      checks.gold = coinsCollectedThisLevel === collected + 1;
      back();
      checks.undoGold = getSpendableCoinCount() === balance && coinsCollectedThisLevel === collected;
      checks.overhang = canPlace(zone,-1,0,[[2,1]]);
      checks.prices = getEffectiveUpgradeCost('coinMaster') === 8 &&
        [50,75,150,200].map(n => calculateCoinsForScore(n,true)).join() === '5,6,9,10';
      startLevel(31);
      const green = currentHand.find(c => c.color.name === 'groen');
      checks.green = !!green && cardHasPlayablePlacement(green);
      checks.keyPrice = !isUpgradeAvailable('world4StarterKey') && isUpgradeAvailable('world4StarterKey',33);
      const purple = document.getElementById('purple-zone');
      const locked = getCell(purple,5,4);
      locked.dataset.lockedDoorId = 'test-locked';
      const placed = placeShape(purple,4,4,[[1,2]],color);
      checks.blocked = placed?.cells.length === 1 && !locked.classList.contains('active');
      delete locked.dataset.lockedDoorId;
      return checks;
    });
    for (const [name,val] of Object.entries(checks)) assert.equal(val,true,name);
    console.log('PASS optional cells, Undo, free blocks, upgrades, Citadel opening');
    await page.evaluate(() => startLevel(31,{demoDeck:true}));
    const citadelOpening = await snapshot();
    await page.evaluate(() => {
      const card = currentHand.find(c => c.color.name === 'groen');
      const zone = document.querySelector('#green-zone');
      const start = zone.querySelector('.w4-green-start');
      const coins = getCoinStateSnapshot();
      card.matrix = [[1]];
      selectedCardId = card.id;
      const result = placeShape(zone,+start.dataset.x,+start.dataset.y,card.matrix,card.color);
      finalizeCardPlacement(result,coins);
      freePlacementsRemaining = 1;
      bonusInventory.green = 3;
      LocusWorld4.onBonusUsed('green');
      openWorld4Door(LocusWorld4.getLevelConfig().doors[0].id);
      saveGameState();
    });
    const balance = await page.evaluate(()=>getSpendableCoinCount());
    for (let attempt=1; attempt<=2; attempt++) {
      await page.reload();
      const restored = await snapshot();
      assert.deepEqual(restored,{...citadelOpening,coins:balance},'clean Citadel opening on reload '+attempt);
      assert.deepEqual(await page.evaluate(()=>[turnCount,nonGoldenCardPlayedThisTurn,cardsPlayedThisTurn,
        getRemainingBonusCharges(),LocusWorld4.getRuntime().stats.bonusesUsed,countWorld4OpenDoors(),
        ownedDeckBlueprints.length,LocusWorld4.getRuntime().lockedCardReserve.length,
        UPGRADES.coinMaster.purchased]),[1,false,0,0,0,0,40,12,true]);
    }
    // Old World 4 saves could resume with a spent deck, open gates and a missed cell limit.
    await page.evaluate(() => {
      startLevel(32);
      const old = JSON.parse(localStorage.locusGameSave);
      delete old.levelOpening;
      old.currentHand = old.drawPile = [];
      old.turnCount = 12;
      old.bonusInventory.green = 4;
      old.world4State = {level:32,allowedColors:['geel','groen','blauw','rood'],
        openDoors:['w4:32:gate:blue'],activeCells:[...document.querySelectorAll('#green-grid .cell:not(.void-cell)')]
          .slice(0,44).map(c=>({gridId:'green-grid',x:c.dataset.x,y:c.dataset.y}))};
      localStorage.locusGameSave = JSON.stringify(old);
    });
    await page.reload();
    const upgraded = await snapshot();
    assert.equal(upgraded.level,32);
    assert.ok(upgraded.hand.length>0 && upgraded.pile.length>0);
    assert.deepEqual(await page.evaluate(()=>[turnCount,LocusWorld4.activeCellCount(),getRemainingBonusCharges(),
      countWorld4OpenDoors(),getActiveBonusKeys(),LocusWorld4.getStarResults()[2].state]),
      [1,0,0,0,['yellow','green','blue'],'on-track']);
    await page.reload();
    assert.deepEqual(await snapshot(),upgraded,'old saves keep the new opening on subsequent reloads');
    const end = await page.evaluate(() => {
      startLevel(1);
      drawPile = [];
      currentHand = [{matrix:[[1]],color:{name:'geen'}}];
      renderCurrentHand();
      document.querySelector('#new-cards-btn').click();
      const lastHand = roundModalLayer.classList.contains('show');
      hideAllModals();
      startLevel(40);
      // Exercise the completion UI separately from the mechanics of the final puzzle.
      const original = window.LocusWorld4.isPrimaryComplete;
      window.LocusWorld4.isPrimaryComplete = () => true;
      showRoundModal(true,360,22);
      const finale = roundModalLayer.classList.contains('campaign-finished') && !roundModalNext.offsetWidth && !!roundModalRestart.offsetWidth;
      window.LocusWorld4.isPrimaryComplete = original;
      return {lastHand, finale};
    });
    assert.deepEqual(end,{lastHand:true,finale:true});
    assert.deepEqual(errors,[]);
    console.log('PASS Citadel fresh attempt, permanent rewards and legacy saves');
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
