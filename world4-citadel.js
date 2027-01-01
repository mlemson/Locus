/* LOCUS — World 4: The Citadel
   Scoped progression, stars, ruins and boss presentation for levels 31–40 only.
   Worlds 1–3 are intentionally untouched. */
(() => {
  'use strict';

  const COLOR_LABEL = { geel:'Geel', rood:'Rood', groen:'Groen', paars:'Paars', blauw:'Blauw' };
  const SCORE_KEY = { geel:'yellow', rood:'red', groen:'green', paars:'purple', blauw:'blue' };
  const ALL_COLORS = ['geel','groen','blauw','paars','rood'];
  const STAR_STORE_KEY = 'locusWorld4StarsV1';

  const LEVELS = {
    31: {
      id:'4.1', title:'De oefenpoort', mood:'gate', startColors:['groen','blauw','paars'], scoreTarget:100,
      doors:[
        { id:'w4:31:gate:blue', zone:'blauw', keyColor:'blauw', keyZone:'groen', doorAnchor:[.66,.43], keyAnchor:[.22,.48], lockRegions:1 }
      ],
      primaryText:'Begin op de startcel in groen, bereik de sleutel en bedek daarna de poort in blauw. Scoor 100 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'Open de poort + 100 punten' },
        { type:'noBonus', label:'Geen bonussen', detail:'Gebruik geen bonusblokken' },
        { type:'maxActive', value:38, label:'Compact', detail:'Maximaal 38 bezette vakjes' }
      ],
      phases:[
        { type:'key', color:'blauw', label:'Sleutel in groen' },
        { type:'door', doorId:'w4:31:gate:blue', label:'Poort in blauw' },
        { type:'score', value:100, label:'100 punten' }
      ]
    },
    32: {
      id:'4.2', title:'Achter de poort', mood:'gate', startColors:['geel','groen','blauw'], scoreTarget:150,
      doors:[
        { id:'w4:32:gate:blue', zone:'blauw', keyColor:'blauw', keyZone:'geel', doorAnchor:[.62,.48], keyAnchor:[.28,.35], lockRegions:1 }
      ],
      primaryText:'Open het afgesloten gebied en scoor 150 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'Open de poort + 150 punten' },
        { type:'precision', min:150, max:190, label:'Precisiewerk', detail:'Eindig tussen 150–190 punten' },
        { type:'maxActive', value:40, label:'Zuinig bouwen', detail:'Maximaal 40 bezette vakjes' }
      ],
      phases:[
        { type:'key', color:'blauw', label:'Vind de sleutel' },
        { type:'door', doorId:'w4:32:gate:blue', label:'Open het gebied' },
        { type:'score', value:150, label:'150 punten' }
      ]
    },
    33: {
      id:'4.3', title:'Twee sloten', mood:'gate', startColors:['paars','groen','rood'], scoreTarget:165,
      doors:[
        { id:'w4:33:gate:green', zone:'groen', keyColor:'groen', keyZone:'paars', doorAnchor:[.62,.34], keyAnchor:[.20,.56], lockRegions:1 },
        { id:'w4:33:gate:red', zone:'rood', keyColor:'rood', keyZone:'groen', doorAnchor:[.66,.56], keyAnchor:[.30,.68], lockRegions:1 }
      ],
      primaryText:'Open beide poorten en scoor 165 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'Open 2 poorten + 165 punten' },
        { type:'noLarge', label:'Kleine middelen', detail:'Gebruik geen grote kaart' },
        { type:'maxActive', value:48, label:'Compact', detail:'Maximaal 48 bezette vakjes' }
      ],
      phases:[
        { type:'door', doorId:'w4:33:gate:green', label:'Groene poort' },
        { type:'door', doorId:'w4:33:gate:red', label:'Rode poort' },
        { type:'score', value:165, label:'165 punten' }
      ]
    },
    34: {
      id:'4.4', title:'De ketting', mood:'chain', startColors:['groen','blauw','rood'], scoreTarget:180,
      doors:[
        { id:'w4:34:gate:blue', zone:'blauw', keyColor:'blauw', keyZone:'groen', doorAnchor:[.60,.40], keyAnchor:[.18,.54], lockRegions:1 },
        { id:'w4:34:gate:red', zone:'rood', keyColor:'rood', keyBehind:'w4:34:gate:blue', doorAnchor:[.66,.58], lockRegions:1 }
      ],
      primaryText:'Vind 2 sleutels, open 2 deuren en scoor 180 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'2 poorten + 180 punten' },
        { type:'noBonus', label:'Geen bonussen', detail:'Gebruik geen bonusblokken' },
        { type:'doorsByTurn', value:10, label:'Snel gekraakt', detail:'Open beide poorten uiterlijk in beurt 10' }
      ],
      phases:[
        { type:'key', color:'blauw', label:'Sleutel 1' },
        { type:'door', doorId:'w4:34:gate:blue', label:'Poort 1' },
        { type:'key', color:'rood', label:'Sleutel 2' },
        { type:'door', doorId:'w4:34:gate:red', label:'Poort 2' }
      ]
    },
    35: {
      id:'4.5', title:'Nauwe doorgang', mood:'narrow', startColors:['geel','paars','rood'], scoreTarget:195,
      doors:[
        { id:'w4:35:gate:purple', zone:'paars', keyColor:'paars', keyZone:'geel', doorAnchor:[.64,.36], keyAnchor:[.24,.64], lockRegions:1 },
        { id:'w4:35:gate:red', zone:'rood', keyColor:'rood', keyBehind:'w4:35:gate:purple', doorAnchor:[.62,.62], lockRegions:1 }
      ],
      primaryText:'Open de nauwe route en scoor 195 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'Open 2 poorten + 195 punten' },
        { type:'maxActive', value:44, label:'Efficiënt', detail:'Maximaal 44 bezette vakjes' },
        { type:'precision', min:195, max:225, label:'Precisiewerk', detail:'Eindig tussen 195–225 punten' }
      ],
      phases:[
        { type:'door', doorId:'w4:35:gate:purple', label:'Buitenpoort' },
        { type:'door', doorId:'w4:35:gate:red', label:'Binnenpoort' },
        { type:'score', value:195, label:'195 punten' }
      ]
    },
    36: {
      id:'4.6', title:'Verzegelde gebieden', mood:'sealed', startColors:['groen','blauw','paars'], scoreTarget:210,
      doors:[
        { id:'w4:36:gate:green', zone:'groen', keyColor:'groen', keyZone:'paars', doorAnchor:[.66,.30], keyAnchor:[.18,.60], lockRegions:2 },
        { id:'w4:36:gate:blue', zone:'blauw', keyColor:'blauw', keyBehind:'w4:36:gate:green', doorAnchor:[.62,.48], lockRegions:2 },
        { id:'w4:36:gate:purple', zone:'paars', keyColor:'paars', keyBehind:'w4:36:gate:blue', doorAnchor:[.68,.64], lockRegions:2 }
      ],
      primaryText:'Open de drie verzegelde gebieden en scoor 210 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'3 poorten + 210 punten' },
        { type:'maxBonuses', value:2, label:'Spaarzaam', detail:'Gebruik maximaal 2 bonussen' },
        { type:'noGolden', label:'Zonder goud', detail:'Gebruik geen gouden kaart' }
      ],
      phases:[
        { type:'door', doorId:'w4:36:gate:green', label:'Zegel I' },
        { type:'door', doorId:'w4:36:gate:blue', label:'Zegel II' },
        { type:'door', doorId:'w4:36:gate:purple', label:'Zegel III' }
      ]
    },
    37: {
      id:'4.7', title:'De ruïne', mood:'ruin', startColors:['groen','geel','paars'], scoreTarget:220,
      doors:[
        { id:'w4:37:gate:yellow', zone:'geel', keyColor:'geel', keyZone:'groen', doorAnchor:[.72,.48], keyAnchor:[.20,.52], lockRegions:1 },
        { id:'w4:37:gate:purple', zone:'paars', keyColor:'paars', keyBehind:'w4:37:gate:yellow', doorAnchor:[.64,.60], lockRegions:1 }
      ],
      ruin:{ zone:'geel', pattern:[
        '..###..', '.##X##.', '##XXX##', '.##X##.', '..###..'
      ]},
      primaryText:'Herstel de ruïne, open de poort en scoor 220 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'Herstel de ruïne + 220 punten' },
        { type:'noBonus', label:'Geen bonussen', detail:'Gebruik geen bonusblokken' },
        { type:'maxActive', value:52, label:'Restaurateur', detail:'Maximaal 52 bezette vakjes' }
      ],
      phases:[
        { type:'door', doorId:'w4:37:gate:yellow', label:'Ruïnepoort' },
        { type:'ruin', label:'Herstel de ruïne' },
        { type:'door', doorId:'w4:37:gate:purple', label:'Binnenpoort' },
        { type:'score', value:220, label:'220 punten' }
      ]
    },
    38: {
      id:'4.8', title:'Verborgen wijk', mood:'reveal', startColors:['groen','blauw','paars'], scoreTarget:240,
      doors:[
        { id:'w4:38:gate:green', zone:'groen', keyColor:'groen', keyZone:'paars', doorAnchor:[.65,.34], keyAnchor:[.22,.62], lockRegions:2 },
        { id:'w4:38:gate:blue', zone:'blauw', keyColor:'blauw', keyBehind:'w4:38:gate:green', doorAnchor:[.66,.56], lockRegions:2, revealOnOpen:['rood'] }
      ],
      primaryText:'Ontgrendel de verborgen rode wijk en scoor 240 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'Ontdek rood + 240 punten' },
        { type:'precision', min:240, max:285, label:'Precisiewerk', detail:'Eindig tussen 240–285 punten' },
        { type:'noLarge', label:'Licht reizen', detail:'Gebruik geen grote kaart' }
      ],
      phases:[
        { type:'door', doorId:'w4:38:gate:green', label:'Eerste doorgang' },
        { type:'door', doorId:'w4:38:gate:blue', label:'Verborgen wijk' },
        { type:'colorVisible', color:'rood', label:'Rood ontdekt' },
        { type:'score', value:240, label:'240 punten' }
      ]
    },
    39: {
      id:'4.9', title:'Voorpoort van de Citadel', mood:'citadel', startColors:['geel','rood','paars'], scoreTarget:280,
      doors:[
        { id:'w4:39:gate:yellow', zone:'geel', keyColor:'geel', keyZone:'paars', doorAnchor:[.66,.34], keyAnchor:[.18,.64], lockRegions:2, revealOnOpen:['groen'] },
        { id:'w4:39:gate:red', zone:'rood', keyColor:'rood', keyBehind:'w4:39:gate:yellow', doorAnchor:[.68,.50], lockRegions:2, revealOnOpen:['blauw'] },
        { id:'w4:39:gate:blue', zone:'blauw', keyColor:'blauw', keyBehind:'w4:39:gate:red', doorAnchor:[.62,.64], lockRegions:2 }
      ],
      primaryText:'Open de drie voorpoorten en scoor 280 punten.',
      stars:[
        { type:'primary', label:'Hoofddoel', detail:'3 poorten + 280 punten' },
        { type:'maxBonuses', value:2, label:'Voorraad bewaren', detail:'Gebruik maximaal 2 bonussen' },
        { type:'finalCard', label:'Laatste zet telt', detail:'Haal het hoofddoel met je laatste kaart' }
      ],
      phases:[
        { type:'door', doorId:'w4:39:gate:yellow', label:'Poort I' },
        { type:'door', doorId:'w4:39:gate:red', label:'Poort II' },
        { type:'door', doorId:'w4:39:gate:blue', label:'Poort III' },
        { type:'score', value:280, label:'Voorpoort voltooid' }
      ]
    },
    40: {
      id:'4.10', title:'De Citadel', mood:'boss', boss:true, startColors:['groen','rood','paars'], scoreTarget:350,
      doors:[
        { id:'w4:40:gate:green', zone:'groen', keyColor:'groen', keyZone:'rood', doorAnchor:[.66,.38], keyAnchor:[.18,.58], lockRegions:2, revealOnOpen:['blauw'] },
        { id:'w4:40:gate:red', zone:'rood', keyColor:'rood', keyBehind:'w4:40:gate:green', doorAnchor:[.64,.55], lockRegions:2 },
        { id:'w4:40:gate:blue', zone:'blauw', keyColor:'blauw', keyBehind:'w4:40:gate:red', doorAnchor:[.66,.64], lockRegions:2, revealOnOpen:['geel'] }
      ],
      core:{ zone:'geel' },
      primaryText:'Open de 3 poorten, activeer de citadelkern en scoor 350 punten.',
      stars:[
        { type:'primary', label:'Bereik de citadelkern', detail:'3 poorten + kern + 350 punten' },
        { type:'maxBonuses', value:2, label:'Beheerst', detail:'Gebruik maximaal 2 bonussen' },
        { type:'maxActive', value:85, label:'Precisie', detail:'Maximaal 85 bezette vakjes' }
      ],
      phases:[
        { type:'door', doorId:'w4:40:gate:green', label:'Groene poort' },
        { type:'door', doorId:'w4:40:gate:red', label:'Rode poort' },
        { type:'door', doorId:'w4:40:gate:blue', label:'Blauwe poort' },
        { type:'core', label:'Citadelkern' }
      ]
    }
  };

  const freshStats = () => ({
    cardsPlayed:0,
    bonusesUsed:0,
    largeCardsUsed:0,
    goldenCardsUsed:0,
    doorsOpened:[],
    doorOpenTurns:{},
    keysUsed:[],
    primaryCompletedOnCard:null,
    primaryWasComplete:false
  });

  let runtime = {
    level:null,
    phase:0,
    stats:freshStats(),
    lastScores:null,
    lockedCardReserve:[],
    restoring:false,
    built:false
  };

  function clone(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (_) { return value; }
  }

  function currentLevelNumber() {
    try { return Number(currentLevel) || 0; } catch (_) { return 0; }
  }
  function isWorld4(level = currentLevelNumber()) { return level >= 31 && level <= 40; }
  function getLevelConfig(level = currentLevelNumber()) { return LEVELS[Number(level)] || null; }
  function getRuntime() { return runtime; }

  function resetRuntime(level = currentLevelNumber()) {
    runtime = { level:Number(level)||0, phase:0, stats:freshStats(), lastScores:null, lockedCardReserve:[], restoring:false, built:false };
    return runtime;
  }

  function getScoresFallback() {
    try {
      if (typeof latestScoreSnapshot !== 'undefined' && latestScoreSnapshot) return latestScoreSnapshot;
    } catch (_) {}
    const read = id => Number(document.getElementById(id)?.textContent || 0) || 0;
    const yellow = read('yellow-score'), red = read('red-score'), green = read('green-score'), purple = read('purple-score'), blue = read('blue-score');
    return { yellow, red, green, purple, blue, bonus:0, total:yellow+red+green+purple+blue };
  }

  function activeCellCount() {
    if (!isWorld4()) return 0;
    try {
      return document.querySelectorAll('#yellow-zone .cell.active:not(.void-cell),#green-zone .cell.active:not(.void-cell),#blue-zone .cell.active:not(.void-cell),#purple-zone .cell.active:not(.void-cell),#red-zone .cell.active:not(.void-cell)').length;
    } catch (_) { return 0; }
  }

  function scoreTotal(scores = runtime.lastScores || getScoresFallback()) {
    const cfg = getLevelConfig();
    if (!cfg) return Number(scores?.total || 0);
    const visible = allowedColors();
    let total = 0;
    for (const c of visible) total += Number(scores?.[SCORE_KEY[c]] || 0);
    return total;
  }

  function allowedColors() {
    try {
      if (Array.isArray(world4AllowedColors) && world4AllowedColors.length) return world4AllowedColors.slice();
    } catch (_) {}
    const cfg = getLevelConfig();
    return cfg ? cfg.startColors.slice() : [];
  }

  function isDoorOpen(id) {
    try { return typeof isWorld4DoorOpen === 'function' && isWorld4DoorOpen(id); } catch (_) { return false; }
  }
  function isKeyUsed(color) {
    try { return typeof isWorld4ColorUnlocked === 'function' && isWorld4ColorUnlocked(color); } catch (_) { return false; }
  }
  function isColorVisible(color) { return allowedColors().includes(String(color||'').toLowerCase()); }

  function ruinComplete() {
    const cfg = getLevelConfig();
    if (!cfg?.ruin) return true;
    const required = [...document.querySelectorAll('.cell.w4-ruin-required')];
    const forbidden = [...document.querySelectorAll('.cell.w4-ruin-forbidden')];
    return required.length > 0 && required.every(c => c.classList.contains('active')) && forbidden.every(c => !c.classList.contains('active'));
  }

  function coreComplete() {
    const cfg = getLevelConfig();
    if (!cfg?.core) return true;
    const core = document.querySelector('.cell.w4-citadel-core');
    return !!(core && core.classList.contains('active'));
  }

  function requiredDoorsOpen(cfg = getLevelConfig()) {
    if (!cfg) return false;
    return (cfg.doors || []).every(d => isDoorOpen(d.id));
  }

  function isPrimaryComplete(level = currentLevelNumber(), scores = runtime.lastScores || getScoresFallback()) {
    const cfg = getLevelConfig(level);
    if (!cfg) return false;
    const totalOk = scoreTotal(scores) >= Number(cfg.scoreTarget || 0);
    const doorsOk = requiredDoorsOpen(cfg);
    const ruinOk = cfg.ruin ? ruinComplete() : true;
    const coreOk = cfg.core ? coreComplete() : true;
    return totalOk && doorsOk && ruinOk && coreOk;
  }

  function primaryProgressText(level = currentLevelNumber(), scores = runtime.lastScores || getScoresFallback()) {
    const cfg = getLevelConfig(level);
    if (!cfg) return '';
    const open = (cfg.doors || []).filter(d => isDoorOpen(d.id)).length;
    const bits = [];
    if (cfg.doors?.length) bits.push(`${open}/${cfg.doors.length} poorten`);
    if (cfg.ruin) {
      const cells = document.querySelectorAll('.cell.w4-ruin-required');
      bits.push(`Ruïne ${[...cells].filter(c => c.classList.contains('active')).length}/${cells.length}`);
    }
    if (cfg.core) bits.push(coreComplete() ? 'kern ✓' : 'kern');
    bits.push(`${scoreTotal(scores)}/${cfg.scoreTarget} p`);
    return bits.join(' · ');
  }

  function phaseComplete(phase, scores = runtime.lastScores || getScoresFallback()) {
    if (!phase) return false;
    switch (phase.type) {
      case 'key': return isKeyUsed(phase.color);
      case 'door': return isDoorOpen(phase.doorId);
      case 'ruin': return ruinComplete();
      case 'core': return coreComplete();
      case 'colorVisible': return isColorVisible(phase.color);
      case 'score': return scoreTotal(scores) >= Number(phase.value || 0);
      default: return false;
    }
  }

  function recalcPhase() {
    const cfg = getLevelConfig();
    if (!cfg) return 0;
    let p = 0;
    const phases = cfg.phases || [];
    while (p < phases.length && phaseComplete(phases[p])) p += 1;
    runtime.phase = p;
    return p;
  }

  // The HUD, round summary and saved stars all evaluate the same counters.
  function evaluateStar(star, scores, atRoundEnd) {
    const stats = runtime.stats;
    const cfg = getLevelConfig();
    const result = (met, state, short, progress) => ({
      earned:met, state:atRoundEnd ? (met ? 'complete' : 'missed') : state, short, progress
    });
    const limit = (used, max, unit, compact) => {
      const ok = used <= max;
      const count = max ? `${used}/${max}` : String(used);
      return result(ok, ok ? 'on-track' : 'missed', `${count} ${compact}`,
        `${unit} · ${count}` + (ok || !max ? '' : ` · ${used-max} te veel`));
    };
    switch (star.type) {
      case 'primary': {
        const done = isPrimaryComplete(currentLevelNumber(), scores);
        return result(done, done ? 'complete' : 'open', `${scoreTotal(scores)}/${cfg.scoreTarget}`, primaryProgressText(currentLevelNumber(), scores));
      }
      case 'noBonus':
      case 'maxBonuses': return limit(stats.bonusesUsed, star.value || 0, 'Bonussen gebruikt', 'bonus');
      case 'maxActive': return limit(activeCellCount(), star.value, 'Vakjes bezet', 'vak');
      case 'noLarge': return limit(stats.largeCardsUsed, 0, 'Grote kaarten', 'groot');
      case 'noGolden': return limit(stats.goldenCardsUsed, 0, 'Gouden kaarten', 'goud');
      case 'precision': {
        const total = scoreTotal(scores);
        const low = total < star.min;
        const high = total > star.max;
        const delta = low ? `nog ${star.min-total} nodig` : high ? `${total-star.max} te hoog` : 'binnen de marge';
        return result(!low && !high, low ? 'open' : high ? 'high' : 'on-track',
          `${star.min}–${star.max}`, `${total} punten · ${delta}`);
      }
      case 'doorsByTurn': {
        const turn = Math.max(1, Number(turnCount) || 1);
        const count = cfg.doors.filter(d => {
          const opened = stats.doorOpenTurns?.[d.id];
          return opened != null && opened <= star.value;
        }).length;
        const done = count === cfg.doors.length;
        const doors = `${count}/${cfg.doors.length}`;
        return result(done, done ? 'complete' : turn > star.value ? 'missed' : 'open',
          done ? `${doors} open` : `Beurt ${turn}/${star.value}`,
          `${doors} poorten op tijd · beurt ${turn}`);
      }
      case 'finalCard': {
        const card = stats.primaryCompletedOnCard;
        const last = stats.cardsPlayed;
        const done = card != null && card === last && isPrimaryComplete(currentLevelNumber(), scores);
        const missed = card != null && card < last;
        const progress = card != null ? `Doel op kaart ${card} · laatste kaart ${last}`
          : stats.primaryWasComplete ? 'Doel zonder kaart bereikt' : `Kaarten gespeeld · ${last}`;
        return result(done, done ? 'on-track' : missed ? 'missed' : stats.primaryWasComplete ? 'off-track' : 'open',
          done && !atRoundEnd ? 'Rond af' : `Kaart ${last}`, progress);
      }
    }
    throw new Error(`Onbekend sterdoel: ${star.type}`);
  }

  function getStarResults(scores = runtime.lastScores || getScoresFallback(), atRoundEnd = false) {
    return (getLevelConfig()?.stars || []).map((star, index) => ({
      ...star, index, ...evaluateStar(star, scores, atRoundEnd)
    }));
  }

  const stripLabels = {
    primary:'Hoofddoel', noBonus:'Bonusvrij', maxBonuses:'Bonussen', maxActive:'Bezet',
    noGolden:'Zonder goud', noLarge:'Kleine inzet', precision:'Eindscore', doorsByTurn:'Op tijd', finalCard:'Laatste zet'
  };
  const goalStates = {
    open:['☆','Nog open'], complete:['★','Gehaald'], 'on-track':['✓','Op koers'],
    high:['!','Te hoog'], 'off-track':['!','Nu geen ster'], missed:['×','Niet meer haalbaar']
  };

  function showGoals() {
    const cfg = getLevelConfig();
    if (!cfg) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'w4-goals';
    dialog.setAttribute('aria-labelledby','w4-goals-title');
    dialog.innerHTML = `<form method="dialog"><button aria-label="Sluiten">×</button></form>
      <small>WERELD 4 · LEVEL ${cfg.id}</small><h2 id="w4-goals-title">${escapeHtml(cfg.title)}</h2>
      ${getStarResults().map(s => {
        const [icon, status] = goalStates[s.state];
        const description = s.type === 'primary' ? cfg.primaryText : s.detail + '.';
        return `<section class="is-${s.state}"><header><b aria-hidden="true">${icon}</b>${escapeHtml(s.label)}</header>
          <p>${escapeHtml(description)}</p><strong>${escapeHtml(s.progress)}</strong><small>${status}</small></section>`;
      }).join('')}
      <footer>Je krijgt je sterren bij het afronden van het hoofddoel.</footer>`;
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
    });
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  function getSavedStars() {
    try { return JSON.parse(localStorage.getItem(STAR_STORE_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function commitStars(scores = runtime.lastScores || getScoresFallback()) {
    const cfg = getLevelConfig();
    if (!cfg || !isPrimaryComplete(currentLevelNumber(), scores)) return 0;
    const count = getStarResults(scores, true).filter(x => x.earned).length;
    try {
      const saved = getSavedStars();
      const key = String(currentLevelNumber());
      saved[key] = Math.max(Number(saved[key] || 0), count);
      localStorage.setItem(STAR_STORE_KEY, JSON.stringify(saved));
    } catch (_) {}
    return count;
  }

  function ensureHud() {
    if (!isWorld4()) return null;
    const zone = document.getElementById('objective-zone');
    if (!zone) return null;
    let strip = document.getElementById('world4-star-strip');
    if (!strip) {
      strip = document.createElement('button');
      strip.type = 'button';
      strip.setAttribute('aria-haspopup','dialog');
      strip.addEventListener('click', showGoals);
      strip.id = 'world4-star-strip';
      strip.setAttribute('aria-label','Sterdoelen voor Wereld 4');
      zone.appendChild(strip);
    }
    return strip;
  }

  function ensurePhaseBar() {
    if (!isWorld4()) return null;
    let host = document.getElementById('table-world') || document.getElementById('board')?.parentElement;
    if (!host) return null;
    let bar = document.getElementById('world4-phase-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'world4-phase-bar';
      host.appendChild(bar);
    }
    return bar;
  }

  function renderHud(scores = runtime.lastScores || getScoresFallback()) {
    if (!isWorld4()) {
      document.getElementById('world4-star-strip')?.remove();
      document.getElementById('world4-phase-bar')?.remove();
      return;
    }
    const cfg = getLevelConfig();
    if (!cfg) return;
    recalcPhase();
    const results = getStarResults(scores);
    const strip = ensureHud();
    if (strip) {
      const markup = results.map(s => {
        const [icon, status] = goalStates[s.state];
        const title = `${s.label} · ${s.progress} · ${status}`;
        const label = s.state === 'missed' ? 'Gemist' : stripLabels[s.type];
        return `<span class="w4-star-card is-${s.state} ${s.index === 0 ? 'is-primary' : ''}" title="${escapeHtml(title)}"><span class="w4-star-icon">${icon}</span><span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(s.short)}</small></span></span>`;
      }).join('');
      if (strip._markup !== markup) {
        strip._markup = markup;
        strip.innerHTML = markup;
        strip.setAttribute('aria-label', 'Bekijk sterdoelen. ' + results.map(s => `${s.label}, ${goalStates[s.state][1]}, ${s.progress}`).join('. '));
      }
    }
    const bar = ensurePhaseBar();
    if (bar) {
      const phases = cfg.phases || [];
      bar.classList.toggle('is-boss', !!cfg.boss);
      const guide = currentLevelNumber() === 31
        ? `<p class="w4-intro-guide">${runtime.phase === 0 ? 'START — Leg je eerste kaart op de lichte startcel in groen en bouw door naar de sleutel.' : runtime.phase === 1 ? 'POORT — Sleutel gevonden! Bedek nu de omrande cel in blauw.' : 'PUNTEN — Poort open! Verzamel 100 punten om door te gaan.'}</p>`
        : '';
      const phasesHTML = `<span class="w4-phase-kicker">${cfg.boss ? 'FASE VAN DE CITADEL' : escapeHtml(cfg.title)}</span><div class="w4-phase-track">${phases.map((p,i) => {
        const done = phaseComplete(p, scores);
        const current = i === runtime.phase && !done;
        const icon = p.type === 'key' ? 'S' : p.type === 'door' ? 'P' : p.type === 'score' ? '★' : String(i+1);
        return `<div class="w4-phase-step ${done?'is-done':''} ${current?'is-current':''}"><span>${done?'✓':icon}</span><small>${escapeHtml(p.label || '')}</small></div>`;
      }).join('')}</div>${guide}`;
      if (bar._markup !== phasesHTML) {
        bar._markup = phasesHTML;
        bar.innerHTML = phasesHTML;
      }
    }
    try {
      const current = document.getElementById('objective-current');
      if (current) {
        const compact = currentLevelNumber() === 31
          ? `<span class="w4-mobile-objective">${runtime.phase === 0 ? 'Begin op startcel; bereik sleutel.' : runtime.phase === 1 ? 'Bedek de poort in blauw.' : 'Scoor 100 punten.'}</span>`
          : '';
        const objective = `<span class="w4-full-objective"><strong>Doel:</strong> ${escapeHtml(cfg.primaryText)} <span class="w4-objective-progress">${escapeHtml(results[0].progress)}</span></span>${compact}`;
        if (current.innerHTML !== objective) current.innerHTML = objective;
      }
    } catch (_) {}
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  }

  function applyBodyTheme(level = currentLevelNumber()) {
    const cfg = getLevelConfig(level);
    document.body.classList.remove('w4-gate','w4-chain','w4-narrow','w4-sealed','w4-ruin','w4-reveal','w4-citadel','w4-boss');
    if (!cfg) return;
    document.body.classList.add(`w4-${cfg.mood || 'gate'}`);
    if (cfg.boss) document.body.classList.add('w4-boss');
    document.body.dataset.w4Level = cfg.id;
  }

  function zoneForColor(color) {
    const c = String(color || '').toLowerCase();
    if (c === 'rood') return document.getElementById('red-zone');
    return document.querySelector(`.zone[data-color="${c}"]`) || document.getElementById(`${c}-zone`);
  }

  function applyZoneVisibility(colors) {
    if (!isWorld4()) return;
    const allowed = new Set((colors || []).map(c => String(c).toLowerCase()));
    ALL_COLORS.forEach(c => {
      const z = zoneForColor(c);
      if (z) z.style.display = allowed.has(c) ? '' : 'none';
    });
    try { window.LocusTable?.schedule?.(); } catch (_) {}
  }

  function setLockedCardReserve(cards) { runtime.lockedCardReserve = Array.isArray(cards) ? cards.slice() : []; }
  function partitionDeckForAllowedColors(deck, colors = allowedColors()) {
    if (!isWorld4()) return Array.isArray(deck) ? deck : [];
    const allow = new Set((colors || []).map(c => String(c).toLowerCase()));
    const playable = [], locked = [];
    (Array.isArray(deck) ? deck : []).forEach(card => {
      const name = String(card?.color?.name || '').toLowerCase();
      if (name === 'multikleur' || allow.has(name)) playable.push(card); else locked.push(card);
    });
    runtime.lockedCardReserve = locked;
    return playable;
  }

  function releaseCardsForColor(color) {
    if (!isWorld4()) return 0;
    const key = String(color || '').toLowerCase();
    const release = [], keep = [];
    (runtime.lockedCardReserve || []).forEach(card => {
      const name = String(card?.color?.name || '').toLowerCase();
      if (name === key) release.push(card); else keep.push(card);
    });
    runtime.lockedCardReserve = keep;
    if (release.length) {
      try {
        if (Array.isArray(drawPile)) {
          const merged = drawPile.concat(release);
          drawPile = (typeof shuffleArray === 'function') ? shuffleArray(merged) : merged;
        }
        if (typeof updateDeckPreview === 'function') updateDeckPreview();
      } catch (_) {}
    }
    return release.length;
  }

  function revealColor(color, opts = {}) {
    if (!isWorld4()) return;
    const key = String(color || '').toLowerCase();
    if (!ALL_COLORS.includes(key)) return;
    let list = allowedColors();
    if (!list.includes(key)) {
      list = list.concat(key);
      try { if (typeof setWorld4AllowedColors === 'function') setWorld4AllowedColors(list); } catch (_) {}
      updateBonusInventoryUI();
      releaseCardsForColor(key);
      if (!runtime.restoring && opts.toast !== false) {
        try { showObjectiveToast(`✦ ${COLOR_LABEL[key]} gebied ontdekt!`); } catch (_) {}
      }
    }
    applyZoneVisibility(list);
    updateCoreLockState();
    renderHud();
  }

  function cleanSpecialCells() {
    document.querySelectorAll('.w4-ruin-required,.w4-ruin-forbidden,.w4-citadel-core').forEach(cell => {
      cell.classList.remove('w4-ruin-required','w4-ruin-forbidden','w4-citadel-core','w4-core-unlocked');
      if (cell.dataset.w4Disabled === 'true') {
        delete cell.dataset.disabled;
        delete cell.dataset.w4Disabled;
      }
      delete cell.dataset.w4Ruin;
      delete cell.dataset.w4Core;
      cell.querySelectorAll('.w4-ruin-mark,.w4-core-mark').forEach(n => n.remove());
    });
    document.getElementById('world4-citadel-core-badge')?.remove();
  }

  function clearCellDecoration(cell) {
    if (!cell) return;
    try {
      cell.classList.remove('gold-cell','trap-cell','black-hole-cell');
      delete cell.dataset.trap; delete cell.dataset.trapType; delete cell.dataset.trapTriggered;
      cell.querySelectorAll('.symbol,.trap-symbol,.black-hole-symbol').forEach(s => s.remove());
    } catch (_) {}
  }

  function findCellNearCenter(zone, predicate = () => true) {
    if (!zone) return null;
    const cells = [...zone.querySelectorAll('.cell:not(.void-cell)')].filter(predicate);
    if (!cells.length) return null;
    const xs = cells.map(c => Number(c.dataset.x)).filter(Number.isFinite);
    const ys = cells.map(c => Number(c.dataset.y)).filter(Number.isFinite);
    const cx = xs.length ? (Math.min(...xs)+Math.max(...xs))/2 : 0;
    const cy = ys.length ? (Math.min(...ys)+Math.max(...ys))/2 : 0;
    cells.sort((a,b) => {
      const da = Math.hypot((Number(a.dataset.x)||0)-cx,(Number(a.dataset.y)||0)-cy);
      const db = Math.hypot((Number(b.dataset.x)||0)-cx,(Number(b.dataset.y)||0)-cy);
      return da-db;
    });
    return cells[0] || null;
  }

  function applyRuinMask() {
    const cfg = getLevelConfig();
    if (!cfg?.ruin) return;
    const zone = zoneForColor(cfg.ruin.zone);
    if (!zone) return;
    const pattern = cfg.ruin.pattern || [];
    const cells = [...zone.querySelectorAll('.cell:not(.void-cell)')];
    if (!cells.length || !pattern.length) return;
    const xs = cells.map(c => Number(c.dataset.x)).filter(Number.isFinite);
    const ys = cells.map(c => Number(c.dataset.y)).filter(Number.isFinite);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const w = Math.max(...pattern.map(r => r.length));
    const h = pattern.length;
    const startX = Math.round((minX + maxX - w + 1) / 2);
    const startY = Math.round((minY + maxY - h + 1) / 2);
    pattern.forEach((row, ry) => [...row].forEach((ch, rx) => {
      if (ch !== '#' && ch !== 'X') return;
      const cell = zone.querySelector(`.cell[data-x="${startX+rx}"][data-y="${startY+ry}"]`);
      if (!cell || cell.classList.contains('bold-cell') || cell.classList.contains('door-cell') || cell.classList.contains('key-cell')) return;
      clearCellDecoration(cell);
      const mark = document.createElement('span');
      mark.className = 'w4-ruin-mark';
      mark.setAttribute('aria-hidden','true');
      if (ch === '#') {
        cell.classList.add('w4-ruin-required');
        cell.dataset.w4Ruin = 'required';
        mark.textContent = '·';
      } else {
        cell.classList.add('w4-ruin-forbidden');
        cell.dataset.w4Ruin = 'forbidden';
        cell.dataset.disabled = 'true';
        cell.dataset.w4Disabled = 'true';
        mark.textContent = '×';
      }
      cell.appendChild(mark);
    }));
  }

  function applyCitadelCore() {
    const cfg = getLevelConfig();
    if (!cfg?.core) return;
    const zone = zoneForColor(cfg.core.zone);
    if (!zone) return;
    const core = findCellNearCenter(zone, c => !c.classList.contains('bold-cell') && !c.classList.contains('door-cell') && !c.classList.contains('key-cell'));
    if (!core) return;
    clearCellDecoration(core);
    core.classList.add('w4-citadel-core');
    core.dataset.w4Core = 'true';
    core.dataset.disabled = 'true';
    core.dataset.w4Disabled = 'true';
    const mark = document.createElement('span');
    mark.className = 'w4-core-mark'; mark.textContent = '◆'; mark.setAttribute('aria-hidden','true');
    core.appendChild(mark);
    updateCoreLockState();

    let badge = document.getElementById('world4-citadel-core-badge');
    if (!badge) {
      badge = document.createElement('div'); badge.id = 'world4-citadel-core-badge';
      const host = document.getElementById('table-stage') || document.getElementById('board')?.parentElement;
      host?.appendChild(badge);
    }
    badge.innerHTML = '<span>◇</span><strong>Citadelkern</strong><small>Open de drie poorten</small>';
  }

  function updateCoreLockState() {
    const cfg = getLevelConfig();
    const core = document.querySelector('.cell.w4-citadel-core');
    if (!cfg?.core || !core) return;
    const unlocked = requiredDoorsOpen(cfg) && isColorVisible(cfg.core.zone);
    core.classList.toggle('w4-core-unlocked', unlocked);
    if (unlocked) {
      if (core.dataset.w4Disabled === 'true') {
        delete core.dataset.disabled;
        delete core.dataset.w4Disabled;
      }
    } else {
      core.dataset.disabled = 'true'; core.dataset.w4Disabled = 'true';
    }
    const badge = document.getElementById('world4-citadel-core-badge');
    if (badge) {
      badge.classList.toggle('is-unlocked', unlocked);
      badge.innerHTML = unlocked
        ? '<span>✦</span><strong>Citadelkern</strong><small>Bereikbaar — activeer de kerncell</small>'
        : '<span>◇</span><strong>Citadelkern</strong><small>Open de drie poorten</small>';
    }
  }

  function afterBoardBuilt(level, context = {}) {
    if (!isWorld4(level)) return;
    if (runtime.level !== Number(level)) resetRuntime(level);
    runtime.built = true;
    applyBodyTheme(level);
    cleanSpecialCells();
    const cfg = getLevelConfig(level);
    try { applyZoneVisibility(allowedColors()); } catch (_) {}
    if (Number(level) === 31) {
      // Keep the generator's real central anchor as the only green start.
      // A previously saved tutorial may still have the key marked as a start.
      const key = document.querySelector('#green-zone .cell.key-cell:not(.void-cell)');
      if (key) {
        key.classList.remove('bold-cell','w4-green-start','w4-intro-start');
        key.removeAttribute('aria-label');
      }
    }
    const start = document.querySelector('#green-grid .cell.bold-cell:not(.void-cell):not(.key-cell)');
    if (start) {
      start.classList.add('w4-green-start');
      if (Number(level) === 31) start.classList.add('w4-intro-start');
      start.setAttribute('aria-label', 'Groene startcel: leg hier eerst een kaart');
    }
    if (Number(level) === 31) {
      try { window.LocusTable?.focus?.(document.getElementById('green-zone')); } catch (_) {}
    }
    if (cfg?.ruin) applyRuinMask();
    if (cfg?.core) applyCitadelCore();
    renderHud();
  }

  function onKeyActivated(color) {
    if (!isWorld4() || runtime.restoring) return;
    const key = String(color || '').toLowerCase();
    if (key && !runtime.stats.keysUsed.includes(key)) runtime.stats.keysUsed.push(key);
    // The legacy key system immediately adds the key color to the allowed palette.
    // World 4 keeps hidden-color cards in reserve, so release them at the same moment.
    if (key) releaseCardsForColor(key);
    applyZoneVisibility(allowedColors());
    renderHud();
  }

  function onDoorOpened(doorId) {
    if (!isWorld4()) return;
    const cfg = getLevelConfig();
    const spec = cfg?.doors?.find(d => d.id === String(doorId));
    if (!runtime.restoring) {
      if (!runtime.stats.doorsOpened.includes(String(doorId))) runtime.stats.doorsOpened.push(String(doorId));
      if (runtime.stats.doorOpenTurns[String(doorId)] == null) {
        try { runtime.stats.doorOpenTurns[String(doorId)] = Math.max(1, Number(turnCount)||1); } catch (_) { runtime.stats.doorOpenTurns[String(doorId)] = 1; }
      }
    }
    if (spec?.revealOnOpen) spec.revealOnOpen.forEach(c => revealColor(c, { toast:!runtime.restoring }));
    updateCoreLockState();
    renderHud();
  }

  function onCardPlayed(card, placementResult) {
    if (!isWorld4() || runtime.restoring) return;
    runtime.stats.cardsPlayed += 1;
    if (String(card?.category || '').toLowerCase() === 'large') runtime.stats.largeCardsUsed += 1;
    if (card?.isGolden || card?.color?.isGolden) runtime.stats.goldenCardsUsed += 1;
    const nowPrimary = isPrimaryComplete(currentLevelNumber(), runtime.lastScores || getScoresFallback());
    if (nowPrimary && !runtime.stats.primaryWasComplete && runtime.stats.primaryCompletedOnCard == null) {
      runtime.stats.primaryCompletedOnCard = runtime.stats.cardsPlayed;
    }
    runtime.stats.primaryWasComplete = nowPrimary;
    renderHud();
  }

  function onBonusUsed(colorKey) {
    if (!isWorld4() || runtime.restoring) return;
    // A paid placement isn't a bonus, but it can finish the objective without a card.
    if (colorKey !== 'purchased') runtime.stats.bonusesUsed += 1;
    runtime.stats.primaryWasComplete = isPrimaryComplete(currentLevelNumber(), runtime.lastScores || getScoresFallback());
    renderHud();
  }

  function onScoreUpdated(scores) {
    if (!isWorld4()) return;
    runtime.lastScores = scores ? clone(scores) : getScoresFallback();
    updateCoreLockState(); renderHud(runtime.lastScores);
  }

  function isCellBlocked(cell) {
    if (!isWorld4() || !cell) return false;
    if (cell.classList.contains('w4-ruin-forbidden')) return true;
    if (cell.classList.contains('w4-citadel-core') && !cell.classList.contains('w4-core-unlocked')) return true;
    return false;
  }

  function containerIdForCell(cell) {
    if (!cell) return '';
    return cell.closest('.grid,[data-subgrid]')?.id || cell.closest('.zone')?.id || '';
  }

  function findSavedCell(containerId, x, y) {
    if (!containerId) return null;
    const host = document.getElementById(String(containerId));
    if (!host) return null;
    try { return host.querySelector(`.cell[data-x="${cssEscape(x)}"][data-y="${cssEscape(y)}"]`); } catch (_) { return null; }
  }

  function captureBoardGateState() {
    if (!isWorld4()) return null;
    const lockedCells = [...document.querySelectorAll('.cell[data-locked-door-id]')].map(cell => ({
      gridId:containerIdForCell(cell), x:cell.dataset.x, y:cell.dataset.y, doorId:cell.dataset.lockedDoorId
    }));
    const doorState = [...document.querySelectorAll('.cell.door-cell[data-door-id]')].map(cell => ({
      id:cell.dataset.doorId, open:cell.classList.contains('door-open'), armed:cell.classList.contains('door-armed')
    }));
    const keyState = [...document.querySelectorAll('.cell.key-cell[data-key-color]')].map(cell => ({
      gridId:containerIdForCell(cell), x:cell.dataset.x, y:cell.dataset.y, color:cell.dataset.keyColor, consumed:cell.dataset.keyConsumed === 'true'
    }));
    let unlocked = [];
    try { unlocked = Array.from(world4UnlockedColors || []); } catch (_) {}
    return {
      runtime:{ phase:runtime.phase, stats:clone(runtime.stats), lastScores:clone(runtime.lastScores) },
      allowedColors:allowedColors(), unlockedColors:unlocked, lockedCells, doorState, keyState,
      freePlacements:freePlacementsRemaining,
      reserveIds:(runtime.lockedCardReserve || []).map(c => c?.id).filter(Boolean)
    };
  }

  function restoreGateState(snapshot) {
    if (!isWorld4() || !snapshot) return;
    runtime.restoring = true;
    try {
      if (snapshot.freePlacements != null) {
        freePlacementsRemaining = snapshot.freePlacements;
      }
      runtime.phase = Number(snapshot.runtime?.phase || 0);
      runtime.stats = clone(snapshot.runtime?.stats || freshStats());
      runtime.lastScores = clone(snapshot.runtime?.lastScores || runtime.lastScores);
      if (typeof setWorld4AllowedColors === 'function') setWorld4AllowedColors(snapshot.allowedColors || getLevelConfig()?.startColors || []);
      if (typeof setWorld4UnlockedColors === 'function') setWorld4UnlockedColors(snapshot.unlockedColors || []);
      applyZoneVisibility(snapshot.allowedColors || []);
      updateBonusInventoryUI();

      // Return cards released after the snapshot to the locked reserve.
      const reserveIds = new Set(snapshot.reserveIds || []);
      try {
        const back = [];
        if (Array.isArray(drawPile)) {
          drawPile = drawPile.filter(card => {
            if (reserveIds.has(card?.id)) { back.push(card); return false; }
            return true;
          });
        }
        const existing = new Map((runtime.lockedCardReserve || []).map(c => [c?.id,c]));
        back.forEach(c => existing.set(c?.id,c));
        runtime.lockedCardReserve = [...existing.values()].filter(c => reserveIds.has(c?.id));
      } catch (_) {}

      document.querySelectorAll('.cell[data-locked-door-id]').forEach(c => { delete c.dataset.lockedDoorId; c.classList.remove('locked-behind-door'); });
      (snapshot.lockedCells || []).forEach(s => {
        const cell = findSavedCell(s.gridId, s.x, s.y);
        if (cell) { cell.dataset.lockedDoorId = String(s.doorId); cell.classList.add('locked-behind-door'); }
      });
      document.querySelectorAll('.cell.door-cell').forEach(c => c.classList.remove('door-open','door-armed'));
      (snapshot.doorState || []).forEach(s => {
        const cell = findDoorCell(s.id); if (!cell) return;
        cell.classList.toggle('door-open', !!s.open); cell.classList.toggle('door-armed', !!s.armed);
      });
      (snapshot.keyState || []).forEach(s => {
        const cell = findSavedCell(s.gridId, s.x, s.y);
        if (!cell) return;
        cell.dataset.keyConsumed = s.consumed ? 'true' : 'false';
        if (s.consumed) {
          cell.querySelector('.key-symbol')?.remove();
        } else if (!cell.querySelector('.key-symbol')) {
          const sym = document.createElement('span');
          sym.className = 'key-symbol';
          sym.innerHTML = '<span class="key-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="8.5" r="3.5"></circle><path d="M10.2 11.2 20 21"></path><path d="m15.7 16.7 2.1-2.1"></path><path d="m18.1 19.1 2-2"></path></svg></span>';
          cell.appendChild(sym);
        }
      });
      updateCoreLockState(); renderHud();
      try { updateDeckPreview?.(); renderCurrentHand?.(); } catch (_) {}
    } finally { runtime.restoring = false; }
  }

  function cssEscape(v) { try { return CSS.escape(String(v ?? '')); } catch (_) { return String(v ?? '').replace(/[^a-zA-Z0-9_-]/g,'\\$&'); } }
  function findDoorCell(id) {
    try { return document.querySelector(`.cell.door-cell[data-door-id="${cssEscape(id)}"]`); } catch (_) { return [...document.querySelectorAll('.cell.door-cell')].find(c => c.dataset.doorId === id) || null; }
  }

  function getSaveState() {
    if (!isWorld4()) return null;
    const activeCells = [...document.querySelectorAll('#yellow-zone .cell.active:not(.void-cell),#green-zone .cell.active:not(.void-cell),#blue-zone .cell.active:not(.void-cell),#purple-zone .cell.active:not(.void-cell),#red-zone .cell.active:not(.void-cell)')].map(cell => ({
      gridId:containerIdForCell(cell), x:cell.dataset.x, y:cell.dataset.y,
      activationSequence:cell.dataset.activationSequence || null, placementId:cell.dataset.placementId || null
    }));
    const gates = captureBoardGateState();
    return {
      version:1, generationVersion:window.__world4GenerationVersion || 2, level:currentLevelNumber(), activeCells,
      runtime:{ phase:runtime.phase, stats:clone(runtime.stats), lastScores:clone(runtime.lastScores) },
      allowedColors:gates?.allowedColors || allowedColors(), unlockedColors:gates?.unlockedColors || [],
      openDoors:(gates?.doorState || []).filter(d => d.open).map(d => d.id),
      reserve:clone(runtime.lockedCardReserve || [])
    };
  }

  function restoreSaveState(state) {
    if (!state || !isWorld4() || Number(state.level) !== currentLevelNumber()) return false;
    runtime.restoring = true;
    try {
      runtime.phase = Number(state.runtime?.phase || 0);
      runtime.stats = clone(state.runtime?.stats || freshStats());
      runtime.lastScores = clone(state.runtime?.lastScores || null);
      runtime.lockedCardReserve = clone(state.reserve || []);
      if (typeof setWorld4AllowedColors === 'function') setWorld4AllowedColors(state.allowedColors || getLevelConfig()?.startColors || []);
      if (typeof setWorld4UnlockedColors === 'function') setWorld4UnlockedColors(state.unlockedColors || []);
      applyZoneVisibility(state.allowedColors || []);

      (state.activeCells || []).forEach(s => {
        const cell = findSavedCell(s.gridId, s.x, s.y);
        if (!cell) return;
        cell.classList.add('active');
        if (s.activationSequence != null) cell.dataset.activationSequence = String(s.activationSequence);
        if (s.placementId) cell.dataset.placementId = String(s.placementId);
      });
      // Mark used keys and reopen doors after board has been rebuilt deterministically.
      const unlocked = new Set(state.unlockedColors || []);
      document.querySelectorAll('.cell.key-cell[data-key-color]').forEach(cell => {
        const used = unlocked.has(String(cell.dataset.keyColor || '').toLowerCase());
        cell.dataset.keyConsumed = used ? 'true' : 'false';
        if (used) cell.querySelector('.key-symbol')?.remove();
      });
      (state.openDoors || []).forEach(id => { try { openWorld4Door(id); } catch (_) {} });
      updateCoreLockState(); recalcPhase();
      try { if (typeof updateScore === 'function') updateScore(); } catch (_) {}
      renderHud(runtime.lastScores || getScoresFallback());
      try { updateDeckPreview?.(); renderCurrentHand?.(); } catch (_) {}
      return true;
    } finally { runtime.restoring = false; }
  }

  function buildRoundStarsHTML(success, scores = runtime.lastScores || getScoresFallback()) {
    if (!isWorld4()) return '';
    const cfg = getLevelConfig();
    const results = getStarResults(scores, true);
    const earned = success ? results.filter(r => r.earned).length : 0;
    const rows = results.map(r => {
      const awarded = success && r.earned;
      const status = awarded ? 'Gehaald' : r.earned ? 'Hoofddoel ontbreekt' : 'Niet gehaald';
      return `<div class="${awarded ? 'is-earned' : r.earned ? '' : 'is-missed'}"><b>${awarded ? '★' : r.earned ? '☆' : '×'}</b><span><strong>${escapeHtml(r.label)}</strong>${escapeHtml(r.progress)}<small>${status}</small></span></div>`;
    }).join('');
    return `<div class="w4-round-stars">
      <div class="w4-round-stars-title"><strong>${cfg.id} · ${escapeHtml(cfg.title)}</strong><span>${earned}/${results.length} sterren</span></div>
      <div class="w4-round-star-row">${rows}</div></div>`;
  }

  function cleanup() {
    cleanSpecialCells();
    document.getElementById('w4-goals')?.close();
    document.getElementById('world4-star-strip')?.remove();
    document.getElementById('world4-phase-bar')?.remove();
    document.body.classList.remove('w4-gate','w4-chain','w4-narrow','w4-sealed','w4-ruin','w4-reveal','w4-citadel','w4-boss');
    delete document.body.dataset.w4Level;
  }

  window.LocusWorld4 = {
    LEVELS, getLevelConfig, getRuntime, resetRuntime, isWorld4, allowedColors,
    isPrimaryComplete, primaryProgressText, getStarResults, commitStars, buildRoundStarsHTML,
    afterBoardBuilt, onKeyActivated, onDoorOpened, onCardPlayed, onBonusUsed, onScoreUpdated,
    isCellBlocked, capturePrePlacementState:captureBoardGateState, restorePrePlacementState:restoreGateState,
    partitionDeckForAllowedColors, setLockedCardReserve, releaseCardsForColor, revealColor, applyZoneVisibility,
    getSaveState, restoreSaveState, cleanup, renderHud, activeCellCount, ruinComplete, coreComplete
  };
})();

/* WORLD4_DEMO_MENU_20260914 */
(function installWorld4DemoMenu(){
  'use strict';
  const DEMO_LEVEL = 31;
  function closeMenu(){
    const controls = document.getElementById('controls');
    const toggle = document.getElementById('menu-toggle');
    controls?.classList.remove('open');
    toggle?.classList.remove('active');
    toggle?.setAttribute('aria-expanded','false');
  }
  function startDemo(){
    if (typeof window.startLevel !== 'function') return;
    // A first-world starter picker can still be open when the demo is chosen.
    // Cancel that pending picker before opening the World 4 one, otherwise its
    // old completion callback may send the player back to level 1.
    if (document.getElementById('preworld-pick-layer')?.classList.contains('show')) {
      try { closePreworldPickModal(); } catch (_) {}
      try { preLevelStarterPicksInProgress = false; } catch (_) {}
    }
    window.startLevel(DEMO_LEVEL, { demoDeck:true });
    closeMenu();
  }
  function install(){
    const controls = document.getElementById('controls');
    if (!controls || document.getElementById('world4-demo-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'world4-demo-btn';
    btn.className = 'control-btn';
    btn.setAttribute('aria-label','Start Wereld 4 demo');
    btn.innerHTML = '<span aria-hidden="true">◇</span><strong>Wereld 4 demo</strong><small>Level 4.1 met 40 testkaarten</small>';
    btn.addEventListener('click', startDemo);
    const buttons = Array.from(controls.querySelectorAll(':scope > button'));
    const anchor = buttons.find(el => /open level/i.test(el.textContent || '')) || buttons.find(el => /nieuw spel/i.test(el.textContent || ''));
    if (anchor && anchor.parentNode === controls) anchor.insertAdjacentElement('afterend', btn);
    else controls.appendChild(btn);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once:true});
  else install();
  new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});
})();
