// A reproducible opening-hand survey. This measures legal choices, not win rates.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem('locus_tutorial_v1_done', '1');
      let state = 173;
      Math.random = () => (state = Math.imul(state,1664525) + 1013904223 >>> 0) / 4294967296;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const rows = await page.evaluate(() => {
      closePreworldPickModal();
      preLevelStarterPicksInProgress = false;
      starterPicksDoneByWorld = {1:true,2:true,3:true,4:true};
      preLevelStarterPicksDone = true;
      const results = [];
      for (let level = 1; level <= 40; level++) {
        ownedDeckBlueprints = buildStandardDeckBlueprint();
        withWorld4Seed(2000 + level, () => startLevel(level));
        const legal = new Map();
        const canPlay = card => {
          const key = card.color.name + JSON.stringify(card.matrix);
          if (!legal.has(key)) legal.set(key, cardHasPlayablePlacement(card));
          return legal.get(key);
        };
        for (const profile of ['compact','large']) {
          const result = {level, profile, draws:0, noMove:0, legalCards:0, noGreen:0, afterGuide:0, noGreenInDeck:0, deckSize:0};
          for (let seed = 1; seed <= 20; seed++) {
            withWorld4Seed(level * 100 + seed, () => {
              const deck = buildStandardDeckBlueprint();
              const choices = buildPreworldChoiceEntries().map((entry,i) =>
                createCardBlueprint(entry, NON_WILDCARD_COLORS[i % NON_WILDCARD_COLORS.length]));
              const costs = profile === 'compact' ? [2,3,4] : [4,5];
              for (const cost of costs) deck.push(choices.find(c => countShapeBlocks(c.matrix) === cost));
              const pile = shuffleArray(deck.map(instantiateBlueprint)).filter(isWorld4CardAllowed);
              const hand = pile.slice(0,3);
              const green = card => card.color.name === 'groen' && canPlay(card);
              const n = hand.filter(canPlay).length;
              result.draws++;
              result.deckSize += pile.length;
              result.noMove += Number(n === 0);
              result.legalCards += n;
              result.noGreen += Number(!hand.some(green));
              if (level === 31) prepareCitadelOpening(pile);
              result.afterGuide += Number(!pile.slice(0,3).some(green));
              result.noGreenInDeck += Number(!pile.some(green));
            });
          }
          results.push(result);
        }
      }
      return results;
    });
    assert.deepEqual(errors, []);
    assert.equal(rows.length, 80);
    for (const row of rows.filter(r => r.level === 31)) assert.equal(row.afterGuide,row.noGreenInDeck);
    console.log(Object.keys(rows[0]).join(','));
    rows.forEach(row => console.log(Object.values(row).join(',')));
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
