// Paired level 1.1 runs: equal budget and board, different purchases.
// The bot prioritises the target colour, marked cells and coins. No bonus spending.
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
    const runs = await page.evaluate(() => {
      closePreworldPickModal();
      preLevelStarterPicksInProgress = false;
      preLevelStarterPicksDone = true;
      starterPicksDoneByWorld = {1:true};
      const runs = [];
      function bestMove(goal) {
        let best;
        for (const card of currentHand) {
          const colour = WORLD4_COLOR_TO_BONUS_KEY[card.color.name];
          for (const zone of getCandidateZonesForColor(card.color.name)) {
            const m = getZoneMetrics(zone);
            for (const shape of getUniquePlayableTransforms(card.matrix)) {
              for (let x = m.minX; x <= m.maxX - shape[0].length + 1; x++) {
                for (let y = m.minY; y <= m.maxY - shape.length + 1; y++) {
                  const cells = collectPlacementCells(zone,x,y,shape);
                  if (!cells?.length || !passesPlacementRules(zone,cells)) continue;
                  let value = goal.includes(colour) ? 100 : 0;
                  for (const cell of cells) {
                    if (cell.classList.contains('end-cell')) value += 15;
                    if (cell.classList.contains('bold-cell')) value += 10;
                    if (cell.classList.contains('gold-cell')) value += 2;
                    if (cell.querySelector('.symbol')) value++;
                  }
                  if (!best || value > best.value) best = {card,zone,shape,x,y,value};
                }
              }
            }
          }
        }
        return best;
      }
      for (let seed=1; seed<=20; seed++) {
        const goal = OBJECTIVE_TEMPLATES[1][(seed-1)%5].id;
        for (const profile of ['compact','large']) {
          resetCoins();
          addCoin();
          withWorld4Seed(100+seed, () => {
            ownedDeckBlueprints = buildStandardDeckBlueprint();
            const offer = buildPreworldChoiceEntries().map((entry,i) =>
              createCardBlueprint(entry, NON_WILDCARD_COLORS[i % NON_WILDCARD_COLORS.length]));
            for (const cost of profile === 'compact' ? [2,3,4] : [4,5])
              ownedDeckBlueprints.push(offer.find(c => countShapeBlocks(c.matrix) === cost));
          });
          startLevel(1,{openingSeed:200+seed,openingObjective:goal});
          let empty = 0;
          while (currentHand.length) {
            const move = bestMove(goal);
            if (move) {
              const {card,zone,shape,x,y} = move;
              selectedCardId = card.id;
              const coins = getCoinStateSnapshot();
              const placed = placeShape(zone,x,y,shape,card.color);
              if (!placed) throw Error('A valid move was rejected');
              finalizeCardPlacement(placed,coins);
            } else empty++;
            discardCurrentHand();
            if (drawPile.length) drawNextHand();
          }
          const score = latestScoreSnapshot.total;
          grantRoundScoreCoins(score);
          runs.push({seed,profile,goal,turns:turnCount,empty,score,coins:getSpendableCoinCount(),won:+isCurrentObjectiveCompleted()});
        }
      }
      return runs;
    });
    assert.equal(runs.length,40);
    assert.deepEqual(errors,[]);
    console.log(Object.keys(runs[0]).join(','));
    runs.forEach(run => console.log(Object.values(run).join(',')));
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
