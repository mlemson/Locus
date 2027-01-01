/* Layout and viewport navigation only. Grid data, scoring and saves stay in the game. */
(() => {
  'use strict';
  const colors = [
    ['yellow', 'Geel', '#f1d366'], ['purple', 'Paars', '#bb96e5'],
    ['red', 'Rood', '#ef8c99'], ['green', 'Groen', '#94d5a1'], ['blue', 'Blauw', '#80bced']
  ];
  const $ = id => document.getElementById(id);
  const homes = new Map();
  const frames = new Map();
  let app, focused = 'purple', queued = false, phone = false, tablet = false;
  let suppressedUntil = 0;
  const enabled = () => !document.body?.classList.contains('classic-mode');
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function move(node, parent) {
    if (!node || !parent || node.parentNode === parent) return;
    if (!homes.has(node)) {
      const marker = document.createComment(`table-home:${node.id}`);
      node.before(marker);
      homes.set(node, marker);
    }
    parent.append(node);
  }
  function button(label, text, className) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = className;
    b.setAttribute('aria-label', label); b.title = label; b.textContent = text;
    return b;
  }
  let draft = null, loose = null, expanded = null;
  function enableQuickTap(control) {
    // Browsers can drop the compatibility click immediately after a swipe.
    control.addEventListener('touchend', e => {
      if (!(tablet || phone) || !e.cancelable) return;
      e.preventDefault();
      const touch = e.changedTouches[0];
      if (!e.touches.length && control.contains(document.elementFromPoint(touch.clientX,touch.clientY))) control.click();
    }, {passive:false});
  }
  function selectedPiece() {
    if (activeBonusPlacement) return activeBonusPlacement.tableBonus ? activeBonusPlacement : null;
    return selectedCardElement?.isConnected ? selectedCardElement : null;
  }
  // An off-grid drop keeps the piece selected. Its floating copy never
  // occupies a cell, so changing the shape cannot accidentally play it.
  function parkPiece(x,y) {
    clearDraft();
    const source = selectedPiece();
    if (!source || !selectedShape || !selectedColor) return;
    const piece = document.createElement('div');
    piece.id = 'table-loose-piece';
    const tools = document.createElement('div');
    tools.id = 'table-piece-tools';
    tools.setAttribute('role','group');
    tools.setAttribute('aria-label','Blokje aanpassen');
    for (const id of source.tableBonus ? ['rotate'] : ['rotate','mirror']) {
      const action = $(id+'-card-btn');
      const control = button(action.title,'','piece-'+id);
      control.append(action.querySelector('svg').cloneNode(true));
      control.onclick = () => {
        if (source !== selectedPiece()) return clearDraft();
        action.click();
        positionLoosePiece();
      };
      enableQuickTap(control);
      tools.append(control);
    }
    const cancel = button('Annuleer blok','','piece-cancel');
    cancel.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    cancel.onclick = () => {
      if (source === selectedPiece()) runInlineCancelAction();
    };
    enableQuickTap(cancel);
    tools.append(cancel);
    // Wait for a drag so a light tap leaves the piece and its controls in place.
    let start;
    piece.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary || source !== selectedPiece()) return;
      e.preventDefault();
      piece.setPointerCapture(e.pointerId);
      start = e;
    });
    piece.addEventListener('lostpointercapture', () => { start = null; });
    piece.addEventListener('pointermove', e => {
      if (start?.pointerId !== e.pointerId || source !== selectedPiece()) return;
      if (Math.abs(e.clientX-start.clientX)+Math.abs(e.clientY-start.clientY) < 10) return;
      // Consume the pickup once, before capture moves off the parked element.
      const origin = start;
      start = null;
      if (source.tableBonus) return beginTableBonusDrag(origin);
      source.setPointerCapture(e.pointerId);
      selectCard(source, selectedShape, selectedColor, {
        forceDrag:true, clientX:origin.clientX, clientY:origin.clientY, pointerId:e.pointerId, pointerType:e.pointerType
      });
    });
    document.body.append(piece, tools);
    loose = {source,piece,tools,x,y};
    positionLoosePiece();
  }
  function positionLoosePiece() {
    if (!loose) return;
    const {source,piece,tools,x,y} = loose;
    if (!enabled() || !(tablet || phone) || source !== selectedPiece() ||
        !selectedShape || !selectedColor) return clearDraft();
    const size = cellSize(zoneForColor(selectedColor));
    if (loose.shape !== selectedShape || loose.size !== size) {
      renderBlock(piece,selectedShape,selectedColor);
      loose.shape = selectedShape;
      loose.size = size;
    }
    const w=piece.offsetWidth, h=piece.offsetHeight, tw=tools.offsetWidth, th=tools.offsetHeight;
    const board = $('board').getBoundingClientRect();
    const clamp = (v,min,max) => Math.max(min,Math.min(v,max));
    const left=clamp(x-w/2,board.left+4,board.right-w-4);
    const top=clamp(y-h/2,board.top+4,board.bottom-h-4);
    piece.style.left=left+'px';
    piece.style.top=top+'px';
    // Prefer the side of the piece, flipping the controls near screen edges.
    const right=left+w+10;
    const beside=right+tw+4<=board.right ? right : left>=board.left+tw+14 ? left-tw-10 : null;
    const below=top+h+10;
    tools.style.left=clamp(beside ?? (left+(w-tw)/2),board.left+4,board.right-tw-4)+'px';
    tools.style.top=clamp(beside!==null ? top+(h-th)/2 :
      below+th+4<=board.bottom ? below : top-th-10,board.top+4,board.bottom-th-4)+'px';
  }
  function resetMark(cell) {
    cell.removeAttribute('data-placement');
    cell.style.removeProperty('--piece-tint');
  }
  function clearDraft(replacing = false) {
    if (loose) {
      loose.piece.remove();
      loose.tools.remove();
      loose=null;
    }
    if (!draft) return;
    for (const cell of draft.cells) resetMark(cell);
    draft = null;
    if (!replacing) updateCardReward();
  }
  function currentDraft() {
    return (phone || tablet) && draft && draft.source === selectedPiece() &&
      draft.anchor.isConnected && draft.anchor.getClientRects().length && selectedShape && selectedColor;
  }
  function shapeCenter() {
    const bounds = getSolidShapeBounds(selectedShape);
    return {x:Math.floor((bounds.minX + bounds.maxX)/2), y:Math.floor((bounds.minY + bounds.maxY)/2)};
  }
  function placementAnchor(hit,x,y) {
    const cell = hit?.closest('.table-zone-frame .cell');
    if (cell) return cell.matches('.void-cell,[data-disabled=true]') ? null : cell;
    // A hollow shape can straddle a hole in a root grid. Its invisible
    // middle is a coordinate only. getCell still rejects holes under blocks.
    const grid = hit?.closest('#red-zone [data-subgrid], #green-grid');
    if (!grid || !selectedShape) return null;
    const center = shapeCenter();
    if (selectedShape[center.y]?.[center.x]) return null;
    const origin = grid.querySelector('.root-cell[data-x="0"][data-y="0"]')?.getBoundingClientRect();
    if (!origin?.width || !origin.height) return null;
    const col = Math.floor((x-origin.left)/origin.width);
    const row = Math.floor((y-origin.top)/origin.height);
    return grid.querySelector(`.root-cell.void-cell[data-x="${col}"][data-y="${row}"]`);
  }
  function previewAt(anchor) {
    const source = selectedPiece();
    if (!anchor || !source || !selectedShape || !selectedColor) return clearDraft();
    if (draft?.anchor === anchor && draft.shape === selectedShape && draft.source === source) return;
    if (loose) clearDraft(true);
    const zone = anchor.closest('.zone');
    const center = shapeCenter();
    const x = Number(anchor.dataset.x) - center.x;
    const y = Number(anchor.dataset.y) - center.y;
    const matches = selectedColor.name === 'multikleur' || selectedColor.name === zone.dataset.color;
    const pending = matches && validPlacementCells(zone,x,y,selectedShape);
    const valid = !!pending;
    if (!valid && anchor.classList.contains('void-cell')) return clearDraft();
    const cells = [];
    const tint = selectedColor.name === 'multikleur' ? '' : selectedColor.code;
    const mark = (cell,state) => {
      // Neighbouring footprints usually overlap. Preserve unchanged tiles.
      if (cell.dataset.placement !== state) cell.dataset.placement = state;
      if (!draft || tint !== draft.tint || !draft.cells.includes(cell)) {
        if (tint) cell.style.setProperty('--piece-tint',tint);
        else cell.style.removeProperty('--piece-tint');
      }
      cells.push(cell);
    };
    if (valid) {
      for (const cell of pending) mark(cell,'valid');
      for (const cell of pending.optionalCells) if (!cell.classList.contains('active')) mark(cell,'optional');
    } else {
      selectedShape.forEach((row,j) => row.forEach((value,i) => {
        if (!value) return;
        const cell = getCell(zone,x+i,y+j);
        if (cell && !(isOptionalShapeCell(value) && cell.classList.contains('active'))) mark(cell,'blocked');
      }));
      if (!cells.length) mark(anchor,'blocked');
    }
    if (draft) for (const cell of draft.cells) if (!cells.includes(cell)) resetMark(cell);
    draft = {anchor,zone,x,y,cells,valid,shape:selectedShape,source,tint};
    if (source.reward) updateCardReward();
  }
  // Release only plays the visible footprint. Never search for a different
  // destination when a finger leaves the grid or a move is invalid.
  function finishPreview(release) {
    const target = currentDraft() && draft.shape === selectedShape && draft.valid ? draft : null;
    clearDraft();
    if (!target || !commitTouchPlacement(target.zone,target.x,target.y)) {
      if (release) parkPiece(release.clientX,release.clientY-getFingerLiftOffsetY(release));
      return;
    }
    if (reducedMotion()) return;
    const {cells} = target;
    cells.forEach(cell => cell.animate?.([
      {filter:'brightness(1.2)',scale:'1.06'}, {scale:'.96',offset:.65}, {scale:'1'}
    ], {duration:180,easing:'ease-out'}));
  }
  // Touch pointers stay captured by the hand or bonus tray throughout a drag.
  // Read their coordinates, not pointerenter on the controls beneath them.
  let dragPads, padState = null;
  const cancelHoldMs = 400;
  function resetDragPads() {
    if (!padState) return;
    clearTimeout(padState.timer);
    padState = null;
    dragPads.hidden = true;
    dragPads.removeAttribute('data-active');
  }
  function measureDragPads() {
    padState.bounds = dragPads.getBoundingClientRect();
    padState.side = tablet && innerWidth > innerHeight;
    padState.targets = [...dragPads.children].filter(el => !el.hidden)
      .map(el => ({action:el.dataset.action, rect:el.getBoundingClientRect()}));
  }
  function trackDragPads(x,y) {
    if (!dragPads || !selectedShape) return;
    if (!padState) {
      // A phone bonus coming up from below the controls must cross them safely.
      const rail = dragPads.parentElement.getBoundingClientRect();
      if (!tablet && dragStartClientY >= rail.bottom && y >= rail.top && x >= rail.left && x <= rail.right) return;
      const single = selectedShape.length === 1 && selectedShape[0].length === 1;
      $('table-turn-pad').hidden = single;
      $('table-mirror-pad').hidden = single || !!activeBonusPlacement;
      dragPads.hidden = false;
      padState = {source:selectedPiece(), active:null, armed:!tablet};
      measureDragPads();
    }
    // Tablet targets replace the very cards the player picks up. Wait for
    // the finger to leave the hand towards the board before accepting actions.
    if (!padState.armed) {
      const rail = padState.bounds;
      if (padState.side ? x >= rail.left : y >= rail.top) return;
      padState.armed = true;
    }
    const hit = padState.targets.find(({rect}) =>
      rect.width && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
    const action = hit?.action || null;
    if (action === padState.active) return;
    // Ignore small movements at a transform's edge, but always let the
    // player leave the red pad immediately to abort a pending cancellation.
    if (!hit && padState.active && padState.active !== 'cancel') {
      const {rect} = padState.targets.find(t => t.action === padState.active);
      if (x >= rect.left-8 && x <= rect.right+8 && y >= rect.top-8 && y <= rect.bottom+8) return;
    }
    clearTimeout(padState.timer);
    const previous = padState.active;
    // A quick trip from the board to Mirror and back still counts as a flip.
    if (!action && padState.pendingMirror) mirrorSelectedCard();
    padState.pendingMirror = false;
    padState.active = action;
    if (!action) {
      dragPads.removeAttribute('data-active');
      return;
    }
    dragPads.dataset.active = action;
    clearDraft();
    if (action === 'turn') rotateSelectedCard();
    if (action === 'mirror') {
      // Allow time to cross Mirror on the way to Turn. Coming back from
      // another action, require a slightly longer pause to avoid a stray flip.
      if (hit.rect.width < 90 || tablet) {
        padState.pendingMirror = !previous;
        padState.timer = setTimeout(() => {
          padState.pendingMirror = false;
          mirrorSelectedCard();
        }, previous ? 160 : 120);
      } else mirrorSelectedCard();
    }
    if (action === 'cancel') padState.timer = setTimeout(cancelFromPad, cancelHoldMs);
  }
  function releaseDragPads(x,y) {
    if (!padState) return false;
    trackDragPads(x,y);
    if (padState?.pendingMirror) {
      clearTimeout(padState.timer);
      padState.pendingMirror = false;
      mirrorSelectedCard();
    }
    return cancelFromPad();
  }
  function cancelFromPad() {
    if (padState?.active !== 'cancel' || padState.source !== selectedPiece()) return false;
    suppressCardSelectUntil = Date.now() + 350;
    runInlineCancelAction();
    return true;
  }
  function dragPadPosition(block,x,y) {
    if (!padState?.active) return null;
    const {bounds,side} = padState;
    const {width,height} = block.getBoundingClientRect();
    // Keep the entire shape on the board side of the finger, including
    // when the first target is at the top of a landscape tablet.
    return {
      left:side ? bounds.left-width-10 : Math.max(4,Math.min(x,innerWidth-width-4)),
      top:side ? Math.max(bounds.top,Math.min(y,bounds.bottom-height)) : bounds.top-height-8
    };
  }
  function dragPreview(x,y,lift) {
    // Reuse a direct hit inside the same tile, never in the gutter, on a
    // rounded corner, or after the zone moved beneath the pointer.
    const r = draft?.hitRect;
    if (r && draft.shape === selectedShape && draft.source === selectedPiece() &&
        x > r.left+3 && x < r.right-3 && y-lift > r.top+3 && y-lift < r.bottom-3) return true;
    // Bridge the 2px grid gutters. Fall back to the fingertip along the top edge.
    for (const [dx,dy] of [[0,-lift],[-2,-lift-2],[2,2-lift],[0,0]]) {
      const anchor = placementAnchor(document.elementFromPoint(x+dx,y+dy),x+dx,y+dy);
      if (anchor) {
        const direct = !dx && dy === -lift && !anchor.classList.contains('void-cell');
        const rect = direct && draft?.anchor !== anchor ? anchor.getBoundingClientRect() : null;
        previewAt(anchor);
        if (draft && rect) draft.hitRect = rect;
        return !!draft;
      }
    }
    clearDraft();
    return false;
  }
  // Only filter the frames. Level rules still own zone visibility and scoring.
  let pair = null, picking = null;
  const zoomPreference = 'locusTabletDragZoom';
  let autoZoom = false, previousView = null;
  function setupDragZoom() {
    const control = $('tablet-auto-zoom');
    const sync = () => {
      control.setAttribute('aria-pressed',String(autoZoom));
      control.querySelector('.menu-toggle-state').textContent = autoZoom ? 'Aan' : 'Uit';
    };
    try { autoZoom = localStorage.getItem(zoomPreference) === '1'; } catch {}
    sync();
    control.onclick = () => {
      autoZoom = !autoZoom;
      try { localStorage.setItem(zoomPreference,autoZoom ? '1' : '0'); } catch {}
      sync();
      if (!autoZoom) restoreDragView();
    };
  }
  function zoomForDrag(color) {
    if (!tablet || !autoZoom || previousView || !color || color.name === 'multikleur') return false;
    const match = [...frames].find(([,item]) => item.zone.dataset.color === color.name);
    if (!match || match[1].zone.style.display === 'none' || match[0] === expanded) return false;
    const scroll = [...frames.values()].filter(item=>!item.frame.hidden)
      .map(({zone})=>[zone,zone.scrollLeft,zone.scrollTop]);
    previousView = {expanded,pair,picking,focused,scroll};
    focused = expanded = match[0];
    pair = picking = null;
    layout();
    return true;
  }
  function restoreDragView() {
    if (!previousView) return;
    const {scroll} = previousView;
    ({expanded,pair,picking,focused} = previousView);
    previousView = null;
    layout();
    for (const [zone,x,y] of scroll) {
      zone.scrollLeft = x;
      zone.scrollTop = y;
    }
  }
  function showFields(keys) {
    previousView = null;
    picking = null;
    pair = keys.length === 2 ? keys : null;
    expanded = keys.length === 1 ? keys[0] : null;
    if (keys.length) focused = keys[0];
    layout();
  }
  function chooseField(key) {
    if (!picking) return showFields([key]);
    if (picking[0] === key) picking = [];
    else picking.push(key);
    if (picking.length === 2) showFields(picking);
    else layout();
  }
  function createViewControls() {
    const all = button('Alle kleuren','Alle','table-view');
    all.id = 'table-all';
    all.onclick = () => showFields([]);
    const duo = button('Kies twee kleuren','Duo','table-view');
    duo.id = 'table-duo';
    duo.onclick = () => {
      previousView = null;
      picking = picking ? null : [];
      layout();
    };
    for (const control of [all,duo]) {
      enableQuickTap(control);
      $('table-tabs').append(control);
    }
  }
  function updateViewControls(visible) {
    const available = key => visible.some(([k,item]) => k === key &&
      (!item.generation || item.generation === item.zone.querySelector('.cell')));
    if (!tablet || (expanded && !available(expanded)) || pair?.some(k => !available(k))) {
      previousView = expanded = pair = picking = null;
    }
    if (visible.length < 2 || picking?.some(k => !available(k))) picking = null;
    const all = $('table-all'), duo = $('table-duo');
    all.hidden = !tablet;
    duo.hidden = !tablet || visible.length < 2;
    all.setAttribute('aria-pressed',String(!expanded && !pair && !picking));
    duo.setAttribute('aria-pressed',String(!!(picking || pair)));
    const prompt = picking ? (picking.length ? 'Nog 1' : 'Kies 2') : 'Duo';
    if (duo.textContent !== prompt) duo.textContent = prompt;
    duo.setAttribute('aria-label',picking ? prompt + ' · Annuleer keuze' : 'Kies twee kleuren');
    $('board').toggleAttribute('data-expanded', !!expanded);
    $('board').toggleAttribute('data-duo', !!pair);
    if (pair) {
      const stage = $('table-stage');
      const stacked = stage.clientHeight > stage.clientWidth;
      setStyleIfChanged($('board').style, '--duo-areas',
        stacked ? `"${pair[0]}" "${pair[1]}"` : `"${pair.join(' ')}"`);
      $('board').toggleAttribute('data-stacked',stacked);
    }
  }
  function suspend() {
    resetDragPads();
    clearDraft();
    previousView = expanded = pair = picking = null;
    if (!app) return;
    for (const [node, marker] of homes) if (marker.parentNode) marker.after(node);
    for (const {zone} of frames.values()) {
      zone.style.removeProperty('--cell-size'); zone.style.removeProperty('--board-grid-gap');
      zone.style.removeProperty('--table-cell-size');
    }
    document.body.classList.remove('table-ui', 'table-phone', 'table-landscape', 'table-tablet');
    app.hidden = true;
  }
  function create() {
    app = document.createElement('main');
    app.id = 'table-app';
    app.innerHTML = '<header id="table-header"><div id="table-brand"><span class="table-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span>LOCUS<small>Een wereld in elke zet</small></span></div><div id="table-objective"></div><div id="table-tools"></div></header><aside id="table-status" aria-label="Score en bonussen"></aside><section id="table-world" aria-label="Speelwereld"><nav id="table-tabs" aria-label="Kies een kleurgebied"></nav><div id="table-stage"></div></section><aside id="table-hand" aria-label="Jouw hand"></aside>';
    document.body.append(app);
    const hint = document.createElement('div');
    hint.id = 'table-reward';
    hint.setAttribute('role','status');
    hint.hidden = true;
    hint.innerHTML = '<span></span><strong></strong>';
    $('table-objective').append(hint);
    createViewControls();
    setupDragZoom();
    enableQuickTap($('undo-inline-btn'));
    for (const [id,path] of [
      ['rotate','M20 10a8 8 0 1 0-2 8 M20 4v6h-6'],
      ['mirror','M12 3v18 M8 5L2 18h6z M16 5l6 13h-6z']
    ]) {
      const control = $(id+'-card-btn');
      control.title = control.getAttribute('aria-label');
      control.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`);
    }
    dragPads = document.createElement('div');
    dragPads.id = 'table-drag-pads';
    dragPads.hidden = true;
    dragPads.setAttribute('aria-hidden','true');
    dragPads.style.setProperty('--cancel-hold',cancelHoldMs+'ms');
    for (const [action,label] of [['mirror','Spiegel'],['turn','Draai'],['cancel','Annuleer']]) {
      const pad = document.createElement('div');
      pad.id = 'table-'+action+'-pad';
      pad.dataset.action = action;
      if (action === 'cancel') {
        pad.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>';
      } else {
        const control = $(action === 'turn' ? 'rotate-card-btn' : 'mirror-card-btn');
        pad.append(control.querySelector('svg').cloneNode(true));
      }
      const caption = document.createElement('span');
      caption.textContent = label;
      pad.append(caption);
      dragPads.append(pad);
    }
    const help = button('Spelregels', '?', 'table-tool');
    help.onclick = () => showRulesModal();
    $('table-tools').append(help);
    const cancel = button('Annuleer selectie', '×', 'table-tool');
    cancel.id = 'table-cancel'; cancel.disabled = true;
    cancel.onclick = () => {
      if (activeBonusPlacement) cancelActiveBonusPlacement({updateInventory:true, hidePreview:true});
      else cleanupDragState({clearBonus:false, hidePreview:true});
      schedule();
    };
    $('table-tools').prepend(cancel);
    colors.forEach(([key, name, color]) => {
      const zone = $(`${key}-zone`);
      const frame = document.createElement('section');
      frame.className = 'table-zone-frame'; frame.dataset.zone = key;
      frame.style.setProperty('--zone-tint', color);
      frame.setAttribute('aria-label', `${name} speelgebied`);
      zone.before(frame); move(zone, frame);
      const label = document.createElement('span');
      label.className = 'table-zone-label';
      const labelName = document.createElement('span'); labelName.textContent = name;
      const labelScore = document.createElement('span'); labelScore.className = 'table-zone-score'; labelScore.textContent = '0';
      label.append(labelName, labelScore);
      label.setAttribute('aria-hidden', 'true'); frame.append(label);
      const cues = {};
      for (const [dir, symbol, word] of [['left','‹','links'],['right','›','rechts'],['top','⌃','boven'],['bottom','⌄','beneden']]) {
        const cue = button(`${name}: schuif naar ${word}`, symbol, `table-edge table-edge-${dir}`);
        cue.hidden = true;
        cue.onclick = e => {
          e.stopPropagation();
          zone.scrollBy({left: (dir === 'left' ? -1 : dir === 'right' ? 1 : 0) * zone.clientWidth * .36,
            top: (dir === 'top' ? -1 : dir === 'bottom' ? 1 : 0) * zone.clientHeight * .36,
            behavior: reducedMotion() ? 'instant' : 'smooth'});
        };
        frame.append(cue); cues[dir] = cue;
      }
      // Override legacy touch-action:none even if an older stylesheet is still cached.
      // Native pan gestures are essential for smooth momentum scrolling on phones/tablets.
      zone.style.setProperty('touch-action', 'pan-x pan-y', 'important');
      zone.style.setProperty('scroll-behavior', 'auto', 'important');
      zone.style.setProperty('-webkit-overflow-scrolling', 'touch');
      zone.tabIndex = 0;
      zone.setAttribute('aria-label', `${name} speelveld. Gebruik de pijltjestoetsen om te verschuiven.`);
      zone.addEventListener('scroll', () => updateEdges(key), {passive: true});
      zone.addEventListener('keydown', e => {
        if (e.target !== zone || !e.key.startsWith('Arrow')) return;
        const map = {ArrowLeft:'left', ArrowRight:'right', ArrowUp:'top', ArrowDown:'bottom'};
        if (!map[e.key]) return;
        e.preventDefault();
        if (!cues[map[e.key]].hidden) cues[map[e.key]].click();
      });
      bindPan(zone);
      const tab = button(`${name} speelgebied`, '', 'table-tab');
      const tabName = document.createElement('span'); tabName.textContent = name;
      const tabScore = document.createElement('span'); tabScore.className = 'table-tab-score'; tabScore.textContent = '0';
      tabScore.id = `table-score-${key}`;
      tab.setAttribute('aria-describedby', tabScore.id);
      tab.append(tabName, tabScore);
      tab.style.setProperty('--zone-tint', color);
      tab.setAttribute('aria-controls', zone.id);
      tab.onclick = () => tablet ? chooseField(key) : focus(zone);
      enableQuickTap(tab);
      // Some legacy touch handlers suppress the compatibility click after a pan.
      // Focus is idempotent, so pointerup keeps color navigation reliable on touch.
      tab.addEventListener('pointerup', e => {
        if (tablet || (e.pointerType !== 'touch' && e.pointerType !== 'pen')) return;
        e.preventDefault(); e.stopPropagation(); focus(zone);
      });
      $('table-tabs').append(tab);
      const info = [...zone.querySelectorAll(':scope > .zone-info-btn, :scope > .zone-info-popover')];
      frames.set(key, {frame, zone, cues, tab, info, generation: null});
      new ResizeObserver(schedule).observe(zone);
      new MutationObserver(records => {
        // Symbols, scores and placement effects don't resize a grid.
        const structural = node => node.nodeType === 1 &&
          (node.matches('.cell,.grid,[data-subgrid]') || node.querySelector('.cell'));
        if (records.some(r => r.type === 'attributes' ||
            [...r.addedNodes].some(structural) || [...r.removedNodes].some(structural))) {
          frames.get(key).needsSizing = true;
          schedule();
        }
      }).observe(zone, {childList:true, subtree:true, attributes:true, attributeFilter:['data-disabled']});
    });
    const details = button('Toon scores per kleur', 'Scores per kleur', 'table-score-details');
    details.setAttribute('aria-expanded', 'false');
    details.onclick = () => {
      const open = app.classList.toggle('table-scores-open');
      details.setAttribute('aria-expanded', String(open));
    };
    $('table-status').append(details);
    new MutationObserver(updateColorScores).observe($('scoreboard'), {subtree:true, childList:true, characterData:true});
    updateColorScores();
    // Selecting a card shouldn't remeasure all five zones. Only changes to
    // the hand itself can affect the space available for the board.
    new MutationObserver(records => {
      if (!enabled()) return;
      updateCardReward();
      updateCancel();
      // ResizeObserver handles any resulting change to the board itself.
      if (records.some(r => r.target === $('card-options'))) fitCards();
      if (records.some(r => r.type === 'childList')) positionLoosePiece();
    }).observe($('card-options'), {childList:true, subtree:true, attributes:true, attributeFilter:['class']});
  }
  function updateColorScores() {
    for (const [key, item] of frames) {
      const score = $(`${key}-score`)?.textContent?.trim() || '0';
      const zoneScore = item.frame.querySelector('.table-zone-score');
      const tabScore = item.tab.querySelector('.table-tab-score');
      if (zoneScore && zoneScore.textContent !== score) zoneScore.textContent = score;
      if (tabScore && tabScore.textContent !== score) tabScore.textContent = score;
    }
  }
  function updateEdges(key) {
    const item = frames.get(key);
    if (!item) return;
    const {zone, frame, cues} = item;
    if (draft) draft.hitRect = null;
    const w = zone.clientWidth, h = zone.clientHeight;
    const x = zone.scrollLeft, y = zone.scrollTop;
    const maxX = zone.scrollWidth - w, maxY = zone.scrollHeight - h;
    // Keep the playable bounds in scroll coordinates. A native scroll only
    // moves the viewport, including when a map has invisible outer rows.
    if (!item.bounds && w && h && (maxX > 2 || maxY > 2)) {
      const rect = zone.getBoundingClientRect();
      const left = rect.left + zone.clientLeft - x, top = rect.top + zone.clientTop - y;
      const bounds = {left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
      for (const cell of zone.querySelectorAll('.cell:not(.void-cell):not([data-disabled=true])')) {
        const b = cell.getBoundingClientRect();
        if (!b.width || !b.height || getComputedStyle(cell).visibility === 'hidden') continue;
        bounds.left = Math.min(bounds.left,b.left-left);
        bounds.top = Math.min(bounds.top,b.top-top);
        bounds.right = Math.max(bounds.right,b.right-left);
        bounds.bottom = Math.max(bounds.bottom,b.bottom-top);
      }
      item.bounds = bounds;
    }
    const b = item.bounds;
    const edges = {
      left:!!b && x > 2 && b.left < x-2,
      right:!!b && maxX-x > 2 && b.right > x+w+2,
      top:!!b && y > 2 && b.top < y-2,
      bottom:!!b && maxY-y > 2 && b.bottom > y+h+2
    };
    for (const [dir, more] of Object.entries(edges)) {
      if (cues[dir].hidden === more) cues[dir].hidden = !more;
      frame.classList.toggle(`more-${dir}`, more);
    }
    zone.classList.toggle('table-scrollable', Object.values(edges).some(Boolean));
  }
  function bindPan(zone) {
    // Observe touch intent without moving the viewport or capturing the pointer.
    // Native overflow owns touch/pen momentum; only mouse drags scroll in JS.
    let gesture = null;
    const reset = () => {
      gesture = null;
      zone.classList.remove('table-panning');
      zone.dataset.dragScrolling = 'false';
    };
    zone.addEventListener('pointerdown', e => {
      if (!enabled() || e.button !== 0 || e.target.closest('button,.zone-info-popover')) return;
      if (typeof draggedBlock !== 'undefined' && draggedBlock) return;
      if (gesture) return;
      suppressedUntil = 0;
      gesture = {id:e.pointerId, x:e.clientX, y:e.clientY,
        left:zone.scrollLeft, top:zone.scrollTop, moved:false,
        native:e.pointerType === 'touch' || e.pointerType === 'pen',
        tablet:document.body.classList.contains('table-tablet')};
      // Legacy cells activate on pointerdown. Defer activation until a real tap,
      // without preventDefault: the browser must still be allowed to start a pan.
      e.stopImmediatePropagation();
    }, true);
    zone.addEventListener('pointermove', e => {
      if (!gesture || gesture.id !== e.pointerId) return;
      const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
      const threshold = gesture.native && gesture.tablet ? 12 : 7;
      if (!gesture.moved && Math.hypot(dx, dy) < threshold) return;
      gesture.moved = true;
      zone.dataset.dragScrolling = 'true';
      if (gesture.native) return;
      zone.classList.add('table-panning');
      if (!zone.hasPointerCapture(e.pointerId)) zone.setPointerCapture(e.pointerId);
      zone.scrollLeft = gesture.left - dx;
      zone.scrollTop = gesture.top - dy;
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    const end = e => {
      if (!gesture || gesture.id !== e.pointerId) return;
      // pointercancel is the normal hand-off to the browser's native scroller.
      const threshold = gesture.native && gesture.tablet ? 12 : 7;
      const moved = gesture.moved || e.type === 'pointercancel' ||
        Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) >= threshold;
      if (moved) {
        suppressedUntil = performance.now() + 400;
        e.stopImmediatePropagation();
      } else if (typeof debugMode !== 'undefined' && debugMode) {
        const cell = e.target.closest('.cell');
        if (cell) toggleCell(cell, cell.dataset.zoneId);
        suppressedUntil = performance.now() + 400;
        e.stopImmediatePropagation();
      } else if (gesture.native) {
        // One tap, one placement: the compatibility click is suppressed below.
        suppressedUntil = performance.now() + 400;
        const cell = placementAnchor(e.target,e.clientX,e.clientY);
        if ((selectedPiece() && (tablet || cell?.classList.contains('void-cell'))) || activeBonusPlacement?.tableBonus) {
          const parked = loose;
          previewAt(cell);
          finishPreview();
          if (parked && parked.source === selectedPiece()) parkPiece(parked.x,parked.y);
        } else if (typeof handleTouchCellPlacement === 'function') handleTouchCellPlacement(e);
        e.stopImmediatePropagation();
      }
      if (!gesture.native && zone.hasPointerCapture(e.pointerId)) zone.releasePointerCapture(e.pointerId);
      reset();
    };
    zone.addEventListener('pointerup', end, true);
    zone.addEventListener('pointercancel', end, true);
    zone.addEventListener('lostpointercapture', reset);
  }
  // Registered before the game's document click handler, so a pan can never place a card.
  document.addEventListener('click', e => {
    if (enabled() && e.target.closest('.table-zone-frame') && !e.target.closest('button') && performance.now() < suppressedUntil) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  function focus(zone) {
    if (!zone || !frames.has(zone.id.replace('-zone',''))) return;
    if (zone.style.display === 'none') return;
    focused = zone.id.replace('-zone','');
    layout();
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (enabled()) layout(); });
  }
  function setStyleIfChanged(style, name, value, priority = '') {
    if (style.getPropertyValue(name) !== value || style.getPropertyPriority(name) !== priority) {
      style.setProperty(name, value, priority);
    }
  }
  // The card stays one large drag target. Its legend is never a separate button.
  function addCardReward(card) {
    const data = card.cardData;
    const type = data.isBonusEcho ? data.bonusEchoVariant || 'replay' : 'boost';
    const color = data.color.name;
    const pts = '+' + BONUS_ECHO_SCORE_BONUS;
    const extra = '+' + BONUS_ECHO_BONUS_REWARD;
    const coins = BONUS_ECHO_REQUIRED_COINS, bonuses = BONUS_ECHO_REQUIRED_BONUSES;
    const reward = {
      points: {goal:coins+' munten', prize:pts+' punten', short:coins+' munten → '+pts, mini:coins+' ● → '+pts, tiny:pts,
        rule:'Bedek '+coins+' munten', result:pts+' punten in '+(color==='multikleur'?'deze kleur':color), need:coins},
      replay: {goal:bonuses+' bonusvakjes', prize:'Speel nog eens', short:bonuses+' bonussen → ↻', mini:bonuses+' ▣ → ↻', tiny:'↻',
        rule:'Bedek '+bonuses+' bonusvakjes', result:'Speel deze kaart opnieuw', need:bonuses},
      bonus: {goal:'Scoor punten', prize:extra+' bonussen', short:'Scoor → '+extra+' bonussen', mini:'Scoor → '+extra+' ▣', tiny:extra,
        rule:'Scoor met deze kaart', result:extra+' willekeurige bonussen'},
      boost: {goal:'Na plaatsing', prize:'2× bonus '+color, short:'2× bonus', tiny:'2×',
        rule:'Na plaatsing, dit level', result:'2× bonus voor '+color}
    }[type];
    if (!reward) return;
    card.reward = {...reward,type};
    const legend = document.createElement('div');
    legend.className = 'card-reward';
    legend.setAttribute('aria-hidden','true');
    for (const key of ['goal','prize','short','tiny']) {
      const part = document.createElement('span');
      part.className = 'reward-'+key;
      part.textContent = reward[key];
      legend.append(part);
    }
    card.setAttribute('aria-label', [color, data.shapeName, reward.rule, reward.result].join('. '));
    card.append(legend);
  }
  // The hand is rebuilt after plays. Keep the purchase tied to the same
  // wallet and pending piece as the + button, including refunds and undo.
  function showEndBlock(show) {
    const hand = $('card-options');
    if (!hand) return;
    if (!show) {
      $('table-end-block')?.remove();
      return;
    }
    if (!$('table-end-block')) {
      const offer = document.createElement('button');
      offer.id = 'table-end-block';
      offer.type = 'button';
      offer.innerHTML = '<i aria-hidden="true"></i><span><strong></strong><small></small></span>';
      offer.addEventListener('click', e => {
        e.stopPropagation();
        if (!window.hasPurchasedPlacement) onBuyPlacementClick();
      });
      offer.addEventListener('pointerdown', e => {
        e.stopPropagation();
        if (!window.hasPurchasedPlacement) return;
        e.preventDefault();
        onPurchasedBlockPreviewClick(e);
      });
      hand.append(offer);
    }
    syncEndBlock();
  }
  function syncEndBlock() {
    const offer = $('table-end-block');
    if (!offer) return;
    const bought = !!window.hasPurchasedPlacement;
    const coins = getSpendableCoinCount();
    offer.disabled = !bought && coins < 2;
    offer.classList.toggle('bought',bought);
    const title = bought ? 'Sleep naar het bord' : 'Koop bonusblok';
    const detail = bought ? 'Elke kleur' : offer.disabled ? coins+' / 2 munten' : '2 munten';
    if (offer.querySelector('strong').textContent !== title) offer.querySelector('strong').textContent = title;
    if (offer.querySelector('small').textContent !== detail) offer.querySelector('small').textContent = detail;
  }

  // Read the origin while the piece is still on the board, then find the
  // destination after the hand and bonus badges have been rebuilt.
  let gainIndex = 0;
  function showGain(cell,key,text,kind='bonus') {
    if (!enabled() || !app || !cell?.isConnected) return;
    const origin = cell.getBoundingClientRect();
    const order = gainIndex++;
    const color = colors.find(([k])=>k===key)?.[2] || '#ffdb83';
    requestAnimationFrame(()=>{
      gainIndex = 0;
      if (!cell.isConnected || !enabled()) return;
      const target = kind === 'points' ? $('table-score-'+key) :
        kind === 'replay' ? document.querySelector('#card-options .card-replay-copy:last-child') :
        document.querySelector('#bonus-inventory [data-bonus-key="'+key+'"]');
      const dest = target?.getBoundingClientRect();
      const token = document.createElement('div');
      token.className = 'table-gain';
      token.dataset.kind = kind;
      token.setAttribute('aria-hidden','true');
      token.style.setProperty('--gain-color',color);
      const mark = document.createElement('span');
      if (kind === 'points' || kind === 'replay') mark.textContent = kind === 'points' ? '★' : '↻';
      else for (const [value] of getBonusShape(key)) {
        const tile = document.createElement('i');
        if (value === 2) tile.className = 'optional';
        mark.append(tile);
      }
      token.append(mark,text);
      document.body.append(token);
      const clamp = (v,edge,pad=58)=>Math.max(pad,Math.min(v,edge-pad));
      const x = clamp(origin.left+origin.width/2,innerWidth,kind === 'replay' ? 85 : 46);
      const y = clamp(origin.top+origin.height/2,innerHeight);
      token.style.left = x+'px';
      token.style.top = y+'px';
      const dx = dest?.width ? dest.left+dest.width/2-x : 0;
      const dy = dest?.width ? dest.top+dest.height/2-y : -45;
      if (reducedMotion() || !token.animate) {
        token.style.top = clamp(y+(y<innerHeight/2 ? 1 : -1)*(42+order*46),innerHeight,26)+'px';
        setTimeout(()=>token.remove(),950);
        return;
      }
      const at = (tx,ty,scale)=>'translate(-50%,-50%) translate('+tx+'px,'+ty+'px) scale('+scale+')';
      const lift = y<100 ? 48 : -48;
      const fly = token.animate([
        {transform:at(0,0,.5),opacity:0},
        {transform:at(0,lift,1.08),opacity:1,offset:.18},
        {transform:at(0,lift,1),opacity:1,offset:.43},
        {transform:at(dx*.55,dy*.5+lift,.88),opacity:1,offset:.72},
        {transform:at(dx,dy,.45),opacity:0}
      ],{duration:900,delay:order*180,easing:'ease-in-out',fill:'both'});
      fly.oncancel = ()=>token.remove();
      fly.onfinish = ()=>{
        token.remove();
        if (target?.isConnected) target.animate([
          {boxShadow:'0 0 0 3px '+color,filter:'brightness(1.7)'},
          {boxShadow:'0 0 0 8px transparent',filter:'brightness(1)'}
        ],{duration:410,easing:'ease-out'});
      };
    });
  }
  function updateCardReward() {
    const hint = $('table-reward');
    const card = selectedPiece();
    const reward = card?.reward;
    if (!hint) return;
    if (!reward) { hint.hidden = true; return; }
    let rule = reward.rule, ready = false;
    if (reward.need && draft?.valid && draft.source === card) {
      const coins = reward.type === 'points';
      const count = draft.cells.filter(cell => {
        if (coins) return cell.classList.contains('gold-cell');
        const symbol = cell.querySelector('.symbol');
        return cell.dataset.bonusConsumed !== 'true' && cell.dataset.bonusUpgradeEvent !== 'true' &&
          symbol && !symbol.matches('.upgrade-shop-symbol,.mega-bonus-symbol') && getBonusKeyFromSymbol(symbol);
      }).length;
      ready = count >= reward.need;
      rule = (ready ? '✓ ' : '') + Math.min(count,reward.need) + '/' + reward.goal;
    }
    if (hint.hidden) hint.hidden = false;
    hint.classList.toggle('ready',ready);
    if (hint.firstChild.textContent !== rule) hint.firstChild.textContent = rule;
    if (hint.lastChild.textContent !== reward.result) hint.lastChild.textContent = reward.result;
  }
  function fitCards() {
    const sizes = [...document.querySelectorAll('#card-options .card-option')]
      .map(card => ({card,w:card.clientWidth,h:card.clientHeight}));
    sizes.forEach(({card,w,h}) => {
      if (!w || !h) return;
      const cols = Number(card.dataset.shapeCols) || 3, rows = Number(card.dataset.shapeRows) || 4;
      const insetX = tablet ? 12 : 24;
      let insetY = tablet ? 16 : 30;
      if (card.reward) {
        const full = w >= 107 && h >= 110;
        const compact = w >= 78 && h >= 72;
        const legend = full ? 'full' : compact ? 'compact' : 'tiny';
        if (card.dataset.legend !== legend) card.dataset.legend = legend;
        const label = card.querySelector('.reward-short');
        const narrow = w < (card.reward.type === 'bonus' ? 128 : 109);
        const text = narrow && card.reward.mini ? card.reward.mini : card.reward.short;
        if (label.textContent !== text) label.textContent = text;
        insetY = (full ? 48 : compact ? 28 : 23) + 2 * (rows-1);
      }
      const size = Math.max(card.reward ? 3 : tablet ? 6 : 7, Math.min(22, (w - insetX) / cols, (h - insetY) / rows));
      card.style.setProperty('--preview-cell', `${size}px`);
      const pattern = card.querySelector('.card-pattern');
      if (pattern) {
        pattern.style.gridTemplateColumns = `repeat(${cols}, ${size}px)`;
        pattern.style.gridTemplateRows = `repeat(${rows}, ${size}px)`;
      }
    });
  }
  // Fit each touch zone independently, keeping a readable minimum on large maps.
  function fitCellSize(key, zone, viewport, world) {
    const padding = getComputedStyle(viewport);
    const width = viewport.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight);
    const height = viewport.clientHeight - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom);
    const max = tablet && expanded && key !== 'blue' ? 56 : 36;
    const min = expanded ? 32 : world === 4 ? 27 : pair ? 26 : 22;
    if (tablet && (!viewport.clientWidth || !viewport.clientHeight)) return min;
    const size = fit => {
      // Only trade a few pixels for a complete map. If scrolling is still
      // needed, retain the larger targets. The long path and square board are fitted separately.
      const wholeMap = tablet && min === 22 && key !== 'blue' && fit >= 19;
      return Math.max(wholeMap ? 19 : min, Math.min(max, Math.floor(fit)));
    };
    if (key === 'red') {
      // The four root maps form two tracks in each direction, with a 14px gutter.
      const cols = [0,0], rows = [];
      const grids = [...zone.querySelectorAll(':scope > [data-subgrid]')]
        .filter(g => !g.hidden && g.style.display !== 'none' && g.dataset.cols && g.dataset.rows);
      grids.forEach((g,i) => {
        const row = Math.floor(i / 2);
        cols[i%2] = Math.max(cols[i%2], Number(g.dataset.cols));
        rows[row] = Math.max(rows[row] || 0, Number(g.dataset.rows));
      });
      if (!rows.length) return min;
      return size(Math.min((width-14)/(cols[0]+cols[1]),
        (height-14*(rows.length-1))/rows.reduce((sum,n) => sum+n,0)));
    }
    const grid = zone.querySelector('.grid');
    if (!grid) return min;
    if (key === 'green') {
      // Empty scaffolding around the branches does not need to fit on screen.
      const m = getZoneMetrics(zone);
      const fit = size(Math.min(width/(m.cols || 1), height/(m.rows || 1)));
      return world === 1 || tablet ? fit : Math.max(27, fit);
    }
    const cols = Number(grid.dataset.cols) || 10, rows = Number(grid.dataset.rows) || 10;
    if (tablet && key === 'purple') {
      // Keep every outer square inside the frame, including in Duo.
      const fit = Math.floor(Math.min((width+2)/cols,(height+2)/rows))-2;
      if (fit >= 20) return Math.min(max,fit);
      return Math.max(1,Math.min(19,Math.floor(Math.min((width+1)/cols,(height+1)/rows))-1));
    }
    if (tablet && key === 'blue' && !pair && !expanded && world !== 4) {
      return Math.max(14,Math.min(36,Math.floor((width+2)/cols)-2));
    }
    // Each regular track has a 2px gap except after the final cell. Blue
    // starts at the bottom of a long path, so only its width constrains it.
    return size(Math.min((width+2)/cols, key === 'blue' ? Infinity : (height+2)/rows) - 2);
  }
  function anchorGreenStart(zone) {
    if (!zone) return;
    const grid = zone.querySelector('#green-grid, .grid');
    if (!grid) return;
    const sx = Number(grid.dataset.startX), sy = Number(grid.dataset.startY);
    let start = null;
    if (Number.isFinite(sx) && Number.isFinite(sy)) {
      start = grid.querySelector(`.cell[data-x="${sx}"][data-y="${sy}"]`);
    }
    if (!start) start = grid.querySelector('.cell.bold-cell:not(.void-cell), .cell.root-cell:not(.void-cell)');
    if (!start || !zone.clientWidth || !zone.clientHeight) return;
    let centerX = (grid.offsetLeft || 0) + start.offsetLeft + start.offsetWidth / 2;
    let centerY = (grid.offsetTop || 0) + start.offsetTop + start.offsetHeight / 2;
    // A compact tree can be off-centre in its large, invisible scaffold.
    if (phone || tablet || (typeof currentLevel !== 'undefined' && currentLevel <= 10)) {
      const m = getZoneMetrics(zone);
      const size = start.offsetWidth;
      const margin = phone ? 0 : 12;
      if (m.cols * size <= zone.clientWidth - margin) centerX = grid.offsetLeft + (m.minX + m.maxX + 1) * size / 2;
      if (m.rows * size <= zone.clientHeight - margin) centerY = grid.offsetTop + (m.minY + m.maxY + 1) * size / 2;
    }
    if (document.body.dataset.w4Level === '4.1' && phone) {
      const key = grid.querySelector('.cell.key-cell');
      if (key) {
        const keyX = (grid.offsetLeft || 0) + key.offsetLeft + key.offsetWidth / 2;
        const keyY = (grid.offsetTop || 0) + key.offsetTop + key.offsetHeight / 2;
        if (Math.abs(keyX-centerX) < zone.clientWidth-80 && Math.abs(keyY-centerY) < zone.clientHeight-80) {
          centerX = (centerX+keyX)/2;
          centerY = (centerY+keyY)/2;
        }
      }
    }
    const maxLeft = Math.max(0, zone.scrollWidth - zone.clientWidth);
    const maxTop = Math.max(0, zone.scrollHeight - zone.clientHeight);
    zone.scrollLeft = Math.max(0, Math.min(maxLeft, centerX - zone.clientWidth / 2));
    zone.scrollTop = Math.max(0, Math.min(maxTop, centerY - zone.clientHeight / 2));
  }
  function anchorBlueStart(zone) {
    if (!zone) return;
    const grid = zone.querySelector('#blue-grid, .grid');
    if (!grid) return;
    const allCells = [...grid.querySelectorAll('.cell:not(.void-cell)')];
    if (!allCells.length) return;
    let bestY = -Infinity;
    for (const cell of allCells) {
      const y = Number(cell.dataset.y);
      if (Number.isFinite(y) && y > bestY) bestY = y;
    }
    const bottomRowCells = allCells.filter(c => Number(c.dataset.y) === bestY);
    const bottomBold = bottomRowCells.filter(c => c.classList.contains('bold-cell'));
    const anchorCells = bottomBold.length ? bottomBold : bottomRowCells;
    zone.scrollTop = zone.scrollHeight;
    const maxLeft = Math.max(0, zone.scrollWidth - zone.clientWidth);
    if (!maxLeft) return;
    if (tablet) {
      // A winding path may start at one edge. Centre the playable span of
      // the opening viewport, while keeping the starting cells reachable.
      const bounds = zone.getBoundingClientRect();
      const rows = allCells.map(c => c.getBoundingClientRect())
        .filter(r => r.bottom > bounds.top && r.top < bounds.bottom);
      if (rows.length) {
        const left = Math.min(...rows.map(r => r.left));
        const right = Math.max(...rows.map(r => r.right));
        const start = bottomRowCells.map(c => c.getBoundingClientRect());
        const min = Math.max(...start.map(r => r.right)) - bounds.right + 8;
        const max = Math.min(...start.map(r => r.left)) - bounds.left - 8;
        const center = (left + right - bounds.left - bounds.right) / 2;
        zone.scrollLeft += min <= max ? Math.max(min, Math.min(center,max)) : center;
      }
      return;
    }
    if (!anchorCells.length) {
      zone.scrollLeft = maxLeft > 0 ? Math.round(maxLeft / 2) : 0;
      return;
    }
    const centers = anchorCells.map(c => c.offsetLeft + c.offsetWidth / 2);
    const minC = Math.min(...centers);
    const maxC = Math.max(...centers);
    const desiredLeft = (phone ? grid.offsetLeft : 0) + ((minC + maxC) / 2) - (zone.clientWidth / 2);
    zone.scrollLeft = Math.max(0, Math.min(maxLeft, desiredLeft));
  }
  function citadelLayout(keys, subLevel) {
    // Keep long routes tall, with the other districts alternating around them.
    // Every named CSS area stays rectangular so no cells or hitboxes are clipped.
    const spine = ['blue','green'].find(key => keys.includes(key)) || keys[keys.length - 1];
    const districts = keys.filter(key => key !== spine);
    if (!spine || !districts.length) return null;
    const turn = (Math.max(1, Number(subLevel) || 1) - 1) % districts.length;
    const rest = districts.slice(turn).concat(districts.slice(0, turn));
    let rows, columns;
    if (keys.length === 3) {
      rows = [[rest[0],rest[0],spine],[rest[1],rest[1],spine]];
      columns = '1fr 1fr 1.25fr';
    } else if (keys.length === 4) {
      rows = [[rest[0],rest[0],spine],[rest[1],rest[2],spine]];
      columns = '1fr 1fr 1.1fr';
    } else if (keys.length === 5) {
      rows = [[rest[0],rest[0],spine,rest[1],rest[1]],
              [rest[2],rest[2],spine,rest[3],rest[3]]];
      columns = '1fr 1fr 1.5fr 1fr 1fr';
    } else return null;
    if (subLevel % 2 === 0) {
      rows = rows.map(row => row.slice().reverse());
      columns = columns.split(' ').reverse().join(' ');
    }
    return {areas:rows.map(row => '"' + row.join(' ') + '"').join(' '), columns};
  }
  function layout() {
    if (typeof getZoneMetrics !== 'function') return; // Game script loads after this module.
    if (!enabled()) { suspend(); return; }
    if (!app) create();
    app.hidden = false;
    const shortSide = Math.min(innerWidth, innerHeight);
    const longSide = Math.max(innerWidth, innerHeight);
    const compact = innerWidth <= 640 || shortSide < 600;
    const coarseTouch = ((typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 1));
    // A tablet with browser bars can still use the compact hand and a multi-zone board.
    tablet = coarseTouch && shortSide >= 500 && longSide >= 700 && longSide <= 1600;
    phone = compact && !tablet;
    document.body.classList.toggle('table-ui',true);
    document.body.classList.toggle('table-phone', phone);
    document.body.classList.toggle('table-tablet', tablet);
    document.body.classList.toggle('table-landscape', phone && innerWidth > innerHeight);
    document.body.classList.remove('desktop-portrait','desktop-landscape','touch-portrait','mobile-sidebar-layout','zoomed-in','board-loading','layout-reflow');
    const destinations = {board:'table-stage', 'objective-zone':'table-objective', scoreboard:tablet ? 'table-header' : 'table-status',
      'gold-zone':tablet ? 'table-header' : 'table-status', 'bonus-zone':'table-status', 'card-choice-zone':'table-hand', 'menu-toggle':'table-tools'};
    for (const [id, target] of Object.entries(destinations)) move($(id), $(target));
    let levelLabel = $('table-level');
    if (!levelLabel) {
      levelLabel = document.createElement('div'); levelLabel.id = 'table-level';
      $('table-objective').prepend(levelLabel);
    }
    if (typeof currentLevel !== 'undefined' && typeof getWorldAndSubLevel === 'function') {
      const info = getWorldAndSubLevel(currentLevel);
      const text = currentLevel === 0 ? 'Oefenronde' : `Wereld ${info.world} · Level ${info.world}.${info.subLevel}`;
      if (levelLabel.textContent !== text) levelLabel.textContent = text;
    }
    move($('world4-phase-bar'), $('table-world'));
    move($('world4-citadel-core-badge'), $('table-stage'));
    move($('card-action-buttons'), $('card-controls'));
    const padHost = $(tablet ? 'card-controls' : 'card-action-buttons');
    if (dragPads.parentElement !== padHost) padHost.append(dragPads);
    move($('controls'), document.body);
    for (const {zone, frame} of frames.values()) if (zone.parentNode !== frame) move(zone, frame);
    const visible = [...frames.entries()].filter(([,x]) => x.zone.style.display !== 'none');
    if (!visible.some(([k]) => k === focused)) focused = visible[0]?.[0] || 'purple';
    if ($('board').dataset.visibleZones !== String(visible.length)) $('board').dataset.visibleZones = String(visible.length);
    setStyleIfChanged($('board').style, '--table-active-areas', `"${visible.map(([key]) => key).join(' ')}"`);
    const worldInfo = typeof currentLevel !== 'undefined' && typeof getWorldAndSubLevel === 'function'
      ? getWorldAndSubLevel(currentLevel) : null;
    const citadel = worldInfo?.world === 4 ? citadelLayout(visible.map(([key]) => key), worldInfo.subLevel) : null;
    $('board').toggleAttribute('data-table-citadel', !!citadel);
    if (citadel) {
      setStyleIfChanged($('board').style, '--citadel-areas', citadel.areas);
      setStyleIfChanged($('board').style, '--citadel-columns', citadel.columns);
    } else {
      $('board').style.removeProperty('--citadel-areas');
      $('board').style.removeProperty('--citadel-columns');
    }
    updateViewControls(visible);
    // Resolve tab visibility before measuring the available play area.
    for (const [key, {zone, frame, tab, info}] of frames) {
      // Keep info accessible while touch players pan the underlying grid.
      for (const node of info) move(node,(tablet || phone) ? frame : zone);
      const isHidden = zone.style.display === 'none' || (phone && key !== focused) ||
        (!!expanded && key !== expanded) || (!!pair && !pair.includes(key));
      const display = isHidden ? 'none' : (phone ? 'block' : '');
      if (frame.hidden !== isHidden) frame.hidden = isHidden;
      if (frame.style.display !== display) frame.style.display = display;
      if (phone && !isHidden) {
        frame.style.width = '100%';
        frame.style.minWidth = '0';
      } else {
        frame.style.removeProperty('width');
        frame.style.removeProperty('min-width');
      }
      if (tab.hidden !== (zone.style.display === 'none')) tab.hidden = zone.style.display === 'none';
      const pressed = tablet ? (picking || pair || [expanded]).includes(key) : key === focused;
      if (tab.getAttribute('aria-pressed') !== String(pressed)) tab.setAttribute('aria-pressed', String(pressed));
    }
    if (tablet) {
      const cols = Number($('blue-grid')?.dataset.cols) || 10;
      // Balance the square board against the full-height path. Reserve
      // enough room for the larger purple maps without squeezing green.
      const purpleCols = Number($('purple-grid')?.dataset.cols) || 9;
      setStyleIfChanged($('board').style, '--blue-track', (cols * 21 + 16) + 'px');
      setStyleIfChanged($('board').style, '--purple-track', (purpleCols * 19 + 17) + 'px');
    }
    const reference = frames.get('purple');
    const referenceGrid = reference.zone.querySelector('.grid');
    const viewport = reference.zone.clientWidth ? reference.zone : frames.get(focused).zone;
    const cols = Number(referenceGrid?.dataset.cols) || 10;
    const rows = Number(referenceGrid?.dataset.rows) || 10;
    const minimum = citadel ? 25 : 14;
    let cell = Math.floor(Math.max(minimum, Math.min(34,
      (viewport.clientWidth - 28) / cols - 2, (viewport.clientHeight - 50) / rows - 2)));
    // In the introductory world, fit the visible rectangular grids together
    // when possible. Keep a readable minimum and retain pan for larger maps.
    if (worldInfo?.world === 1 && !phone && !tablet) {
      for (const [, item] of visible) {
        const z = item.zone;
        if (!z.clientWidth || !z.clientHeight) continue;
        const grids = [...item.zone.querySelectorAll('.grid')];
        if (grids.length !== 1) continue;
        if (grids[0].querySelector('.root-cell')) {
          const m = getZoneMetrics(item.zone);
          if (m.cols && m.rows) {
            const fit = Math.floor(Math.min((z.clientWidth - 28) / m.cols, (z.clientHeight - 52) / m.rows));
            cell = Math.min(cell, Math.max(minimum, fit));
          }
          continue;
        }
        const g = grids[0];
        const c = Number(g.dataset.cols), r = Number(g.dataset.rows);
        if (!(c > 0 && r > 0)) continue;
        const fit = Math.floor(Math.min((z.clientWidth - 28 - (c-1)*2)/c,
          (z.clientHeight - 50 - (r-1)*2)/r));
        cell = Math.min(cell, Math.max(minimum, fit));
      }
    }
    const sizes = new Map();
    for (const [key, {zone}] of frames) {
      sizes.set(key, tablet ? fitCellSize(key, zone, zone, worldInfo?.world)
        : phone ? fitCellSize(key, zone, viewport, worldInfo?.world) : cell);
    }
    setStyleIfChanged(document.body.style, '--table-cell-size', sizes.get(focused) + 'px');
    const menuButton = $('menu-toggle').getBoundingClientRect();
    $('controls').style.setProperty('--table-menu-top', `${menuButton.bottom + 8}px`);
    $('controls').style.setProperty('--table-menu-right', `${Math.max(8, innerWidth - menuButton.right)}px`);
    for (const [key, item] of frames) {
      const {zone} = item;
      if (previousView && item.frame.hidden) continue;
      const cell = sizes.get(key);
      const cellSize = cell + 'px';
      setStyleIfChanged(zone.style, '--cell-size', cellSize);
      setStyleIfChanged(zone.style, '--table-cell-size', cellSize);
      setStyleIfChanged(zone.style, '--board-grid-gap', tablet && key === 'purple' && cell < 20 ? '1px' : '2px');
      const generation = zone.querySelector('.cell');
      // CSS sizes all tiles from the zone variable. Only absolute grids
      // need explicit dimensions to reserve space for scrolling.
      if (generation && (item.needsSizing || item.sizedGeneration !== generation || item.sizedCellSize !== cellSize)) {
        if (item.sizedGeneration !== generation && !item.frame.hidden && !reducedMotion()) {
          zone.animate?.([{opacity:.55},{opacity:1}],{duration:160,easing:'ease-out'});
        }
        // Root grids are absolutely positioned; preserve their original logical coordinates.
        zone.querySelectorAll('.grid, [data-subgrid]').forEach(g => {
          if (g.querySelector('.root-cell')) {
            const cells = [...g.querySelectorAll('.cell')];
            const maxX = Math.max(0, ...cells.map(c => Number(c.dataset.x) || 0));
            const maxY = Math.max(0, ...cells.map(c => Number(c.dataset.y) || 0));
            g.style.width = `${(maxX + 1) * Math.floor(cell)}px`;
            g.style.height = `${(maxY + 1) * Math.floor(cell)}px`;
          }
        });
        item.sizedGeneration = generation;
        item.sizedCellSize = cellSize;
        item.needsSizing = false;
      }
      // Re-anchor on a new map or phone geometry, never just for a tab or score change.
      const geometry = [zone.clientWidth, zone.clientHeight, cellSize].join('/');
      if (generation && zone.clientWidth && (item.generation !== generation ||
          ((phone || tablet) && item.anchorGeometry !== geometry) ||
          (key === 'green' && worldInfo?.world === 1 && item.anchorSize !== cellSize))) {
        item.anchorGeometry = geometry;
        item.anchorSize = cellSize;
        item.generation = generation;
        if (key === 'green') {
          anchorGreenStart(zone);
        } else if (key === 'blue') {
          anchorBlueStart(zone);
        } else if ((phone || tablet) && key === 'yellow' && worldInfo?.world === 1) {
          // The introductory staircase starts in the lower left.
          zone.scrollTop = zone.scrollHeight;
          zone.scrollLeft = 0;
        }
      }
      item.bounds = null;
      updateEdges(key);
    }
    if (padState) {
      if (tablet || phone) measureDragPads();
      else resetDragPads();
    }
    if (draft && !currentDraft()) clearDraft();
    positionLoosePiece();
    fitCards();
    updateCardReward();
    updateCancel();
    if (typeof invalidateLayoutCache === 'function') invalidateLayoutCache();
  }
  function updateCancel() {
    $('table-cancel').disabled = !(document.querySelector('#card-options .selected') ||
      (typeof activeBonusPlacement !== 'undefined' && activeBonusPlacement) ||
      (typeof draggedBlock !== 'undefined' && draggedBlock));
  }
  function zoneForColor(color) {
    const name = typeof color === 'object' ? color?.name : color;
    return [...frames.values()].find(x => x.zone.dataset.color === name)?.zone || frames.get(focused)?.zone;
  }
  function cellSize(root) {
    const node = typeof root === 'string' ? document.querySelector(root) : root;
    const zone = node?.closest?.('.table-zone-frame')?.querySelector(':scope > .zone') || node || frames.get(focused)?.zone;
    return parseFloat(zone && getComputedStyle(zone).getPropertyValue('--cell-size')) || 26;
  }
  window.LocusTable = {
    enabled, layout, schedule, focus, suspend, zoomForDrag, restoreDragView, showEndBlock, syncEndBlock, showGain, fitCards, addCardReward, zoneForColor, cellSize, selectedPiece,
    parkPiece, clearDraft, dragPreview, finishPreview, trackDragPads, dragPadPosition, resetDragPads, releaseDragPads
  };
  addEventListener('resize', schedule);
  document.addEventListener('DOMContentLoaded', schedule);
})();
