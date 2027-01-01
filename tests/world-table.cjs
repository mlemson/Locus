/* Integration checks against the real game. Run: node tests/world-table.cjs */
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
const sizes = [[1920,1080,false],[1440,900,false],[1366,1024,false],[1366,1024,true],[1366,620,false],[1366,620,true],[1194,600,true],[1180,820,true],[1024,1366,false],[1024,1366,true],[1024,768,true],[768,1024,true],[390,844,true],[430,932,true],[844,390,true],[320,568,true]];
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
    startLevel(12);
  });
  await page.waitForTimeout(350);
  return {page, errors};
}
async function preparePurpleCard(page) {
  await page.evaluate(() => {
    const card=document.querySelector('#card-options .card-option');
    const color={name:'paars',code:'#a478e0'};
    const shape=[[1,0],[1,1]];
    card.cardColor=color; card.cardData.color=color; card.cardShape=shape; card.cardData.matrix=shape;
    card.classList.remove('selection-disabled');
    updateCardPattern(card,shape,color);
  });
}
// Count work, not milliseconds. A slow test runner should give the same result.
async function testBoardUpdates() {
  const {page,errors}=await open(1180,820,true);
  await page.evaluate(()=>startLevel(30,{openingSeed:123,openingObjective:'level-30-ultimate-champion'}));
  await page.waitForTimeout(1000);
  const stats=await page.evaluate(async()=>{
    const zone=document.getElementById('green-zone');
    const frame=zone.closest('.table-zone-frame');
    const next=()=>new Promise(requestAnimationFrame);
    const measured=[];
    const original=Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect=function(){
      if(this.classList.contains('cell')) measured.push(this);
      return original.call(this);
    };
    const edges=[];
    try {
      for(const top of [0,zone.scrollHeight,0]) {
        zone.scrollTop=top;
        await next();
        await next();
        edges.push([frame.classList.contains('more-top'),frame.classList.contains('more-bottom')]);
      }
      renderCurrentHand();
      await next();
      await next();
      return {edges,reads:measured.length,animations:document.getAnimations().filter(a=>a.effect.target?.matches('.cell')).length};
    } finally {Element.prototype.getBoundingClientRect=original;}
  });
  assert.deepEqual(stats.edges,[[false,true],[true,false],[false,true]]);
  assert.equal(stats.reads,0,'scroll and hand changes reuse the measured map');
  assert.equal(stats.animations,0,'no persistent tile animations');
  await preparePurpleCard(page);
  await page.locator('#card-options .card-option').first().tap();
  const checks=await page.evaluate(()=>{
    let hits=0;
    const original=document.elementFromPoint;
    document.elementFromPoint=function(x,y){hits++;return original.call(this,x,y)};
    const bounds=x=>document.querySelector('#purple-grid [data-x="'+x+'"][data-y="6"]').getBoundingClientRect();
    const a=bounds(6),b=bounds(7);
    try {
      for(const r of [a,b]) for(let dx=-2;dx<=2;dx++) {
        LocusTable.dragPreview(r.left+r.width/2+dx,r.top+r.height/2,0);
      }
      const cells=document.querySelectorAll('[data-placement]');
      return {hits,count:cells.length};
    } finally {
      document.elementFromPoint=original;
      LocusTable.clearDraft();
    }
  });
  assert.deepEqual(checks,{hits:2,count:3},'one hit test per tile interior');
  assert.equal(await page.locator('[data-placement]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS scroll bounds, hand updates and drag hit tests');
  await page.close();
}
async function testTabletViews(width,height) {
  const {page,errors}=await open(width,height,true);
  const fields=page.locator('.table-zone-frame:visible');
  const tab=key=>page.locator(`#table-tabs [aria-controls="${key}-zone"]`);
  const all=page.locator('#table-all'), duo=page.locator('#table-duo');
  const shot=async label=>{
    if (process.env.SCREENSHOT_DIR) {
      fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`${label}-${width}.png`)});
    }
  };
  assert.equal(await fields.count(),5);
  await page.waitForTimeout(500);
  await page.locator('#card-options .card-option').nth(2).waitFor();
  await shot('all');
  const gaps=await fields.evaluateAll(frames=>frames.map(frame=>{
    const zone=frame.querySelector(':scope > .zone');
    return [zone.offsetTop,frame.clientHeight-zone.clientHeight,getComputedStyle(frame,'::after').top];
  }));
  for (const gap of gaps) assert.deepEqual(gap,[0,0,'0px'],'map and edge fade fill the frame');
  const purple=await page.locator('#purple-zone').boundingBox();
  const grid=await page.locator('#purple-grid').boundingBox();
  const inset=(outer,inner)=>[inner.x-outer.x,inner.y-outer.y,outer.x+outer.width-inner.x-inner.width,outer.y+outer.height-inner.y-inner.height];
  const margins=inset(purple,grid);
  assert.ok(margins.every(v=>v>=7) && Math.abs(margins[0]-margins[2])<=1 && Math.abs(margins[1]-margins[3])<=1,'purple insets '+margins);
  const help=page.locator('[data-zone=blue].table-zone-frame > .zone-info-btn');
  await help.tap();
  assert.equal(await help.getAttribute('aria-expanded'),'true');
  await all.tap();
  const controls=await page.locator('#card-action-buttons').boundingBox();
  const hand=await page.locator('#card-options').boundingBox();
  assert.ok(controls.x+controls.width<=width+1 && controls.y+controls.height<=height+1);
  assert.ok(hand.x+hand.width<=controls.x+1 || hand.y+hand.height<=controls.y+1,'hand and controls stay separate');
  await preparePurpleCard(page);
  await page.locator('#card-options .card-option').first().tap();
  await tab('purple').tap();
  assert.equal(await fields.count(),1);
  await duo.tap();
  await tab('green').tap();
  await tab('purple').tap();
  await shot('duo');
  assert.equal(await fields.count(),2);
  const boxes=await fields.evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON()));
  const [a,b]=boxes;
  assert.ok(a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top,'separate fields');
  assert.ok(boxes.every(r=>r.width>150 && r.height>150 && r.left>=0 && r.right<=width && r.top>=0 && r.bottom<=height));
  assert.equal(await page.evaluate(()=>selectedColor?.name),'paars');
  await page.setViewportSize({width:height,height:width});
  await page.waitForTimeout(300);
  assert.equal(await fields.count(),2,'Duo persists on rotation');
  assert.equal(await tab('purple').getAttribute('aria-pressed'),'true');
  assert.equal(await tab('green').getAttribute('aria-pressed'),'true');
  await tab('yellow').tap();
  assert.equal(await fields.count(),1);
  assert.equal(await fields.first().getAttribute('data-zone'),'yellow');
  await all.tap();
  assert.equal(await fields.count(),5);
  assert.deepEqual(errors,[]);
  if (width===1024) {
    await page.evaluate(()=>startLevel(32));
    await page.waitForTimeout(450);
    const available=page.locator('.table-tab:visible');
    assert.equal(await available.count(),3);
    await duo.tap();
    await available.nth(1).tap();
    await available.nth(2).tap();
    assert.equal(await fields.count(),2);
    await all.tap();
    assert.equal(await fields.count(),3);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS tablet views',width,height);
  await page.close();
}
async function touchDrag(page) {
  const cdp=await page.context().newCDPSession(page);
  async function drag(from,to,lift=0,inspect) {
    const a=await from.boundingBox(),b=await to.boundingBox();
    for(let i=0;i<=8;i++) {
      const t=i/8;
      await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{
        x:(a.x+a.width/2)*(1-t)+(b.x+b.width/2)*t,
        y:(a.y+a.height/2)*(1-t)+(b.y+b.height/2+lift)*t
      }]});
    }
    if (inspect) {
      await page.waitForTimeout(100);
      await inspect();
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  return drag;
}
async function testTabletZoomAndEndBlock(width,height) {
  const {page,errors}=await open(width,height,true);
  const fields=page.locator('.table-zone-frame:visible');
  const menu=page.locator('#menu-toggle');
  const toggle=page.locator('#tablet-auto-zoom');
  const card=page.locator('#card-options .card-option').first();
  const offer=page.locator('#table-end-block');
  const cdp=await page.context().newCDPSession(page);
  const center=async(locator,dy=0)=>{
    const r=await locator.boundingBox();
    return {x:r.x+r.width/2,y:r.y+r.height/2+dy};
  };
  const send=async(type,p)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
    await page.waitForTimeout(120);
  };
  const shot=async label=>{
    if(!process.env.SCREENSHOT_DIR)return;
    fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
    await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,label+'-'+width+'.png')});
  };
  const lift=await page.evaluate(()=>TOUCH_FINGER_LIFT_PX);
  await menu.tap();
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  await toggle.tap();
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  await shot('zoom-menu');
  await menu.tap();
  await preparePurpleCard(page);
  await page.locator('#table-duo').tap();
  for(const key of ['green','blue']) await page.locator('.table-tab[aria-controls='+key+'-zone]').tap();
  assert.equal(await fields.count(),2);
  await card.tap();
  assert.equal(await fields.count(),2,'tapping does not zoom');
  const board=await center(page.locator('#board'));
  await send('touchStart',await center(card));
  await send('touchMove',board);
  assert.equal(await fields.count(),1);
  assert.equal(await fields.getAttribute('data-zone'),'purple');
  const cell=page.locator('#purple-grid [data-x="3"][data-y="4"]');
  await send('touchMove',await center(cell,lift));
  await shot('zoom-drag');
  assert.equal(await page.locator('[data-placement=valid]').count(),3);
  await send('touchEnd');
  assert.equal(await fields.count(),2,'Duo restored after placement');
  assert.equal(await page.locator('#purple-grid .active').count(),3);
  await page.locator('#table-all').tap();
  await page.evaluate(()=>{bonusInventory.green=2;updateBonusInventoryUI()});
  await send('touchStart',await center(page.locator('.bonus-badge[data-bonus-key=green]')));
  await send('touchMove',board);
  assert.equal(await fields.getAttribute('data-zone'),'green');
  await send('touchMove',await center(page.locator('#table-cancel-pad')));
  await send('touchEnd');
  assert.equal(await fields.count(),5,'cancel restores all zones');
  assert.equal(await page.evaluate(()=>bonusInventory.green),2);
  await page.evaluate(()=>{
    currentHand=[];drawPile=[];bonusEchoExtraTurns=0;
    resetCoins();
    renderCurrentHand();
  });
  await offer.waitFor();
  assert.ok(await offer.isDisabled());
  await page.evaluate(()=>{for(let i=0;i<5;i++)addCoin()});
  await shot('bonus-buy');
  const balance=()=>page.evaluate(()=>getSpendableCoinCount());
  const before=await balance();
  await offer.tap();
  assert.equal(await balance(),before-2);
  assert.equal(await page.evaluate(()=>window.hasPurchasedPlacement),true);
  await shot('bonus-paid');
  await send('touchStart',await center(offer));
  await send('touchMove',board);
  await send('touchMove',await center(page.locator('#table-cancel-pad')));
  await send('touchEnd');
  assert.equal(await balance(),before,'cancelling refunds purchase');
  await offer.tap();
  await send('touchStart',await center(offer));
  await send('touchMove',board);
  assert.equal(await fields.count(),5,'wildcard leaves all colors available');
  const start=page.locator('#green-grid .bold-cell:not(.void-cell,.portal-cell)').first();
  await send('touchMove',await center(start,lift));
  assert.equal(await start.getAttribute('data-placement'),'valid');
  await send('touchEnd');
  assert.equal(await page.evaluate(()=>window.hasPurchasedPlacement),false);
  assert.equal(await page.locator('#green-grid .active').count(),1);
  assert.equal(await balance(),before-2);
  await page.locator('#undo-inline-btn').tap();
  assert.equal(await balance(),before);
  await page.reload();
  await page.waitForTimeout(500);
  assert.equal(await toggle.getAttribute('aria-pressed'),'true','preference persists');
  await menu.tap();
  await toggle.tap();
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  assert.deepEqual(errors,[]);
  console.log('PASS tablet drag zoom and paid final placement',width);
  await page.close();
}

