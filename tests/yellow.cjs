// Paired yellow openings. Use legal moves, no lookahead into the draw pile.
// Measure three checkpoints in each game, before spending any score reward.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.addInitScript(() => localStorage.setItem('locus_tutorial_v1_done','1'));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const paid = process.argv.includes('--chance');
    const singlesTest = process.argv.includes('--singles');
    const journey = paid || singlesTest || process.argv.includes('--journey');
    const runs = await page.evaluate(({journey,paid,singlesTest}) => {
      closePreworldPickModal();
      preLevelStarterPicksInProgress = false;
      preLevelStarterPicksDone = true;
      starterPicksDoneByWorld = {1:true};
      const runs = [];
      const gold = colors.find(c => c.name === 'geel');
      const blocks = c => countShapeBlocks(c.matrix);
      function longestLine(card) {
        return Math.max(...getUniquePlayableTransforms(card.matrix).flatMap(shape =>
          shape.map(row => row.filter(Boolean).length)));
      }
      function bestMove(hand) {
        let best;
        for (const card of hand) {
          for (const zone of getCandidateZonesForColor(card.color.name)) {
            const m = getZoneMetrics(zone);
            for (const shape of getUniquePlayableTransforms(card.matrix)) {
              for (let x = m.minX; x <= m.maxX - shape[0].length + 1; x++) {
                for (let y = m.minY; y <= m.maxY - shape.length + 1; y++) {
                  const cells = collectPlacementCells(zone,x,y,shape);
                  if (!cells?.length || !passesPlacementRules(zone,cells)) continue;
                  let value = 0;
                  for (const cell of cells) {
                    if (journey) {
                      const key = getBonusKeyFromColorName(zone.dataset.color);
                      const bonus = getBonusKeyFromSymbol(cell.querySelector('.symbol'));
                      const need = k => k && (currentObjectiveId.includes(k) ||
                        (currentObjectiveId.endsWith('tricolor') && ['yellow','blue','purple'].includes(k))) &&
                        latestScoreSnapshot[k] < (k==='green' && currentLevel===3 ? 16 : k==='blue' && currentLevel===3 ? 20 : 8);
                      if (bonus) value += need(bonus) ? 140 : 45;
                      if (need(key)) value += 38;
                      if (cell.classList.contains('end-cell')) value += 160;
                      if (cell.classList.contains('gold-cell')) value += 8;
                      if (key==='blue' || key==='purple') {
                        if (cell.classList.contains('bold-cell')) value += 80;
                      }
                      if (key==='yellow' && +cell.dataset.x<2) value += 40 - 12*cell.dataset.x + +cell.dataset.y;
                      continue;
                    }
                    if (zone.id === 'yellow-zone' && cell.dataset.x === '0') value += 1000 + +cell.dataset.y;
                    if (getBonusKeyFromSymbol(cell.querySelector('.symbol')) === 'yellow') value += 100;
                    if (cell.classList.contains('gold-cell')) value += 20;
                    if (cell.classList.contains('end-cell')) value++;
                  }
                  if (!best || value > best.value) best = {card,zone,shape,x,y,value};
                }
              }
            }
          }
        }
        return best;
      }
      function place(move, key) {
        const {card,zone,shape,x,y} = move;
        if (!key) selectedCardId = card.id;
        const coins = getCoinStateSnapshot();
        const placed = placeShape(zone,x,y,shape,card.color);
        if (!placed) throw Error('A legal move was rejected');
        if (key) finalizeBonusPlacement(placed,coins,{colorKey:key});
        else finalizeCardPlacement(placed,coins);
      }
      // A single cell is most useful on the shortest route to a scoring tile.
      // Consider only zones that can still contribute to the current 1.3 goal.
      function planSingle() {
        let best;
        const goal = currentObjectiveId;
        const all = goal.includes('total');
        for (const key of ['green','blue','purple','yellow']) {
          if (!all && !goal.includes(key) && !(goal.includes('tricolor') && key!=='green')) continue;
          if (!all && !goal.includes('rows') && latestScoreSnapshot[key] >=
              (goal.includes('tricolor') ? 8 : key==='green' ? 16 : 20)) continue;
          const zone = document.getElementById(key+'-zone');
          const cells = [...zone.querySelectorAll('.cell:not(.void-cell)')];
          const open = cells.filter(c=>!c.classList.contains('active'));
          const scored = new Set(cells.filter(c=>c.matches('.active.bold-cell')).map(c=>c.dataset.y));
          const targets = open.filter(c=>key==='green' ? c.matches('.end-cell') :
            c.matches('.bold-cell') && (key!=='blue' || !scored.has(c.dataset.y)));
          for (const cell of open) {
            const x=+cell.dataset.x, y=+cell.dataset.y;
            if (!canPlace(zone,x,y,[[1]])) continue;
            const cost = key==='yellow' ? open.filter(c=>+c.dataset.x===x).length :
              1+Math.min(...targets.map(c=>Math.abs(x-c.dataset.x)+Math.abs(y-c.dataset.y)));
            if (!Number.isFinite(cost)) continue;
            const value = -cost*10 + Number(cell.matches('.gold-cell'));
            if (!best || value>best.value) best = {value,zone,x,y,shape:[[1]],card:{color:{name:'multikleur',code:'rainbow'}}};
          }
        }
        return best;
      }
      function runJourney(seed) {
        hideAllModals();
        resetObjectives();
        resetCoins();
        addCoin();
        for (let level=1;level<=3;level++) {
          const options = OBJECTIVE_TEMPLATES[level];
          const index = OBJECTIVES.findIndex(obj => obj.level===level);
          OBJECTIVES[index] = {...options[(seed-1)%options.length],level};
        }
        ownedDeckBlueprints = buildStandardDeckBlueprint();
        const offer = buildPreworldChoiceEntries().map((entry,i) =>
          createCardBlueprint(entry,NON_WILDCARD_COLORS[i % NON_WILDCARD_COLORS.length]));
        for (const cost of [2,3,4]) ownedDeckBlueprints.push(offer.find(c => blocks(c) === cost));
        startLevel(1);
        for (let level=1; level<=3; level++) {
          if (currentLevel !== level || !currentHand.length) throw Error('Round did not start');
          const goal = currentObjectiveId;
          const spare = [];
          const deck = ownedDeckBlueprints.length;
          const startCoins = getSpendableCoinCount();
          let charges = 0;
          while (currentHand.length) {
            const move = bestMove(currentHand);
            if (move) place(move);
            spare.push(...currentHand);
            discardCurrentHand();
            if (drawPile.length) drawNextHand();
          }
          // Use earned bonuses, including chain reactions. Never spend the score reward early.
          while (charges < 60) {
            const cards = BONUS_ORDER.filter(key => bonusInventory[key]>0).map(key => ({
              key, color:colors.find(c => c.name===getBonusMeta(key).colorName),matrix:getBonusShape(key)
            }));
            const move = bestMove(cards);
            if (!move) break;
            place(move,move.card.key);
            charges++;
          }
          const wonBefore = +isCurrentObjectiveCompleted();
          const balance = getSpendableCoinCount();
          let used = 0;
          // Same boards and decisions through 1.3. Test another player strategy:
          // spend remaining coins on ordinary single cells before closing the round.
          if (singlesTest && level===3) {
            while (!isCurrentObjectiveCompleted() && getSpendableCoinCount()>=2 && used<20) {
              const move = planSingle();
              if (!move) break;
              onBuyPlacementClick();
              if (!window.hasPurchasedPlacement) throw Error('Could not buy a block');
              place(move,'purchased');
              used++;
            }
          }
          if (paid && offerLastChance()) {
            const move = bestMove(getLastChanceCards());
            if (!move) throw Error('Empty offer');
            const button = [...lastChanceOptions.children].find(el => el.dataset.cardId===String(move.card.id));
            button.click();
            if (lastChanceCard !== move.card) throw Error('Wrong card');
            place(move);
            if (!lastChanceUsed || balance<3) throw Error('Invalid last chance');
            used = 1;
          }
          const score = latestScoreSnapshot.total;
          completeRound();
          const won = +lastRoundWasSuccess;
          const coins = getSpendableCoinCount();
          // Test only. After recording a loss on 1.3, try one discarded, unplayed card.
          // The variant does not spend coins, use follow-up bonuses or enter the next level.
          let rescue = '';
          if (!paid && !singlesTest && level===3 && !won) {
            const move = bestMove(spare);
            if (move) {
              currentHand = [move.card];
              place(move);
              rescue = +isCurrentObjectiveCompleted();
            } else rescue = 0;
          }
          runs.push({seed,level,goal,deck,startCoins,charges,score,coins,won,...(paid || singlesTest ? {wonBefore,balance,used} : {rescue})});
          if (!won || level===3) return;
          roundModalNext.click();
          hideUnlockModal();
          if (shopModalLayer.classList.contains('show')) {
            const cheapest = [...shopCardOptions.querySelectorAll('.shop-card-fixed')]
              .sort((a,b) => a.dataset.cardCost - b.dataset.cardCost)[0];
            cheapest?.querySelector('button').click();
            skipShop();
          }
        }
      }
      if (journey) {
        for (let seed=1; seed<=30; seed++) withWorld4Seed(7300+seed, () => runJourney(seed));
        return runs;
      }
      for (let seed=1; seed<=30; seed++) {
        for (const profile of ['compact','yellow']) {
          resetCoins();
          addCoin();
          withWorld4Seed(100+seed, () => {
            ownedDeckBlueprints = buildStandardDeckBlueprint();
            const offer = buildPreworldChoiceEntries().map((entry,i) =>
              createCardBlueprint(entry, NON_WILDCARD_COLORS[i % NON_WILDCARD_COLORS.length]));
            if (profile === 'compact') {
              for (const cost of [2,3,4]) ownedDeckBlueprints.push(offer.find(c => blocks(c) === cost));
            } else {
              const weight = c => c.color.name === 'geel' ? longestLine(c) * 100 - blocks(c) : -blocks(c);
              let budget = 9;
              for (const card of offer.sort((a,b) => weight(b)-weight(a))) {
                if (blocks(card) > budget) continue;
                ownedDeckBlueprints.push(card);
                budget -= blocks(card);
              }
            }
          });
          startLevel(1,{openingSeed:200+seed,openingObjective:'level-1-yellow-6'});
          const yellowCards = ownedDeckBlueprints.filter(c=>c.color.name === 'geel').length;
          const won = () => +isCurrentObjectiveCompleted();
          while (currentHand.length) {
            const move = bestMove(currentHand);
            if (move) place(move);
            discardCurrentHand();
            if (drawPile.length) drawNextHand();
          }
          const cardsOnly = won();
          let bonuses = 0, singles = 0;
          while (!won() && bonusInventory.yellow > 0) {
            const move = bestMove([{matrix:getBonusShape('yellow'),color:gold}]);
            if (!move || move.value < 1000) break;
            place(move,'yellow');
            bonuses++;
          }
          const withBonus = won();
          while (!won() && getSpendableCoinCount() >= 2) {
            const move = bestMove([{matrix:[[1]],color:gold}]);
            if (!move || move.value < 1000) break;
            onBuyPlacementClick();
            if (!window.hasPurchasedPlacement) throw Error('Purchase failed');
            place(move,'purchased');
            singles++;
          }
          runs.push({seed,profile,yellowCards,cardsOnly,bonuses,withBonus,singles,withCoins:won(),coinsLeft:getSpendableCoinCount()});
        }
      }
      return runs;
    }, {journey,paid,singlesTest});
    if (journey) {
      assert.equal(runs.filter(r => r.level===1).length,30);
      for (const level of [2,3]) assert.equal(runs.filter(r=>r.level===level).length,runs.filter(r=>r.level===level-1 && r.won).length);
    } else assert.equal(runs.length,60);
    assert.deepEqual(errors,[]);
    console.log(Object.keys(runs[0]).join(','));
    runs.forEach(run => console.log(Object.values(run).join(',')));
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
