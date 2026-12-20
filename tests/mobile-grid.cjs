// Run with --all for every campaign map on a 390px phone.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  try {
    const page = await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',
      viewport:{width:390,height:844}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.addInitScript(() => {
      localStorage.setItem('locus_tutorial_v1_done','1');
      let seed = 101;
      Math.random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    });
    await page.goto(process.env.LOCUS_TEST_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await page.evaluate(() => {
      closePreworldPickModal();
      preLevelStarterPicksInProgress = false;
      preLevelStarterPicksDone = true;
      starterPicksDoneByWorld = {1:true,2:true,3:true,4:true};
    });
    const start = level => page.evaluate(level => {
      startLevel(level, level === 1 ? {openingSeed:123,openingObjective:'level-1-yellow-6'} : {});
      LocusTable.layout();
    },level);
    const inspect = async key => {
      const result = await page.evaluate(key => {
        const zone = document.getElementById(key+'-zone');
        if (zone.style.display === 'none') return null;
        LocusTable.focus(zone);
        const box = zone.getBoundingClientRect();
        const cells = [...zone.querySelectorAll('.cell:not(.void-cell):not([data-disabled=true])')]
          .filter(c => c.getClientRects().length && getComputedStyle(c).visibility !== 'hidden')
          .map(c => c.getBoundingClientRect());
        const edges = ['left','right','top','bottom'];
        const hidden = edges.filter(dir => cells.some(c =>
          ['left','top'].includes(dir) ? c[dir] < box[dir]-2 : c[dir] > box[dir]+2));
        const arrows = edges.filter(dir => zone.parentElement.querySelector('.table-edge-'+dir).offsetWidth);
        const menu = document.getElementById('menu-toggle').getBoundingClientRect();
        const tabs = document.getElementById('table-tabs').getBoundingClientRect();
        return {key,hidden,arrows,cell:cells[0]?.width,preview:Math.max(0,...[...document.querySelectorAll(
          '#card-options .card-cell')].map(c=>c.getBoundingClientRect().width)),x:zone.scrollLeft,y:zone.scrollTop,
          menuClear:menu.bottom<=tabs.top+1, screen:[innerWidth,innerHeight], level:currentLevel};
      },key);
      if (result) {
        const info = JSON.stringify(result);
        assert.ok(result.menuClear,info);
        assert.ok(result.cell >= Math.max(result.level>=31 ? 27 : 22,result.preview), info);
        assert.deepEqual(result.arrows,result.hidden, info);
      }
      return result;
    };
    const tap = async (key,dir) => {
      await page.locator('[data-zone="'+key+'"] .table-edge-'+dir+':visible').tap();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      return inspect(key);
    };

    await start(1);
    const purple = await inspect('purple');
    assert.ok(purple.cell>=34 && purple.cell>purple.preview,JSON.stringify(purple));
    for (const key of ['purple','yellow','red','green']) assert.deepEqual((await inspect(key)).arrows,[],key);
    const blue = await inspect('blue');
    assert.deepEqual(blue.arrows,['top']);
    let moved = await tap('blue','top');
    assert.ok(moved.y<blue.y && moved.arrows.includes('bottom'));
    await inspect('purple');
    assert.equal((await inspect('blue')).y,moved.y,'tab switch preserves pan');
    for (let i=0;i<6 && moved.arrows.includes('top');i++) moved = await tap('blue','top');
    assert.deepEqual(moved.arrows,['bottom']);
    assert.ok((await tap('blue','bottom')).y>moved.y);
    console.log('PASS mobile opening, blue navigation and tab memory');

    const keys = ['purple','yellow','red','green','blue'];
    for (const [width,height] of [[320,568],[375,667],[430,932],[667,375],[844,390],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(([w,h]) => innerWidth===w && innerHeight===h,[width,height]);
      // Wait until Chromium has applied the new visual viewport and CSS breakpoints.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      for (const key of keys) {
        const board = await inspect(key);
        if (key==='purple' && width>=375) assert.deepEqual(board.arrows,[],JSON.stringify(board));
        if (key==='blue') assert.deepEqual(board.arrows,['top'],JSON.stringify(board));
      }
    }
    console.log('PASS mobile rotation and 6 phone viewport sizes');
    const levels = process.argv.includes('--all') ? Array.from({length:40},(_,i)=>i+1) : [11,21,31,40];
    let maps = 0;
    for (const level of levels) {
      await start(level);
      for (const key of keys) {
        const board = await inspect(key);
        if (!board) continue;
        maps++;
        if (level===11 && key==='green') {
          const dir = board.arrows.includes('left') ? 'left' : 'right';
          const next = await tap(key,dir);
          assert.ok(dir==='left' ? next.x<board.x : next.x>board.x);
          await inspect('purple');
          assert.equal((await inspect(key)).x,next.x);
        }
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS mobile sizes and arrows on '+maps+' boards in '+levels.length+' levels');
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