async function testCardReward(width,height) {
  const {page,errors}=await open(width,height,true);
  await page.evaluate(()=>{
    startLevel(30,{openingSeed:123,openingObjective:'level-30-ultimate-champion'});
    window.gains=[];
    new MutationObserver(records=>{
      for(const {addedNodes} of records) for(const node of addedNodes) {
        if(node.matches?.('.table-gain')) gains.push([node.dataset.kind,node.textContent]);
      }
    }).observe(document.body,{childList:true});
    const variants=['points','bonus','replay'];
    currentHand.slice(0,3).forEach((card,i)=>{
      const color=[{name:'paars',code:'#9a70cd'},{name:'blauw',code:'#649ac4'},{name:'rood',code:'#b15962'}][i];
      const matrix=[[[1,1,1],[1,0,0]],[[1],[1],[1],[1]],[[0,1],[1,1],[1,0]]][i];
      Object.assign(card,{isBonusEcho:true,bonusEchoVariant:variants[i],color,matrix});
    });
    renderCurrentHand();
    const grid=document.getElementById('purple-grid');
    const x=Math.floor(Number(grid.dataset.cols)/2), y=Math.floor(Number(grid.dataset.rows)/2);
    const zone=grid.closest('.zone');
    for(let i=-1;i<=1;i++) {
      const c=getCell(zone,x+i,y);
      c.classList.toggle('gold-cell',i>=0);
      if(!i) c.dataset.testCenter='1';
    }
    getCell(zone,x-1,y+1).classList.remove('gold-cell');
  });
  const shot=async label=>{
    if(!process.env.SCREENSHOT_DIR)return;
    fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
    await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'reward-'+width+'-'+label+'.png')});
  };
  await page.waitForTimeout(600);
  if(width<600) await page.locator('.table-tab[aria-controls=purple-zone]').tap();
  const cards=page.locator('#card-options .card-option');
  const hint=page.locator('#table-reward');
  await page.waitForTimeout(500);
  await shot('hand');
  assert.equal(await cards.locator('.card-reward:visible').count(),3);
  assert.equal(await cards.locator('.card-echo-tooltip:visible').count(),0);
  const fits=await cards.evaluateAll(nodes=>nodes.map(node=>{
    const band=node.querySelector('.card-reward').getBoundingClientRect();
    const cells=[...node.querySelectorAll('.card-cell')].map(c=>c.getBoundingClientRect());
    const card=node.getBoundingClientRect();
    const gapTop=Math.min(...cells.map(c=>c.top))-card.top;
    const gapBottom=band.top-Math.max(...cells.map(c=>c.bottom));
    const gapLeft=Math.min(...cells.map(c=>c.left))-card.left;
    const gapRight=card.right-Math.max(...cells.map(c=>c.right));
    return Math.min(gapTop,gapBottom,gapLeft,gapRight)>=0
      && Math.abs(gapTop-gapBottom)<1.5 && Math.abs(gapLeft-gapRight)<1.5
      && [...node.querySelectorAll('.card-reward span')].every(el=>el.getBoundingClientRect().width<=band.width);
  }));
  assert.ok(fits.every(Boolean),'card labels and shapes fit '+width+' '+fits);
  const card=cards.first();
  const band=card.locator('.card-reward');
  const point=async(el,dy=0)=>{
    const b=await el.boundingBox();
    return {x:b.x+b.width/2,y:b.y+b.height/2+dy};
  };
  const b=await point(band);
  await page.touchscreen.tap(b.x,b.y);
  await hint.waitFor();
  await shot('selected');
  assert.match(await hint.textContent(),/Bedek 2 munten.*20 punten in paars/);
  const cdp=await page.context().newCDPSession(page);
  const send=async(type,p)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
    await page.waitForTimeout(130);
  };
  const cell=page.locator('[data-test-center]');
  const dest=await point(cell,await page.evaluate(()=>TOUCH_FINGER_LIFT_PX));
  const step=(await cell.boundingBox()).width+2;
  await send('touchStart',b);
  await send('touchMove',{x:dest.x-step,y:dest.y});
  assert.match(await hint.innerText(),/1\/2 munten/);
  await send('touchMove',dest);
  await shot('ready');
  assert.match(await hint.innerText(),/✓ 2\/2 munten/);
  assert.equal(await page.evaluate(()=>colorScoreBonuses.purple),0);
  await send('touchEnd');
  assert.equal(await page.evaluate(()=>colorScoreBonuses.purple),20);
  assert.ok(await page.evaluate(()=>gains.some(([kind,label])=>kind==='points'&&label.includes('+20'))));
  assert.ok(await hint.isHidden());
  if(width===1180) {
    await page.locator('#undo-inline-btn').tap();
    assert.equal(await page.evaluate(()=>colorScoreBonuses.purple),0);
    await page.evaluate(()=>{
      const card=currentHand[0];
      gains.length=0;
      card.bonusEchoVariant='replay';
      const center=document.querySelector('[data-test-center]');
      const zone=center.closest('.zone');
      for(const dx of [0,1]) {
        const c=getCell(zone,Number(center.dataset.x)+dx,Number(center.dataset.y));
        c.classList.remove('gold-cell');
        c.innerHTML='<span class="symbol red"></span>';
      }
      renderCurrentHand();
    });
    await page.waitForTimeout(500);
    // A quick swipe with only one move must still commit the visible preview.
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await point(card)]});
    await send('touchMove',dest);
    assert.match(await hint.innerText(),/✓ 2\/2 bonusvakjes/);
    await send('touchEnd');
    assert.equal(await page.evaluate(()=>currentHand.some(c=>c.isBonusEchoReplayCopy)),true);
    assert.equal(await page.locator('.card-replay-copy .card-reward').count(),0);
    assert.ok(await page.evaluate(()=>gains.some(([kind])=>kind==='replay')));
    assert.ok(await page.evaluate(()=>gains.filter(([kind,label])=>kind==='bonus'&&label==='+1').length>=2));
    if(process.env.SCREENSHOT_DIR) {
      await page.evaluate(()=>{
        for(const token of document.querySelectorAll('.table-gain')) {
          for(const a of token.getAnimations()) {a.pause();a.currentTime=640;}
        }
      });
      await shot('gains');
    }
    await page.locator('#undo-inline-btn').tap();
    await page.evaluate(()=>{
      Object.assign(currentHand[0],{isBonusEcho:false,isBonusBoost:true});
      renderCurrentHand();
    });
    await page.waitForTimeout(500);
    await card.tap();
    assert.match(await hint.innerText(),/2× bonus voor paars/);
    await cards.nth(1).tap();
    assert.match(await hint.innerText(),/Scoor met deze kaart/);
    assert.ok(!await hint.evaluate(e=>e.classList.contains('ready')));
    const wildcard=await page.evaluate(()=>{
      const cells=[...document.querySelectorAll('#purple-grid .cell.gold-cell')].slice(0,2);
      const played={isBonusEcho:true,bonusEchoVariant:'points',color:{name:'multikleur'}};
      const result=applyBonusEchoOutcome(played,{cells});
      return [result.pointsAwarded,result.colorKey];
    });
    assert.deepEqual(wildcard,[20,'purple']);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS hand legend, selection, coin progress and payout',width);
  await page.close();
}
async function testTurnPad(width,height) {
  const {page,errors}=await open(width,height,true);
  await page.evaluate(()=>startLevel(1,{openingSeed:123}));
  await page.locator('.table-tab[aria-controls=purple-zone]').tap();
  await preparePurpleCard(page);
  const cdp=await page.context().newCDPSession(page);
  const target=page.locator('#table-turn-pad');
  const mirror=page.locator('#table-mirror-pad');
  const cancel=page.locator('#table-cancel-pad');
  const pads=page.locator('#table-drag-pads');
  const card=page.locator('#card-options .card-option').first();
  const cell=page.locator('#purple-grid [data-x="3"][data-y="4"]');
  const lift=await page.evaluate(()=>TOUCH_FINGER_LIFT_PX);
  const center=async(locator,dy=0)=>{
    const r=await locator.boundingBox();
    return {x:r.x+r.width/2,y:r.y+r.height/2+dy};
  };
  const send=async(type,point)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    await page.waitForTimeout(70);
  };
  const shot=async label=>{
    if(!process.env.SCREENSHOT_DIR)return;
    fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
    await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'turn-'+width+'-'+label+'.png')});
  };
  const shape=()=>page.evaluate(()=>selectedShape);
  const active=()=>page.locator('#board .cell.active').count();
  const before=await active();
  const dest=await center(cell,lift);
  const original=await center(card);
  const tablet=await page.locator('body.table-tablet').count()>0;
  const hand=page.locator('#card-controls');
  const cardsOpacity=()=>page.locator('#card-options').evaluate(el=>getComputedStyle(el).opacity);
  const board=page.locator('#purple-zone');
  const boardBounds=await board.boundingBox();
  await send('touchStart',original);
  if(tablet) {
    await target.waitFor();
    assert.equal(await cardsOpacity(),'0');
    // Picking up or moving across the hand must not trigger its replacement.
    await send('touchMove',await center(cancel));
    await page.waitForTimeout(430);
    assert.deepEqual(await shape(),[[1,0],[1,1]]);
    assert.equal(await pads.getAttribute('data-active'),null);
  }
  await send('touchMove',{x:original.x,y:original.y-30});
  await send('touchMove',dest);
  await shot('ready');
  assert.ok(await target.isVisible(),'turn pad appears while dragging');
  assert.deepEqual(await shape(),[[1,0],[1,1]]);
  assert.ok(await mirror.isVisible() && await cancel.isVisible());
  const pad=await center(target);
  const padBounds=await target.boundingBox();
  assert.ok(padBounds.y+padBounds.height<=height && padBounds.height>=40);
  if(tablet) {
    assert.deepEqual(await board.boundingBox(),boardBounds);
    const area=await hand.boundingBox();
    const [columns,rows]=width>height ? [1,3] : [3,1];
    for(const action of [mirror,target,cancel]) {
      const r=await action.boundingBox();
      assert.ok(r.width>=135 && r.height>=90,'tablet targets are easy to hit');
      assert.ok(Math.abs(r.width*columns+8*(columns-1)-area.width)<=3);
      assert.ok(Math.abs(r.height*rows+8*(rows-1)-area.height)<=3);
    }
  }
  const padBottom=padBounds.y+padBounds.height;
  const crossMirror=async()=>{
    if(width>height) await cdp.send('Input.dispatchTouchEvent',{
      type:'touchMove', touchPoints:[await center(mirror)]
    });
  };
  await crossMirror();
  await send('touchMove',pad);
  await shot('turned');
  if(tablet) {
    const piece=await page.evaluate(()=>draggedBlock.getBoundingClientRect().toJSON());
    const rail=await pads.boundingBox();
    assert.ok(width>height ? piece.right<rail.x : piece.bottom<rail.y,'piece stays beside the targets');
  }
  assert.deepEqual(await shape(),[[1,1],[1,0]],'one clockwise turn');
  assert.deepEqual(await page.evaluate(()=>draggedShape),await shape());
  assert.equal(await page.locator('[data-placement]').count(),0);
  await send('touchMove',{x:pad.x+5,y:pad.y+2});
  await send('touchMove',{x:pad.x,y:padBounds.y-3});
  await send('touchMove',{x:pad.x-8,y:pad.y-1});
  assert.deepEqual(await shape(),[[1,1],[1,0]],'staying inside does not repeat');
  await crossMirror();
  await send('touchMove',dest);
  assert.deepEqual(await shape(),[[1,1],[1,0]],'crossing the adjacent control on the return trip');
  await send('touchMove',pad);
  assert.deepEqual(await shape(),[[1,1],[0,1]],'second pass rotates again');
  assert.equal(await active(),before);
  await send('touchMove',dest);
  assert.equal(await page.locator('[data-placement=valid]').count(),3);
  await send('touchEnd');
  assert.equal(await active(),before+3);
  assert.ok(await page.locator('#purple-grid [data-x="4"][data-y="5"].active').count());
  assert.equal(await target.isVisible(),false);
  if(tablet) assert.equal(await cardsOpacity(),'1');
  await page.locator('#undo-inline-btn').tap();
  assert.equal(await active(),before);
  // Mirror the same piece once per entry. Passing across cancel must not abort it.
  await preparePurpleCard(page);
  await send('touchStart',await center(card));
  await send('touchMove',dest);
  const flip=await center(mirror);
  await send('touchMove',flip);
  await send('touchMove',{x:flip.x+4,y:flip.y+3});
  await shot('mirror');
  assert.deepEqual(await shape(),[[0,1],[1,1]]);
  assert.deepEqual(await page.evaluate(()=>draggedShape),await shape());
  await send('touchMove',await center(cancel));
  await send('touchMove',dest);
  await page.waitForTimeout(430);
  assert.deepEqual(await shape(),[[0,1],[1,1]]);
  await send('touchEnd');
  assert.equal(await active(),before+3);
  assert.equal(await cell.evaluate(el=>el.classList.contains('active')),false);
  await page.locator('#undo-inline-btn').tap();
  // Dropping on the turn pad parks the rotated card, without spending it.
  await preparePurpleCard(page);
  const handSize=await page.evaluate(()=>currentHand.length);
  await send('touchStart',await center(card));
  await send('touchMove',dest);
  await send('touchMove',pad);
  await send('touchEnd');
  assert.equal(await target.isVisible(),false);
  assert.deepEqual(await shape(),[[1,1],[1,0]]);
  assert.equal(await page.evaluate(()=>currentHand.length),handSize);
  assert.equal(await active(),before);
  // Hold on the cross while still dragging the parked card.
  await send('touchStart',await center(page.locator('#table-loose-piece')));
  await send('touchMove',dest);
  await send('touchMove',await center(cancel));
  await page.waitForTimeout(450);
  assert.equal(await shape(),null);
  assert.equal(await pads.isVisible(),false);
  await send('touchEnd');
  assert.equal(await active(),before);
  assert.equal(await page.evaluate(()=>currentHand.length),handSize);
  await page.evaluate(()=>{bonusInventory.purple=2;updateBonusInventoryUI()});
  const badge=page.locator('.bonus-badge[data-bonus-key=purple]');
  const start=await center(badge);
  await send('touchStart',start);
  // Only landscape layouts and portrait phones have bonuses below the controls.
  if(start.y>padBottom)await send('touchMove',pad);
  await send('touchMove',dest);
  assert.deepEqual(await shape(),[[1],[1]],'leaving bonus tray does not rotate');
  assert.equal(await mirror.isVisible(),false);
  assert.ok(await cancel.isVisible());
  await shot('bonus');
  await send('touchMove',await center(target));
  assert.deepEqual(await shape(),[[1,1]]);
  assert.deepEqual(await page.evaluate(()=>activeBonusPlacement.shape),[[1,1]]);
  assert.equal(await page.evaluate(()=>bonusInventory.purple),2);
  await send('touchEnd');
  assert.equal(await target.isVisible(),false);
  assert.equal(await active(),before);
  const loose=page.locator('#table-loose-piece');
  await loose.waitFor();
  await send('touchStart',await center(loose));
  await send('touchMove',dest);
  await send('touchMove',await center(target));
  assert.deepEqual(await shape(),[[1],[1]]);
  await send('touchCancel');
  assert.equal(await target.isVisible(),false);
  assert.equal(await page.evaluate(()=>bonusInventory.purple),2);
  await send('touchStart',await center(badge));
  await send('touchMove',dest);
  await send('touchMove',await center(cancel));
  await send('touchEnd');
  assert.equal(await page.evaluate(()=>activeBonusPlacement),null);
  assert.equal(await page.evaluate(()=>bonusInventory.purple),2);
  assert.equal(await pads.isVisible(),false);
  assert.equal(await active(),before);
  await page.evaluate(()=>{freePlacementsRemaining=1;updateBonusInventoryUI()});
  await send('touchStart',await center(page.locator('.bonus-badge[data-bonus-key=free]')));
  await send('touchMove',dest);
  assert.equal(await target.isVisible(),false,'single squares do not need a turn pad');
  assert.equal(await mirror.isVisible(),false);
  assert.ok(await cancel.isVisible());
  await send('touchMove',await center(cancel));
  await send('touchEnd');
  assert.equal(await page.evaluate(()=>activeBonusPlacement),null);
  assert.equal(await page.evaluate(()=>freePlacementsRemaining),1);
  assert.deepEqual(errors,[]);
  console.log('PASS turn, mirror, cancel, bonus and free drag controls',width,height);
  await page.close();
}
async function testLoosePiece(width,height) {
  const {page,errors}=await open(width,height,true);
  await page.evaluate(()=>startLevel(1,{openingSeed:123}));
  await page.locator('.table-tab[aria-controls=purple-zone]').tap();
  await preparePurpleCard(page);
  const card=page.locator('#card-options .card-option').first();
  const loose=page.locator('#table-loose-piece'), tools=page.locator('#table-piece-tools');
  const drag=await touchDrag(page);
  const box=await page.locator('#purple-zone').boundingBox();
  const point={boundingBox:()=>({x:box.x+5,y:box.y+box.height*.78,width:0,height:0})};
  const active=()=>page.locator('#board .cell.active').count();
  const before=await active();
  assert.equal(await page.locator('.table-zoom,.table-zone-label:visible').count(),0);
  const info=page.locator('[data-zone=purple].table-zone-frame > .zone-info-btn');
  await info.tap();
  assert.equal(await info.getAttribute('aria-expanded'),'true');
  await drag(card,point);
  await loose.waitFor();
  assert.equal(await info.getAttribute('aria-expanded'),'false');
  await loose.tap();
  assert.equal(await info.isVisible(),false,'the corner stays playable during selection');
  assert.equal(await tools.locator('button').count(),3);
  assert.equal(await active(),before);
  if (process.env.SCREENSHOT_DIR) {
    fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
    await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`loose-${width}.png`)});
  }
  await tools.locator('.piece-rotate').tap();
  assert.deepEqual(await page.evaluate(()=>selectedShape),[[1,1],[1,0]]);
  await tools.locator('.piece-mirror').tap();
  assert.deepEqual(await page.evaluate(()=>selectedShape),[[1,1],[0,1]]);
  assert.equal(await active(),before);
  const t=await tools.boundingBox(),b=await loose.boundingBox();
  assert.ok(t.x>=0 && t.y>=0 && t.x+t.width<=width && t.y+t.height<=height);
  assert.ok(t.x>=b.x+b.width || t.x+t.width<=b.x || t.y>=b.y+b.height || t.y+t.height<=b.y);
  const cell=(x,y)=>page.locator(`#purple-zone .cell[data-x="${x}"][data-y="${y}"]`);
  await drag(loose,cell(3,3),await page.evaluate(()=>TOUCH_FINGER_LIFT_PX));
  assert.equal(await active(),before+3,'picked up and placed once');
  assert.equal(await info.isVisible(),true,'info returns after placement');
  assert.ok(await cell(4,4).evaluate(el=>el.classList.contains('active')));
  assert.ok(await cell(3,4).evaluate(el=>!el.classList.contains('active')));
  assert.equal(await page.locator('#table-loose-piece,#table-piece-tools,#table-placement').count(),0);
  await page.locator('#undo-inline-btn').tap();
  assert.equal(await active(),before);
  await preparePurpleCard(page);
  await drag(card,point);
  await loose.waitFor();
  await tools.locator('.piece-cancel').tap();
  assert.equal(await page.locator('#table-loose-piece,#table-piece-tools').count(),0,'cancel');
  assert.deepEqual(errors,[]);
  console.log('PASS compact zones, rotate, mirror, pick up, release, undo, cancel',width);
  await page.close();
}
async function testRedCorner(width,height) {
  const {page,errors}=await open(width,height,true);
  await page.evaluate(()=>{
    startLevel(8,{openingSeed:123,openingObjective:'level-8-total-85'});
    // Same 4x4 outline as the reported board. The top and left arms fit
    // but their bounding box is centred on the missing square at (1,1).
    withWorld4Seed(400,()=>generateRoots('red-grid1',4,4,10,0.3,0.04,2,2,2,true,0,0,0,
      {targetCells:8,targetPoints:16,showPointsLabel:true}));
    bumpGridVersion();
    const card=document.querySelector('#card-options .card-option');
    const color={name:'rood',code:'#b15962'}, shape=[[1,1,1],[1,0,0],[1,0,0]];
    card.cardColor=color; card.cardData.color=color;
    card.cardShape=shape; card.cardData.matrix=shape;
    card.classList.remove('selection-disabled');
    updateCardPattern(card,shape,color);
  });
  await page.locator('.table-tab[aria-controls=red-zone]').tap();
  const drag=await touchDrag(page);
  const card=page.locator('#card-options .card-option').first();
  const loose=page.locator('#table-loose-piece');
  const lift=await page.evaluate(()=>TOUCH_FINGER_LIFT_PX);
  const hole=page.locator('#red-grid1 .void-cell[data-x="1"][data-y="1"]');
  const coords=selector=>page.locator('#red-zone '+selector).evaluateAll(cells=>
    cells.map(c=>[c.parentElement.id,c.dataset.x,c.dataset.y].join(':')).sort());
  const expected=['0:0','0:1','0:2','1:0','2:0'].map(xy=>'red-grid1:'+xy);
  // One row too low would put a solid block over a hole. Retry the parked card.
  await drag(card,page.locator('#red-grid1 [data-x="1"][data-y="2"]'),lift);
  assert.deepEqual(await coords('.cell.active'),[]);
  await loose.waitFor();
  await drag(loose.locator(':scope > div').first(),hole,lift,async()=>{
    assert.deepEqual(await coords('[data-placement=valid]'),expected);
    if (process.env.SCREENSHOT_DIR) {
      fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'red-corner-'+width+'.png')});
    }
  });
  assert.deepEqual(await coords('.cell.active'),expected);
  assert.equal(await loose.count(),0);
  await page.locator('#undo-inline-btn').tap();
  assert.deepEqual(await coords('.cell.active'),[]);
  await drag(card,hole,lift);
  assert.deepEqual(await coords('.cell.active'),expected,'direct drag from hand');
  await page.locator('#undo-inline-btn').tap();
  await page.waitForTimeout(380); // compatibility click suppression after a drag
  await card.tap();
  const box=await hole.boundingBox();
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  assert.deepEqual(await coords('.cell.active'),expected,'tap through the hollow centre');
  assert.deepEqual(errors,[]);
  console.log('PASS level 1.8 hollow red corner, retry, undo and direct placement',width);
  await page.close();
}
async function testRedBonusRetry(width,height) {
  const {page,errors}=await open(width,height,true);
  await page.evaluate(()=>{
    startLevel(7,{openingSeed:123,openingObjective:'level-7-all-colors-10'});
    drawPile=[];
    nonGoldenCardPlayedThisTurn=true;
    cardsPlayedThisTurn=1;
    applyTurnCardLocks();
    updateDrawButtonState();
  });
  await page.locator('.table-tab[aria-controls=red-zone]').tap();
  const badge=page.locator('.bonus-badge[data-bonus-key=red]');
  const loose=page.locator('#table-loose-piece');
  const drag=await touchDrag(page);
  const lift=await page.evaluate(()=>TOUCH_FINGER_LIFT_PX);
  const state=()=>page.evaluate(()=>[
    bonusInventory.red, document.querySelectorAll('#red-zone .cell.active').length,
    document.querySelectorAll('#table-loose-piece').length,document.querySelectorAll('#table-piece-tools').length,
    document.querySelectorAll('.draggable,[data-placement]').length, isPointerDragging
  ]);
  const first=await page.locator('#red-grid1').boundingBox();
  const gap={boundingBox:()=>({x:first.x+first.width+6,y:first.y+first.height/2,width:0,height:0})};
  const cell=page.locator('#red-grid2 .cell:not(.void-cell,.gold-cell):empty').first();
  const tray=await badge.boundingBox();
  const mouseStart=async()=>{
    await page.mouse.move(tray.x+tray.width/2,tray.y+tray.height/2);
    await page.mouse.down();
    const {x,y}=gap.boundingBox();
    await page.mouse.move(x,y,{steps:5});
  };
  // Mouse-compatible input on a touch screen used to leave a legacy preview behind.
  await mouseStart();
  await page.mouse.up();
  assert.deepEqual(await state(),[1,0,1,1,0,false]);
  await drag(loose,gap,lift);
  assert.deepEqual(await state(),[1,0,1,1,0,false]);
  await drag(loose,cell,lift);
  assert.deepEqual(await state(),[0,1,0,0,0,false]);
  await page.locator('#undo-inline-btn').tap();
  assert.deepEqual(await state(),[1,0,0,0,0,false]);
  // Losing capture before release must not leave the board locked.
  await mouseStart();
  await page.evaluate(()=>document.getElementById('bonus-inventory').releasePointerCapture(dragPointerId));
  await page.mouse.move(first.x+4,first.y+4);
  await page.mouse.up();
  assert.deepEqual(await state(),[1,0,0,0,0,false]);
  await drag(badge,gap,lift);
  assert.deepEqual(await state(),[1,0,1,1,0,false]);
  await drag(badge,cell,lift);
  assert.deepEqual(await state(),[0,1,0,0,0,false]);
  // A second bonus earned during play can be retried on an occupied cell.
  await page.evaluate(()=>addBonusCharge('red',1));
  await drag(badge,cell,lift);
  assert.deepEqual(await state(),[1,1,1,1,0,false],'occupied cell keeps exactly one bonus ready');
  await page.locator('#table-piece-tools .piece-cancel').tap();
  assert.deepEqual(await state(),[1,1,0,0,0,false]);
  assert.deepEqual(errors,[]);
  console.log('PASS level 1.7 red bonus retries, interrupted drag and single placement',width);
  await page.close();
}
async function testBonusTools(width,height) {
  const {page,errors}=await open(width,height,true);
  await page.evaluate(()=>{
    startLevel(1,{openingSeed:123});
    setBonusUpgraded('purple',true);
    bonusInventory.purple=2;
    updateBonusInventoryUI();
  });
  const drag=await touchDrag(page);
  const badge=page.locator('#bonus-inventory [data-bonus-key=purple]');
  const loose=page.locator('#table-loose-piece'), tools=page.locator('#table-piece-tools');
  const cancel=tools.locator('.piece-cancel');
  const state=()=>page.evaluate(()=>[bonusInventory.purple, currentHand.length, cardPlacementHistory.length]);
  const noMirror=async()=>{
    assert.equal(await page.locator('#mirror-card-btn').isVisible(),false);
    assert.equal(await tools.locator('.piece-mirror').count(),0);
    assert.equal(await page.locator('#rotate-card-btn').isVisible(),true);
  };
  const before=await state();
  await badge.tap();
  await loose.waitFor();
  await noMirror();
  assert.equal(await tools.locator('button').count(),2);
  assert.equal(await page.locator('.card-control-btn:visible').count(),0);
  await cancel.tap();
  assert.deepEqual(await state(),before);
  assert.equal(await loose.count(),0);
  assert.equal(await page.locator('#mirror-card-btn').isVisible(),true);
  assert.equal(await page.evaluate(()=>activeBonusPlacement),null);
  const board=await page.locator('#board').boundingBox();
  const edge={boundingBox:()=>({x:board.x+4,y:board.y+board.height*.7,width:0,height:0})};
  await drag(badge,edge,0,noMirror);
  await loose.waitFor();
  await noMirror();
  if (process.env.SCREENSHOT_DIR) {
    fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
    await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`bonus-${width}.png`)});
  }
  await tools.locator('.piece-rotate').tap();
  assert.deepEqual(await page.evaluate(()=>activeBonusPlacement.shape),[[2,1,1]]);
  assert.deepEqual(await state(),before);
  const cell=page.locator('#purple-zone .cell[data-x="3"][data-y="3"]');
  await drag(loose,cell,await page.evaluate(()=>TOUCH_FINGER_LIFT_PX),async()=>{
    assert.equal(await page.locator('[data-placement=valid]').count(),2);
    assert.equal(await page.locator('[data-placement=optional]').count(),1);
  });
  assert.deepEqual(await state(),[before[0]-1,before[1],before[2]+1]);
  assert.equal(await page.locator('#table-loose-piece,#table-piece-tools').count(),0);
  await page.locator('#undo-inline-btn').tap();
  assert.deepEqual(await state(),before);
  await page.evaluate(()=>{freePlacementsRemaining=1;updateBonusInventoryUI()});
  await page.locator('#bonus-inventory [data-bonus-key=free]').tap();
  await noMirror();
  await cancel.tap();
  assert.equal(await page.evaluate(()=>freePlacementsRemaining),1);
  await badge.tap();
  await cell.tap();
  assert.deepEqual(await state(),[before[0]-1,before[1],before[2]+1]);
  assert.deepEqual(errors,[]);
  console.log('PASS bonus controls, cancel, rotation without mirror, optional cell, placement, undo, free bonus',width);
  await page.close();
}
async function testStartPreview(width,height) {
  const {page,errors}=await open(width,height,true);
  await page.evaluate(()=>{
    startLevel(30,{openingSeed:123,openingObjective:'level-30-ultimate-champion'});
    const card=document.querySelector('#card-options .card-option');
    const color={name:'groen',code:'#69ad71'},shape=[[1],[1],[1]];
    card.cardColor=card.cardData.color=color;
    card.cardShape=card.cardData.matrix=shape;
    updateCardPattern(card,shape,color);
  });
  await page.waitForTimeout(500);
  if(width<600) await page.locator('.table-tab[aria-controls=green-zone]').tap();
  const start=page.locator('#green-grid .bold-cell:not(.void-cell,.portal-cell)').first();
  const card=page.locator('#card-options .card-option').first();
  const drag=await touchDrag(page);
  const lift=await page.evaluate(()=>TOUCH_FINGER_LIFT_PX);
  const style=el=>{
    const css=getComputedStyle(el);
    return [css.backgroundImage,css.backgroundColor,css.borderTopColor,css.boxShadow];
  };
  const initial=await start.evaluate(style);
  await drag(card,start,lift,async()=>{
    if(process.env.SCREENSHOT_DIR) {
      fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'start-'+width+'.png')});
    }
    assert.equal(await start.getAttribute('data-placement'),'valid');
    const other=page.locator('#green-grid [data-placement=valid]:not(.bold-cell)');
    assert.equal(await other.count(),2);
    const preview=await start.evaluate(style);
    assert.deepEqual(preview,await other.first().evaluate(style),'start matches the rest of the piece');
    assert.notDeepEqual(preview,initial);
  });
  assert.equal(await page.locator('#green-grid .cell.active').count(),3);
  assert.equal(await page.locator('[data-placement]').count(),0);
  await page.locator('#undo-inline-btn').tap();
  await page.waitForTimeout(300);
  assert.deepEqual(await start.evaluate(style),initial,'start marker returns after undo');
  assert.deepEqual(errors,[]);
  console.log('PASS level 3.10 start cell preview, placement and undo',width);
  await page.close();
}
async function testTabletPlacement(width,height) {
  const {page,errors}=await open(width,height,true);
  await preparePurpleCard(page);
  const card=page.locator('#card-options .card-option').first();
  const active=()=>page.locator('#board .cell.active').count();
  const cell=(x,y)=>page.locator(`#purple-zone .cell[data-x="${x}"][data-y="${y}"]`);
  const before=await active();
  await card.tap();
  await page.locator('#yellow-zone .cell:not(.void-cell)').nth(30).tap();
  assert.equal(await active(),before,'wrong colour cannot be played');
  const shape=()=>page.evaluate(()=>selectedShape);
  await page.locator('#rotate-card-btn').tap();
  assert.deepEqual(await shape(),[[1,1],[1,0]]);
  await page.locator('#mirror-card-btn').tap();
  assert.deepEqual(await shape(),[[1,1],[0,1]]);
  await page.locator('#undo-inline-btn').tap();
  assert.equal(await active(),before);
  await page.waitForTimeout(520); // Ignore compatibility clicks immediately following cancellation.
  await preparePurpleCard(page);
  await card.tap();
  await cell(3,4).tap();
  assert.equal(await active(),before+3,'tap places immediately');
  await page.locator('#undo-inline-btn').tap();
  assert.equal(await active(),before,'undo tap');
  await preparePurpleCard(page);
  const zoom=page.locator('.table-tab[aria-controls=purple-zone]');
  await zoom.tap();
  assert.ok((await cell(3,4).boundingBox()).width>=32);
  assert.equal(await page.locator('.table-zone-frame:visible').count(),1);
  const drag=await touchDrag(page);
  const frame=await page.locator('[data-zone=purple].table-zone-frame').boundingBox();
  const margin={boundingBox:()=>({x:frame.x+5,y:frame.y+frame.height/2,width:0,height:0})};
  await drag(card,margin);
  assert.equal(await active(),before,'dropping outside the grid leaves the card unplayed');
  const lift=await page.evaluate(()=>TOUCH_FINGER_LIFT_PX);
  await drag(card,cell(12,12),lift,async()=>{
    assert.ok(await page.locator('[data-placement=blocked]').count(),'no valid footprint at the corner');
  });
  assert.equal(await active(),before,'invalid drops do not play');
  assert.equal(await page.locator('#table-piece-tools button:visible').count(),3);
  await drag(card,cell(3,4),lift,async()=>{
    assert.equal(await cell(3,4).getAttribute('data-placement'),'valid');
    assert.equal(await page.locator('[data-placement=valid]').count(),3);
    assert.equal(await active(),before,'the preview does not play until release');
    if (process.env.SCREENSHOT_DIR) {
      fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`placement-${width}.png`)});
    }
  });
  assert.equal(await active(),before+3,'release plays once, without confirmation');
  assert.equal(await page.locator('[data-placement],#table-placement').count(),0);
  assert.ok(await cell(3,4).evaluate(el=>el.classList.contains('active')));
  await page.locator('#undo-inline-btn').tap();
  assert.equal(await active(),before,'undo drag');
  await page.locator('#table-all').tap();
  assert.equal(await page.locator('.table-zone-frame:visible').count(),5);
  assert.deepEqual(errors,[]);
  console.log('PASS tablet preview, transform, cancel, zoom, direct placement and undo',width);
  await page.close();
}
(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE || undefined, args:['--no-sandbox','--disable-gpu']});
  for (const [width,height,touch] of (process.env.INTERACTIONS_ONLY ? [] : sizes)) {
    const {page,errors}=await open(width,height,touch);
    const layout = await page.evaluate(() => {
      const ids=['table-header','card-choice-zone','table-world','gold-zone'];
      const boxes=ids.map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};});
      const controls=[...document.querySelectorAll('#card-action-buttons > button:not(#bonus-shop-btn),#menu-toggle,.table-tab')].filter(e=>e.getBoundingClientRect().width);
      const cardOptions=document.getElementById('card-options');
      const cardStyle=cardOptions ? getComputedStyle(cardOptions) : null;
      return {width:innerWidth,height:innerHeight,scroll:document.documentElement.scrollWidth, boxes,
        controls:controls.map(e=>({id:e.id||e.textContent,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})),
        frameCount:[...document.querySelectorAll('.table-zone-frame')].filter(e=>!e.hidden).length,
        cardCols:cardStyle ? cardStyle.gridTemplateColumns.split(' ').filter(Boolean).length : 0};
    });
    assert.ok(layout.scroll <= width+1, `page overflow ${width}`);
    for (const b of layout.boxes) assert.ok(b.x>=-1 && b.y>=-1 && b.right<=width+1 && b.bottom<=height+1, `clipped ${width}: ${JSON.stringify(b)}`);
    for (const b of layout.controls) assert.ok(b.w>=43 && b.h>=43, `small control ${width}: ${JSON.stringify(b)}`);
    for (let i=0;i<3;i++) for(let j=i+1;j<3;j++) {
      const a=layout.boxes[i],b=layout.boxes[j];
      assert.ok(a.right<=b.x+1||b.right<=a.x+1||a.bottom<=b.y+1||b.bottom<=a.y+1, `overlap ${width}: ${a.id}/${b.id}`);
    }
    assert.equal(layout.frameCount,Math.min(width,height)<600?1:5);

    // Any non-phone landscape/table side rail must stack hand cards vertically.
    // This includes wide desktop viewports too; previous tests only covered <=1700px,
    // which let the original two-column base rule slip through unnoticed.
    if (width > height && Math.min(width,height) >= 600 && width > 640) {
      assert.equal(layout.cardCols,1,`side-rail hand is one column ${width}x${height}: ${layout.cardCols}`);
    }

    // Tablet regression checks: portrait HUD must not horizontally scroll, while
    // landscape uses a narrow one-column hand rail to give the board more width.
    if (Math.min(width,height)>=600 && Math.max(width,height)<=1700) {
      const tabletLayout=await page.evaluate(()=>{
        const body=document.body;
        const status=document.getElementById('table-status');
        const bonus=document.getElementById('bonus-inventory');
        const hand=document.getElementById('table-hand');
        const cards=[...document.querySelectorAll('#card-options .card-option')].map(el=>el.getBoundingClientRect());
        const style=getComputedStyle(document.getElementById('card-options'));
        return {
          tablet:body.classList.contains('table-tablet'),
          statusScroll:status ? status.scrollWidth-status.clientWidth : 0,
          bonusScroll:bonus ? bonus.scrollWidth-bonus.clientWidth : 0,
          handX:hand?.getBoundingClientRect().x ?? 0,
          cardCols:style.gridTemplateColumns.split(' ').filter(Boolean).length,
          cardWidths:cards.map(r=>r.width)
        };
      });
      if (touch) assert.equal(tabletLayout.tablet,true,`tablet class ${width}x${height}`);
      if (height>width && width>=700) {
        assert.ok(tabletLayout.statusScroll<=1,`portrait status overflow ${width}: ${tabletLayout.statusScroll}`);
        assert.ok(tabletLayout.bonusScroll<=1,`portrait bonus overflow ${width}: ${tabletLayout.bonusScroll}`);
        if (touch) assert.equal(tabletLayout.cardCols,tabletLayout.cardWidths.length,'single row of cards');
        else assert.ok(tabletLayout.cardWidths.every(w=>w<=133),`portrait cards stay compact ${width}: ${tabletLayout.cardWidths}`);
      }
      if (width>height && width<=1700 && Math.min(width,height)>=600) {
        assert.ok(tabletLayout.handX>width*.72,`landscape hand stays in right rail ${width}: ${tabletLayout.handX}`);
      }
    }
    const cellWidths=[];
    for (const color of ['purple','yellow','red','green','blue']) {
      const [cell,drag]=await page.evaluate(color=>{
        const zone=document.getElementById(color+'-zone');
        LocusTable.focus(zone);
        const block=makeDraggable([[1,1],[1,0]],{name:zone.dataset.color,code:'#94d5a1'});
        document.body.append(block);
        const drag=block.firstElementChild.getBoundingClientRect().width;
        block.remove();
        return [zone.querySelector('.cell:not(.void-cell)').getBoundingClientRect().width,drag];
      },color);
      assert.ok(Math.abs(drag-cell)<.1, 'drag matches '+color+' at '+width+'px: '+drag+'/'+cell);
      cellWidths.push(cell);
    }
    if (layout.frameCount===1) assert.ok(cellWidths.every(w=>w>=22),'phone cells: '+cellWidths);
    else if (touch) {
      assert.ok(cellWidths.slice(1,4).every(w=>w>=19) && cellWidths[4]>=16 && cellWidths[0]>=11,'tablet cells: '+cellWidths);
      const issues=await page.evaluate(()=>{
        const issues=[];
        const box=id=>document.getElementById(id).getBoundingClientRect();
        const b=box('board'),z=box('blue-zone'),g=box('blue-grid');
        if (b.width*b.height<innerWidth*innerHeight*.62) issues.push('small board');
        if (Math.abs(z.left+z.right-g.left-g.right)>2 || g.width>z.width) issues.push('blue track alignment');
        for(const id of ['rotate-card-btn','mirror-card-btn','undo-inline-btn','deck-preview']){
          const el=document.getElementById(id),r=box(id);
          if(Math.abs(r.width-r.height)>1 || r.width<44 || r.width>48) issues.push(id+' size');
          if(id.includes('card-btn') && (getComputedStyle(el,'::after').display!=='none' ||
            !el.getAttribute('aria-label') || !el.querySelector('svg')?.getClientRects().length)) issues.push(id+' icon');
        }
        const options=box('card-options'), actions=box('card-action-buttons');
        if(innerHeight>innerWidth && (Math.abs(options.top-actions.top)>1 || Math.abs(options.bottom-actions.bottom)>1)) issues.push('hand misalignment');
        return issues;
      });
      assert.deepEqual(issues,[],'tablet geometry '+width+'x'+height);
    }
    else assert.ok(cellWidths.every(w=>Math.abs(w-cellWidths[0])<.1),'shared table size: '+cellWidths);
    const markers=await page.evaluate(()=>{
      const zone=document.getElementById('green-zone');
      const bold=getComputedStyle(zone.querySelector('.bold-cell'));
      const end=getComputedStyle(zone.querySelector('.end-cell:not(.active)'));
      const normal=getComputedStyle(zone.querySelector('.cell:not(.end-cell):not(.bold-cell):not(.void-cell):not(.active)'));
      return {border:bold.borderTopColor,borderWidth:bold.borderTopWidth,end:end.backgroundColor,normal:normal.backgroundColor};
    });
    assert.equal(markers.borderWidth,'2px');
    assert.notEqual(markers.border,'rgba(0, 0, 0, 0)');
    assert.notEqual(markers.end,markers.normal,'green endpoints retain their dark fill');
    await page.evaluate(()=>LocusTable.focus(document.getElementById('purple-zone')));
    const symbolLayout=await page.evaluate(()=>{
      const zone=document.getElementById('purple-zone');
      const empty=[...zone.querySelectorAll('.cell:not(.void-cell):not(.gold-cell):not(.bold-cell)')].find(c=>!c.children.length);
      setupPortalCell(empty,'purple-grid');
      const offsets=[...zone.querySelectorAll('.symbol,.portal-symbol')].map(s=>{
        const a=s.getBoundingClientRect(),b=s.closest('.cell').getBoundingClientRect();
        return Math.max(Math.abs(a.x+a.width/2-b.x-b.width/2),Math.abs(a.y+a.height/2-b.y-b.height/2));
      });
      const coin=zone.querySelector('.gold-cell'),c=getComputedStyle(coin),p=getComputedStyle(coin,'::after');
      return {offsets,coinRatio:parseFloat(p.width)/coin.getBoundingClientRect().width,
        coinX:parseFloat(p.left)-(coin.clientWidth/2),coinY:parseFloat(p.top)-(coin.clientHeight/2)};
    });
    assert.ok(symbolLayout.offsets.every(d=>d<1),'symbols and portal centered');
    assert.ok(symbolLayout.coinRatio>.54,'coins scale with the cell');
    assert.ok(Math.abs(symbolLayout.coinX)<1 && Math.abs(symbolLayout.coinY)<1,'coins centered');
    await page.locator('#menu-toggle').click();
    const menu=await page.locator('#controls').boundingBox();
    const toggle=await page.locator('#menu-toggle').boundingBox();
    assert.ok(Math.abs(menu.x+menu.width-toggle.x-toggle.width)<=2,'menu aligns with right edge of its button');
    assert.ok(menu.y>=toggle.y+toggle.height,'menu opens below button');
    await page.locator('#menu-toggle').click();
    if (process.env.SCREENSHOT_DIR) {
      fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`locus-${width}x${height}.png`)});
    }
    assert.deepEqual(errors,[],`runtime errors ${width}`);
    console.log(`PASS layout ${width}x${height}`);
    await page.close();
  }
  await testBoardUpdates();
  for (const [w,h] of [[1024,768],[768,1024],[960,540],[600,960]]) await testTabletViews(w,h);
  for (const [w,h] of [[390,765],[768,1024],[1024,768],[844,390]]) await testTurnPad(w,h);
  for (const [w,h] of [[1180,820],[768,1024]]) await testTabletZoomAndEndBlock(w,h);
  for (const [w,h] of [[1180,820],[768,1024],[390,765],[960,540]]) await testCardReward(w,h);
  await testRedCorner(390,765);
  await testRedCorner(768,1024);
  await testRedBonusRetry(390,680);
  await testRedBonusRetry(768,1024);
  await testBonusTools(390,680);
  await testBonusTools(768,1024);
  await testLoosePiece(390,680);
  await testLoosePiece(768,1024);
  await testStartPreview(1180,820);
  await testTabletPlacement(1024,768);
  await testTabletPlacement(768,1024);
  const {page,errors}=await open(390,844,true);
  // A real tap selects a card; four rotations and two mirrors preserve its cells.
  await preparePurpleCard(page);
  await page.locator('#card-options .card-option').first().tap();
  assert.equal(await page.evaluate(()=>selectedColor?.name),'paars');
  const initial=await page.evaluate(()=>JSON.stringify(selectedShape));
  await page.locator('#rotate-card-btn').tap();
  assert.notEqual(await page.evaluate(()=>JSON.stringify(selectedShape)),initial);
  for(let i=0;i<3;i++) await page.locator('#rotate-card-btn').tap();
  assert.equal(await page.evaluate(()=>JSON.stringify(selectedShape)),initial);
  for(let i=0;i<2;i++) await page.locator('#mirror-card-btn').tap();
  assert.equal(await page.evaluate(()=>JSON.stringify(selectedShape)),initial);
  console.log('PASS selection, rotation and mirroring');
  // Pan with a selected card: neither movement nor its trailing click may place cells.
  await page.getByRole('button',{name:'Groen speelgebied',exact:true}).tap();
  const before=await page.evaluate(()=>document.querySelectorAll('#board .cell.active').length);
  const green=await page.locator('#green-zone').boundingBox();
  const touchSession=await page.context().newCDPSession(page);
  const scrollBefore=await page.locator('#green-zone').evaluate(z=>[z.scrollLeft,z.scrollTop]);
  await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:green.x+180,y:green.y+200}]});
  await touchSession.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:green.x+100,y:green.y+140}]});
  await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.notDeepEqual(await page.locator('#green-zone').evaluate(z=>[z.scrollLeft,z.scrollTop]),scrollBefore,'touch pans the map');
  assert.equal(await page.evaluate(()=>document.querySelectorAll('#board .cell.active').length),before);
  await page.waitForTimeout(450);
  // A wrong-color tap must also leave the board unchanged.
  const target=await page.evaluate(()=>[...document.querySelectorAll('#green-zone .cell:not(.void-cell)')].find(e=>{const r=e.getBoundingClientRect(),z=e.closest('.zone').getBoundingClientRect();return r.x>z.x+45&&r.right<z.right-45&&r.y>z.y+45&&r.bottom<z.bottom-45;})?.outerHTML);
  if (target) {
    await page.evaluate(()=>{const zone=document.getElementById('green-zone');const cell=[...zone.querySelectorAll('.cell:not(.void-cell)')].find(e=>{const r=e.getBoundingClientRect(),z=zone.getBoundingClientRect();return r.x>z.x+45&&r.right<z.right-45&&r.y>z.y+45&&r.bottom<z.bottom-45;});cell?.click();});
    assert.equal(await page.evaluate(()=>document.querySelectorAll('#board .cell.active').length),before);
  }
  // Edge indicators represent actual overflow, and survive a resize without rebuilding cells.
  await page.evaluate(()=>{const z=document.getElementById('green-zone');z.scrollLeft=z.scrollWidth;z.scrollTop=z.scrollHeight;});
  await page.waitForTimeout(80);
  assert.equal(await page.locator('[data-zone=green] .table-edge-right').isVisible(),false);
  assert.equal(await page.locator('[data-zone=green] .table-edge-left').isVisible(),true);
  const coords=await page.evaluate(()=>[...document.querySelectorAll('#board .cell')].map(c=>[c.dataset.zoneId,c.dataset.x,c.dataset.y]));
  await page.setViewportSize({width:844,height:390});
  await page.waitForTimeout(350);
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#board .cell')].map(c=>[c.dataset.zoneId,c.dataset.x,c.dataset.y])),coords);
  console.log('PASS pan safety, color rule, edges and orientation');
  // Place into a rule-validated purple cell using the UI click path, then undo.
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(400);
  await page.getByRole('button',{name:'Paars speelgebied',exact:true}).tap();
  await page.waitForTimeout(350);
  const anchor=await page.evaluate(()=>{
    const zone=document.getElementById('purple-zone');
    return [...zone.querySelectorAll('.cell:not(.void-cell)')].find(c=>canPlace(zone,Number(c.dataset.x),Number(c.dataset.y),selectedShape))?.dataset;
  });
  assert.ok(anchor,'valid purple placement exists');
  await page.locator(`#purple-zone .cell[data-x="${anchor.x}"][data-y="${anchor.y}"]`).tap();
  assert.ok(await page.evaluate(()=>document.querySelectorAll('#board .cell.active').length)>before,'tap places selected shape');
  await page.locator('#undo-inline-btn').tap();
  assert.equal(await page.evaluate(()=>document.querySelectorAll('#board .cell.active').length),before,'undo restores board');
  const exported=await page.evaluate(()=>getEditorBoardHtml());
  assert.ok(!exported.includes('table-zone-frame')&&!exported.includes('table-edge'));
  console.log('PASS placement, undo and clean editor export');
  assert.deepEqual(errors,[]);
  await page.close();
  const desktop=await open(1440,900,false);
  const d=desktop.page;
  for (const level of [1,22,32]) {
    await d.evaluate(level=>startLevel(level),level);
    await d.waitForTimeout(350);
    const count=await d.locator('.table-zone-frame:visible').count();
    assert.equal(count,level===32?3:5,`visible zones at level ${level}`);
    // Normal saves rebuild the same opening. Full reload checks live in campaign.cjs.
    const snapshot=await d.evaluate(()=>{
      saveGameState();
      return {level:currentLevel,zones:[...document.querySelectorAll('.table-zone-frame')].filter(e=>!e.hidden).length,hand:currentHand.length};
    });
    assert.equal(await d.evaluate(()=>loadGameState()),true);
    await d.waitForTimeout(350);
    assert.deepEqual(await d.evaluate(()=>({level:currentLevel,zones:[...document.querySelectorAll('.table-zone-frame')].filter(e=>!e.hidden).length,hand:currentHand.length})),snapshot);
  }
  // World-start selection is outside this layout fixture; dismiss it before menu checks.
  await d.evaluate(()=>{
    document.querySelectorAll('.modal-overlay').forEach(e=>e.classList.remove('show','active'));
    starterPicksDoneByWorld={'1':true,'2':true,'3':true,'4':true};
    preLevelStarterPicksDone=true;
    preLevelStarterPicksInProgress=false;
  });
  await d.locator('#menu-toggle').click();
  await d.locator('#classic-mode-toggle').click();
  await d.waitForTimeout(500);
  assert.equal(await d.locator('#table-app').isVisible(),false,'classic restores original layout');
  assert.equal(await d.locator('#board .cell').count()>0,true);
  await d.locator('#classic-mode-toggle').click();
  await d.waitForTimeout(500);
  assert.equal(await d.locator('#table-app').isVisible(),true,'modern layout restored at unchanged viewport');
  await d.locator('#menu-toggle').click();
  await d.evaluate(()=>startLevel(12));
  await d.waitForTimeout(350);
  const z=await d.locator('#green-zone').boundingBox();
  const oldScroll=await d.locator('#green-zone').evaluate(z=>[z.scrollLeft,z.scrollTop]);
  await d.mouse.move(z.x+z.width/2,z.y+z.height/2);
  await d.mouse.down();
  await d.mouse.move(z.x+z.width/2-60,z.y+z.height/2-60,{steps:6});
  await d.mouse.up();
  assert.notDeepEqual(await d.locator('#green-zone').evaluate(z=>[z.scrollLeft,z.scrollTop]),oldScroll);
  await d.waitForTimeout(450);
  const cue= d.locator('[data-zone=green] .table-edge-left');
  const beforeCue=await d.locator('#green-zone').evaluate(z=>z.scrollLeft);
  await cue.click();
  await d.waitForTimeout(500);
  assert.ok(await d.locator('#green-zone').evaluate(z=>z.scrollLeft)<beforeCue,'edge button pans');
  assert.deepEqual(desktop.errors,[]);
  console.log('PASS world variants, save/load, classic toggle, mouse pan and edge buttons');
  await d.close();
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
