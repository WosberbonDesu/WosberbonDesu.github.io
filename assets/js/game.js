/* Friday Deploy — a small pixel game for the coffee-break section (no dependencies) */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const stage = $('gameStage');
  const canvas = $('gameCanvas');
  if (!stage || !canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const ui = $('gameUi'), msgEl = $('gameMsg'), resEl = $('gameRes'), startBtn = $('gameStart');
  const pauseBtn = $('gamePause'), soundBtn = $('gameSound');
  const scoreEl = $('gameScore'), bestEl = $('gameBest'), levelEl = $('gameLevel'), livesEl = $('gameLives');

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia('(pointer: coarse)');
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  /* ---------- Palette ---------- */
  const C = {
    bg: '#0b0e12', code: '#141920', codeA: '#2a1c17', codeB: '#16222f', codeC: '#142a20',
    ink: '#edece7', dim: '#7d828b', line: '#39404b', black: '#07090b', white: '#ffffff',
    orange: '#ff6b3d', orangeD: '#b8431f', orangeL: '#ffa27f',
    red: '#ff4d5e', redD: '#8f2431', yellow: '#ffd166', yellowD: '#c9963a', pink: '#ff7ab8',
    green: '#4fd68a', greenD: '#2c8f58', greenL: '#a5f0c5',
    blue: '#6db3ff', blueD: '#3f78c0', blueL: '#b5d8ff',
    gray: '#9aa1ab', grayD: '#5c636e', grayL: '#c5cad1',
    steel: '#232932', steelL: '#3b434f', slot: '#12161b', rackBg: '#0e1216',
    cream: '#f3e9dc', brown: '#8a5a3c', steam: '#8f97a3'
  };

  /* ---------- Sprites (one character = one pixel) ---------- */
  const sprite = (rows, pal) => {
    const c = document.createElement('canvas');
    c.width = rows[0].length;
    c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const col = pal[row[x]];
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    });
    return c;
  };

  const BUG = [[
    '..d.....d..',
    '...d...d...',
    '...ooooo...',
    '..ohooooo..',
    'l.oeeoeeo.l',
    '.loekoekol.',
    'l.ooooooo.l',
    '.loodddool.',
    '...ooooo...',
    '..l.....l..'
  ], [
    '.d.......d.',
    '..d.....d..',
    '...ooooo...',
    '..ohooooo..',
    '.loeeoeeol.',
    'l.oekoeko.l',
    '.loooooool.',
    'l.oodddoo.l',
    '...ooooo...',
    '...l...l...'
  ]];
  const RACE = [[
    '.l...l.',
    '..yyy..',
    'lykykyl',
    '.yyyyy.',
    'lyrrryl',
    '..yyy..',
    '.l...l.'
  ], [
    'l.....l',
    '..yyy..',
    '.ykyky.',
    'lyyyyyl',
    '.yrrry.',
    'l.yyy.l',
    '..l.l..'
  ]];
  const LEGACY = [[
    '...D.....D...',
    '....DDDDD....',
    '...DgGgGgD...',
    '..DgggggggD..',
    'l.DgeegeegD.l',
    '.lDgekgekgDl.',
    'l.DgggggggD.l',
    '.lDgwwwwwgDl.',
    'l.DggwwwggD.l',
    '...DggwggD...',
    '....DDDDD....',
    '...l.....l...'
  ], [
    '..D.......D..',
    '....DDDDD....',
    '...DgGgGgD...',
    '..DgggggggD..',
    '.lDgeegeegDl.',
    'l.DgekgekgD.l',
    '.lDgggggggDl.',
    'l.DgwwwwwgD.l',
    '.lDggwwwggDl.',
    '...DggwggD...',
    '....DDDDD....',
    '....l...l....'
  ]];
  // the same old bug after the first hit: the helmet is cracked
  const LEGACY_HIT = LEGACY.map(rows => rows.map((row, y) => {
    if (y === 1) return row.slice(0, 7) + 'k' + row.slice(8);
    if (y === 2) return row.slice(0, 6) + 'kk' + row.slice(8);
    if (y === 3) return row.slice(0, 5) + 'k' + row.slice(6, 7) + 'k' + row.slice(8);
    return row;
  }));
  const FEATURE = [[
    '.....p.....',
    '.....y.....',
    '....ypy....',
    '...yyyyy...',
    '..ooooooo..',
    'l.oeeoeeo.l',
    '.loekoekol.',
    'l.ooooooo.l',
    '.lokoookol.',
    'l.ookkkoo.l',
    '...ooooo...',
    '..l.....l..'
  ], [
    '.....p.....',
    '.....y.....',
    '....ypy....',
    '...yyyyy...',
    '..ooooooo..',
    '.loeeoeeol.',
    'l.oekoeko.l',
    '.loooooool.',
    'l.okoooko.l',
    '.lookkkool.',
    '...ooooo...',
    '...l...l...'
  ]];
  const COFFEE = [[
    '..s..s...',
    '...s..s..',
    '.wwwwww..',
    '.wbbbbwww',
    '.wwwwww.w',
    '.wwowww.w',
    '.wwwwwwww',
    '..wwww...'
  ], [
    '...s..s..',
    '..s..s...',
    '.wwwwww..',
    '.wbbbbwww',
    '.wwwwww.w',
    '.wwowww.w',
    '.wwwwwwww',
    '..wwww...'
  ]];

  const eyes = { e: C.white, k: C.black };
  const pal = {
    bug: Object.assign({ o: C.orange, d: C.orangeD, h: C.orangeL, l: C.orangeD }, eyes),
    heisen: Object.assign({ o: C.blue, d: C.blueD, h: C.blueL, l: C.blueD }, eyes),
    race: Object.assign({ y: C.yellow, r: C.red, l: C.yellowD }, eyes),
    legacy: Object.assign({ g: C.gray, G: C.grayL, D: C.grayD, w: C.white, l: C.grayD }, eyes),
    feat: Object.assign({ o: C.green, d: C.greenD, l: C.greenD, y: C.yellow, p: C.pink }, eyes),
    coffee: { w: C.cream, b: C.brown, s: C.steam, o: C.orange }
  };
  const SPR = {
    bug: BUG.map(r => sprite(r, pal.bug)),
    heisen: BUG.map(r => sprite(r, pal.heisen)),
    race: RACE.map(r => sprite(r, pal.race)),
    legacy: LEGACY.map(r => sprite(r, pal.legacy)),
    legacyHit: LEGACY_HIT.map(r => sprite(r, pal.legacy)),
    feat: FEATURE.map(r => sprite(r, pal.feat)),
    coffee: COFFEE.map(r => sprite(r, pal.coffee))
  };

  // speed and wiggle are relative; "fps" is the walk-cycle rate
  const TYPES = {
    bug: { w: 11, h: 10, pts: 1, speed: 1, wig: 9, fps: 6, col: C.orange },
    race: { w: 7, h: 7, pts: 2, speed: 1.7, wig: 30, fps: 12, col: C.yellow },
    legacy: { w: 13, h: 12, pts: 3, speed: 0.6, wig: 4, fps: 3.5, col: C.gray },
    heisen: { w: 11, h: 10, pts: 4, speed: 0.9, wig: 11, fps: 6, col: C.blue },
    feat: { w: 11, h: 12, pts: 5, speed: 0.8, wig: 7, fps: 5, col: C.green },
    coffee: { w: 9, h: 8, pts: 0, speed: 0.7, wig: 0, fps: 3, col: C.cream }
  };

  /* ---------- Pixel font: five rows per glyph, most three pixels wide, M N W wider ---------- */
  const FONT = {
    A: '010/101/111/101/101', B: '110/101/110/101/110', C: '011/100/100/100/011', D: '110/101/101/101/110',
    E: '111/100/110/100/111', F: '111/100/110/100/100', G: '0111/1000/1011/1001/0111', H: '101/101/111/101/101',
    I: '111/010/010/010/111', J: '001/001/001/101/010', K: '101/101/110/101/101', L: '100/100/100/100/111',
    M: '10001/11011/10101/10001/10001', N: '1001/1101/1011/1001/1001', O: '010/101/101/101/010',
    P: '110/101/110/100/100', Q: '0110/1001/1001/1010/0101', R: '110/101/110/101/101', S: '011/100/010/001/110',
    T: '111/010/010/010/010', U: '101/101/101/101/111', V: '101/101/101/101/010',
    W: '10001/10001/10101/11011/10001', X: '101/101/010/101/101', Y: '101/101/010/010/010', Z: '111/001/010/100/111',
    0: '111/101/101/101/111', 1: '010/110/010/010/111', 2: '110/001/010/100/111', 3: '110/001/010/001/110',
    4: '101/101/111/001/001', 5: '111/100/110/001/110', 6: '011/100/111/101/111', 7: '111/001/010/010/010',
    8: '111/101/111/101/111', 9: '111/101/111/001/110',
    '+': '000/010/111/010/000', '-': '000/000/111/000/000', '!': '1/1/1/0/1', '?': '110/001/010/000/010',
    '.': '0/0/0/0/1', ',': '00/00/00/01/10', ':': '0/1/0/1/0', "'": '1/1/0/0/0', '%': '101/001/010/100/101',
    '/': '001/001/010/100/100', '×': '000/101/010/101/000', '·': '0/0/1/0/0', ';': '00/01/00/01/10', ' ': '00/00/00/00/00'
  };
  Object.keys(FONT).forEach(ch => { FONT[ch] = FONT[ch].split('/'); });
  const textW = (str, s = 1) => {
    let w = 0;
    for (let i = 0; i < str.length; i++) w += ((FONT[str[i]] || FONT['?'])[0].length + 1) * s;
    return w - s;
  };
  const text = (str, x, y, color, s = 1) => {
    ctx.fillStyle = color;
    for (let i = 0; i < str.length; i++) {
      const g = FONT[str[i]] || FONT['?'];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < g[r].length; c++) if (g[r][c] === '1') ctx.fillRect(x + c * s, y + r * s, s, s);
      }
      x += (g[0].length + 1) * s;
    }
  };
  // centred, kept on screen, with a one-pixel drop shadow
  const label = (str, cx, y, color, s = 1) => {
    const w = textW(str, s);
    const x = clamp(Math.round(cx - w / 2), 2, Math.max(2, W - w - 2));
    text(str, x + s, y + s, C.black, s);
    text(str, x, y, color, s);
  };

  /* ---------- Copy ---------- */
  const SPRINTS = ['', 'YOU JUST DEPLOYED', 'RACE CONDITIONS', 'LEGACY CODE', 'HEISENBUGS', 'THE CLIENT HAS IDEAS', 'SCOPE CREEP', 'NO MORE ESTIMATES', 'CRUNCH TIME'];
  const WORDS = ['NULL', 'NAN', 'TYPO', 'OFF BY ONE', '404', 'SEGFAULT', 'UNDEFINED', 'TODO', 'FIXME', 'MISSING ;'];
  const INCIDENTS = ['500!', 'PAGER!', 'PROD DOWN', 'ROLLBACK', 'INCIDENT', 'NULL!'];
  const INTRO = {
    race: 'RACE CONDITION', legacy: 'LEGACY BUG: 2 TAPS', heisen: 'HEISENBUG',
    feat: "FEATURE: DON'T SQUASH", coffee: 'COFFEE!'
  };
  const OVER = [
    'It worked on my machine.',
    'Never deploy on a Friday.',
    'Have you tried turning production off and on again?',
    'The bugs are load-bearing now.',
    'Rollback initiated. Weekend cancelled.',
    'git blame says it was you.',
    'Closing the ticket as “cannot reproduce”.',
    'Ship it anyway. We will call it a beta.'
  ];
  const OVER_FEATURE = 'You squashed a feature. The product manager saw everything.';
  const RANKS = [[0, 'Intern'], [10, 'Junior Dev'], [30, 'Mid-level Dev'], [60, 'Senior Engineer'], [100, 'Staff Engineer'], [150, 'Bug Whisperer'], [220, '10× Legend']];

  /* ---------- State ---------- */
  const PROD = 16;                      // height of the server strip, in game pixels
  let W = 264, H = 148, PX = 3;         // game size and device pixels per game pixel
  let bg = null;
  let state = 'menu';                   // menu | play | pause | over
  let visible = false, raf = 0, last = 0, clock = 0;
  let ents = [], parts = [], stains = [], pops = [], rings = [], flats = [];
  let score = 0, lives = 3, level = 1, squashed = 0, combo = 0, comboT = 0;
  let best = Number(store.get('fd-best')) || 0;
  let spawnT = 0, coffeeT = 0, slowT = 0, shake = 0, flash = 0, flashCol = C.red, banner = null;
  let seen = {};
  const kb = { on: false, x: 0, y: 0, l: 0, r: 0, u: 0, d: 0 };

  /* ---------- Sound (off until switched on) ---------- */
  let actx = null;
  let soundOn = store.get('fd-sound') === '1';
  const sfx = (f0, f1, dur, type = 'square', vol = 0.045, delay = 0) => {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime + delay;
      const osc = actx.createOscillator(), gain = actx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(actx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) { /* no audio available */ }
  };
  const jingle = (notes, step = 0.08) => notes.forEach((f, i) => sfx(f, f, step * 1.4, 'square', 0.04, i * step));

  /* ---------- Layout ---------- */
  const paintBackground = () => {
    bg = bg || document.createElement('canvas');
    bg.width = W;
    bg.height = H;
    const g = bg.getContext('2d');
    g.fillStyle = C.bg;
    g.fillRect(0, 0, W, H);
    // faint "source code" for the bugs to crawl over; seeded so it does not reshuffle on resize
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let y = 6; y < H - PROD - 4; y += 5) {
      let x = 5 + Math.floor(rnd() * 4) * 4;
      if (rnd() < 0.14) continue;
      const n = 1 + Math.floor(rnd() * 4);
      for (let i = 0; i < n && x < W - 8; i++) {
        const len = 3 + Math.floor(rnd() * 20);
        const r = rnd();
        g.fillStyle = r < 0.08 ? C.codeA : r < 0.16 ? C.codeB : r < 0.22 ? C.codeC : C.code;
        g.fillRect(x, y, Math.min(len, W - 6 - x), 2);
        x += len + 3;
      }
    }
  };
  const resize = () => {
    const cw = stage.clientWidth, ch = stage.clientHeight;
    if (!cw || !ch) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
    const target = clamp(Math.round(cw / 2.85), 150, 264);   // game pixels across
    const ow = W, oh = H;
    PX = Math.max(1, Math.round(bw / target));
    W = Math.ceil(bw / PX);
    H = Math.ceil(bh / PX);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    ents.forEach(e => { e.x = e.x / ow * W; e.y = e.y / oh * H; });
    kb.x = clamp(kb.x || W / 2, 4, W - 4);
    kb.y = clamp(kb.y || H / 2, 4, H - PROD - 2);
    measure = true;
    paintBackground();
  };

  /* ---------- Entities and effects ---------- */
  const spawn = (type, y) => {
    const T = TYPES[type];
    const e = {
      type, x: rand(T.w, W - T.w), y: y === undefined ? -T.h : y,
      t: rand(0, 3), ph: rand(0, 6.28), hp: type === 'legacy' ? 2 : 1,
      dir: Math.random() < 0.5 ? -1 : 1, turn: rand(0.3, 0.6), obs: 0, dead: false
    };
    ents.push(e);
    if (state === 'play' && INTRO[type] && !seen[type]) {
      seen[type] = true;
      pop(INTRO[type], e.x, 8, T.col, 2.4, 0);
    }
    return e;
  };
  const frameOf = e => {
    const frames = e.type === 'legacy' && e.hp < 2 ? SPR.legacyHit : SPR[e.type];
    return frames[Math.floor(e.t * TYPES[e.type].fps) % 2];
  };
  function pop(str, x, y, color, life = 0.9, rise = 14) { pops.push({ str, x, y, color, life, rise, t: 0 }); }
  const burst = (x, y, color, n) => {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28), v = rand(18, 60);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(0.25, 0.55), color, s: Math.random() < 0.3 ? 2 : 1 });
    }
  };
  const hud = () => {
    if (scoreEl) scoreEl.textContent = String(score);
    if (bestEl) bestEl.textContent = String(Math.max(best, score));
    if (levelEl) levelEl.textContent = String(level);
    if (livesEl) {
      livesEl.querySelectorAll('i').forEach((led, i) => led.classList.toggle('is-down', i >= lives));
      livesEl.setAttribute('aria-label', `Production: ${Math.max(0, lives)} of 3 servers up`);
    }
  };

  /* ---------- Game flow ---------- */
  const setState = s => {
    state = s;
    stage.dataset.state = s;
    if (ui) ui.hidden = s === 'play';
    if (pauseBtn) {
      pauseBtn.hidden = !(s === 'play' || s === 'pause');
      pauseBtn.textContent = s === 'pause' ? 'Resume' : 'Pause';
    }
    measure = true;
  };
  const start = () => {
    ents = []; parts = []; stains = []; pops = []; rings = []; flats = [];
    score = 0; lives = 3; level = 1; squashed = 0; combo = 0; comboT = 0;
    slowT = 0; shake = 0; flash = 0; seen = {};
    spawnT = 0.5;
    coffeeT = rand(14, 20);
    banner = { title: 'FRI 17:55', sub: SPRINTS[1], t: 0 };
    kb.on = false;
    hud();
    setState('play');
    canvas.focus({ preventScroll: true });
    jingle([330, 440, 660]);
    kick();
  };
  const pause = () => {
    if (state !== 'play') return;
    if (resEl) resEl.hidden = true;
    if (msgEl) msgEl.textContent = 'Paused. Production is holding its breath.';
    if (startBtn) startBtn.textContent = 'Resume';
    setState('pause');
    draw();
  };
  const resume = () => {
    if (state !== 'pause') return;
    setState('play');
    canvas.focus({ preventScroll: true });
    kick();
  };
  const gameOver = byFeature => {
    const record = score > best;
    if (record) { best = score; store.set('fd-best', String(best)); }
    const rank = RANKS.filter(r => score >= r[0]).pop()[1];
    if (resEl) {
      resEl.hidden = false;
      resEl.textContent = '';
      const add = (k, v) => {
        const item = document.createElement('span'), b = document.createElement('b');
        b.textContent = v;
        item.append(`${k} `, b);
        resEl.append(item);
      };
      add('Squashed', String(score));
      add(record ? 'New best' : 'Best', String(best));
      add('Rank', rank);
    }
    if (msgEl) msgEl.textContent = byFeature ? OVER_FEATURE : pick(OVER);
    if (startBtn) startBtn.textContent = 'Deploy again';
    kb.l = kb.r = kb.u = kb.d = 0;
    pops = [];
    spawnT = 0.4;
    hud();
    setState('over');
    jingle([440, 330, 220, 147], 0.13);
    if (startBtn && document.activeElement === canvas) startBtn.focus({ preventScroll: true });
  };
  const levelUp = () => {
    const next = 1 + Math.floor(squashed / 10);
    if (next <= level) return;
    level = next;
    banner = { title: `SPRINT ${level}`, sub: SPRINTS[Math.min(level, SPRINTS.length - 1)], t: 0 };
    jingle([523, 659, 784]);
  };
  const kill = (e, word) => {
    const T = TYPES[e.type];
    e.dead = true;
    squashed++;
    combo++;
    comboT = 1.5;
    score += T.pts;
    burst(e.x, e.y, T.col, 8);
    stains.push({ x: Math.round(e.x), y: Math.round(e.y), col: T.col, t: 0, seed: Math.floor(rand(0, 997)) });
    flats.push({ img: frameOf(e), x: e.x, y: e.y, t: 0 });
    pop(`+${T.pts}${word ? ' ' + word : ''}`, e.x, e.y - 10, C.ink);
    if (combo % 5 === 0) {
      score += 2;
      pop(`COMBO ×${combo} +2`, e.x, e.y - 18, C.yellow, 1.1);
      sfx(660, 990, 0.12);
    } else sfx(520, 170, 0.09);
    levelUp();
    hud();
  };
  const loseServer = () => {
    lives--;
    combo = 0;
    shake = reduce.matches ? 0 : 0.35;
    flash = 0.6;
    flashCol = C.red;
    sfx(140, 50, 0.35, 'sawtooth', 0.06);
    hud();
  };
  // something walked into production
  const reach = e => {
    const y = H - PROD - 9;
    if (e.type === 'feat') {
      score += 5;
      flash = 0.5;
      flashCol = C.green;
      pop('FEATURE SHIPPED +5', e.x, y, C.green, 1.2);
      jingle([523, 784, 1047], 0.06);
      hud();
    } else if (e.type === 'coffee') {
      pop('SPILLED', e.x, y, C.dim);
    } else {
      pop(pick(INCIDENTS), e.x, y, C.red, 1.2);
      loseServer();
      if (lives <= 0) gameOver(false);
    }
  };
  const tap = (x, y) => {
    if (state !== 'play') return;
    const padding = coarse.matches ? 7 : 4;
    let hit = null, nearest = Infinity;
    for (const e of ents) {
      if (e.dead) continue;
      const T = TYPES[e.type], d = Math.hypot(e.x - x, e.y - y);
      if (d < Math.max(T.w, T.h) / 2 + padding && d < nearest) { hit = e; nearest = d; }
    }
    rings.push({ x: Math.round(x), y: Math.round(y), t: 0, hit: !!hit });
    if (!hit) { combo = 0; sfx(170, 120, 0.05, 'square', 0.02); return; }
    if (hit.type === 'bug') kill(hit, Math.random() < 0.35 ? pick(WORDS) : '');
    else if (hit.type === 'race') kill(hit, 'RACE WON');
    else if (hit.type === 'legacy') {
      if (--hit.hp > 0) {
        hit.y -= 3;
        burst(hit.x, hit.y - 3, C.grayL, 4);
        pop('CLANG!', hit.x, hit.y - 12, C.grayL);
        sfx(260, 200, 0.07, 'triangle', 0.07);
      } else kill(hit, 'REFACTORED');
    } else if (hit.type === 'heisen') {
      if (hit.obs > 0) kill(hit, 'OBSERVED');
      else {
        // it is never where you looked
        const from = hit.x;
        do { hit.x = rand(12, W - 12); } while (Math.abs(hit.x - from) < Math.min(36, W / 4));
        hit.y = Math.max(6, hit.y - 10);
        hit.obs = 1.5;
        burst(from, hit.y + 10, C.blueL, 5);
        pop('?!', from, hit.y, C.blue);
        sfx(900, 300, 0.12, 'sine', 0.06);
      }
    } else if (hit.type === 'feat') {
      hit.dead = true;
      burst(hit.x, hit.y, C.green, 10);
      pop('THAT WAS A FEATURE!', hit.x, hit.y - 10, C.yellow, 1.4);
      loseServer();
      if (lives <= 0) gameOver(true);
    } else if (hit.type === 'coffee') {
      hit.dead = true;
      slowT = 4.5;
      burst(hit.x, hit.y, C.cream, 6);
      pop('CAFFEINE!', hit.x, hit.y - 10, C.cream, 1.2);
      jingle([392, 523, 659, 784], 0.05);
    }
  };

  /* ---------- Update ---------- */
  const nextType = () => {
    if (squashed >= 4 && Math.random() < 0.11) return 'feat';
    const pool = ['bug', 'bug', 'bug'];
    if (level >= 2) pool.push('race', 'race');
    if (level >= 3) pool.push('legacy', 'legacy');
    if (level >= 4) pool.push('heisen', 'heisen');
    return pick(pool);
  };
  const update = dt => {
    clock += dt;
    const live = state === 'play';
    const slow = live && slowT > 0 ? 0.42 : 1;
    if (live) {
      if (slowT > 0) slowT -= dt;
      if (comboT > 0 && (comboT -= dt) <= 0) combo = 0;
      if (kb.on) {
        kb.x = clamp(kb.x + (kb.r - kb.l) * 130 * dt, 3, W - 3);
        kb.y = clamp(kb.y + (kb.d - kb.u) * 130 * dt, 3, H - PROD - 1);
      }
      if ((spawnT -= dt * slow) <= 0) {
        if (ents.length < 16) spawn(nextType());
        spawnT = Math.max(0.36, 1.15 * Math.pow(0.9, level - 1)) * rand(0.75, 1.25) * (coarse.matches ? 1.15 : 1);
      }
      if (level >= 2 && (coffeeT -= dt) <= 0) { spawn('coffee'); coffeeT = rand(16, 24); }
    } else if ((spawnT -= dt) <= 0) {
      // nobody is playing: let a few of them stroll by
      if (ents.length < 9) spawn(pick(['bug', 'bug', 'race', 'legacy', 'heisen', 'feat']));
      spawnT = rand(0.7, 1.5);
    }

    const base = (H - PROD) / 6.4;
    const pace = live ? Math.min(2.3, 1 + (level - 1) * 0.11) * slow : 0.55;
    for (const e of ents) {
      const T = TYPES[e.type];
      e.t += dt * slow;
      if (e.obs > 0) e.obs -= dt;
      e.y += base * T.speed * pace * dt;
      if (e.type === 'race') {
        if ((e.turn -= dt * slow) <= 0) { e.dir = -e.dir; e.turn = rand(0.3, 0.6); }
        e.x += e.dir * T.wig * slow * dt;
      } else e.x += Math.cos(e.t * 2.2 + e.ph) * T.wig * slow * dt;
      const edge = T.w / 2 + 1;
      if (e.x < edge) { e.x = edge; e.dir = 1; } else if (e.x > W - edge) { e.x = W - edge; e.dir = -1; }
      if (!e.dead && e.y + T.h / 2 >= H - PROD + 3) {
        e.dead = true;
        if (state === 'play') reach(e);
      }
    }
    ents = ents.filter(e => !e.dead);

    parts.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; });
    parts = parts.filter(p => p.t < p.life);
    pops.forEach(p => { p.t += dt; });
    pops = pops.filter(p => p.t < p.life);
    rings.forEach(r => { r.t += dt; });
    rings = rings.filter(r => r.t < 0.2);
    flats.forEach(f => { f.t += dt; });
    flats = flats.filter(f => f.t < 0.14);
    stains.forEach(s => { s.t += dt; });
    stains = stains.filter(s => s.t < 3);
    if (shake > 0) shake -= dt;
    if (flash > 0) flash -= dt;
    if (banner && (banner.t += dt) > 2.2) banner = null;
  };

  /* ---------- Draw ---------- */
  const drawEnt = e => {
    const img = frameOf(e);
    const x = Math.round(e.x - img.width / 2), y = Math.round(e.y - img.height / 2);
    if (e.type === 'heisen' && e.obs <= 0) ctx.globalAlpha = Math.floor(e.t * 7) % 3 === 0 ? 0.2 : 0.5;
    ctx.drawImage(img, x, y);
    ctx.globalAlpha = 1;
    if (e.type === 'heisen' && e.obs > 0) text('!', x + 5, y - 7, C.blueL);
    if (e.type === 'feat') {
      // party sparkles
      const k = Math.floor(e.t * 6) % 4;
      ctx.fillStyle = k % 2 ? C.yellow : C.pink;
      ctx.fillRect(x + [-2, 12, 11, -1][k], y + [1, 0, 5, 6][k], 1, 1);
    }
  };
  const drawProd = () => {
    const y0 = H - PROD;
    const alarm = flash > 0 && Math.floor(flash * 12) % 2 === 0;
    ctx.fillStyle = C.rackBg;
    ctx.fillRect(0, y0 + 2, W, PROD - 2);
    ctx.fillStyle = alarm ? flashCol : C.line;
    for (let x = 0; x < W; x += 4) ctx.fillRect(x, y0, 2, 1);
    const n = Math.ceil(W / 18) + 1;
    const off = Math.floor((W - n * 18) / 2);
    const up = Math.ceil(n * Math.max(0, lives) / 3);
    for (let i = 0; i < n; i++) {
      const x = off + i * 18 + 1;
      const down = state === 'over' || (state !== 'menu' && i >= up);
      ctx.fillStyle = C.steel;
      ctx.fillRect(x, y0 + 3, 16, PROD - 4);
      ctx.fillStyle = C.steelL;
      ctx.fillRect(x, y0 + 3, 16, 1);
      for (let r = 0; r < 3; r++) {
        const yy = y0 + 6 + r * 3;
        ctx.fillStyle = C.slot;
        ctx.fillRect(x + 2, yy, 12, 2);
        const blink = (i * 7 + r * 13 + Math.floor(clock * 2.5)) % 5 !== 0;
        if (alarm) ctx.fillStyle = flashCol;
        else if (down) ctx.fillStyle = Math.floor(clock * 3 + i) % 2 ? C.red : C.redD;
        else ctx.fillStyle = blink ? C.green : C.greenD;
        ctx.fillRect(x + 3, yy, 2, 1);
        ctx.fillStyle = C.steelL;
        ctx.fillRect(x + 7, yy, 6, 1);
      }
    }
    // name plate
    const cx = Math.round(W / 2);
    const pw = textW('PROD');
    ctx.fillStyle = C.black;
    ctx.fillRect(cx - 11, y0 + 4, 22, 9);
    ctx.fillStyle = alarm ? flashCol : C.steelL;
    ctx.fillRect(cx - 11, y0 + 4, 22, 1);
    ctx.fillRect(cx - 11, y0 + 12, 22, 1);
    text('PROD', cx - Math.floor(pw / 2), y0 + 6, state === 'over' ? C.red : C.ink);
  };
  // The title shares the screen with the HTML overlay (message and button), so it is laid out
  // in whatever room is left above it: the largest size that fits, on one line if possible.
  let titleRoom = 0, measure = true;
  const roomAboveUi = () => {
    if (!measure) return titleRoom;
    measure = false;
    const first = [resEl, msgEl, startBtn].find(el => el && !el.hidden);
    const box = stage.getBoundingClientRect();
    titleRoom = first && box.height ? (first.getBoundingClientRect().top - box.top) / box.height * H : H * 0.5;
    return titleRoom;
  };
  const bigTitle = (one, two, color, shade, sub) => {
    const room = roomAboveUi() - 8;
    const height = (lines, k, withSub) => lines.length * (6 * k + 1) - k - 1 + (withSub ? 9 : 0);
    let lines = one, s = 2, withSub = false, found = false;
    for (const wantSub of sub ? [true, false] : [false]) {
      for (const [cand, k] of [[one, 4], [one, 3], [two, 4], [two, 3], [one, 2]]) {
        if (cand.every(line => textW(line, k) <= W - 12) && height(cand, k, wantSub) <= room) {
          lines = cand; s = k; withSub = wantSub; found = true;
          break;
        }
      }
      if (found) break;
    }
    const d = s > 3 ? 2 : 1;
    let y = Math.max(4, Math.round((room + 8 - height(lines, s, withSub)) / 2));
    lines.forEach(line => {
      const x = Math.round((W - textW(line, s)) / 2);
      text(line, x + d, y + d, shade, s);
      text(line, x, y, color, s);
      y += 6 * s + 1;
    });
    if (withSub) label(sub, W / 2, y + 2, C.gray);
  };
  const draw = () => {
    if (!bg) return;
    ctx.setTransform(PX, 0, 0, PX, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate(Math.round(rand(-1.6, 1.6)), Math.round(rand(-1.6, 1.6)));
    ctx.drawImage(bg, 0, 0);

    stains.forEach(s => {
      ctx.globalAlpha = 0.5 * (1 - s.t / 3);
      ctx.fillStyle = s.col;
      for (let i = 0; i < 7; i++) {
        const a = (s.seed + i * 53) % 9 - 4, b = (s.seed * 3 + i * 29) % 7 - 3;
        ctx.fillRect(s.x + a, s.y + b, i < 2 ? 2 : 1, 1);
      }
    });
    ctx.globalAlpha = 1;

    flats.forEach(f => {
      const w = Math.round(f.img.width * 1.35), h = Math.max(2, Math.round(f.img.height * 0.3));
      ctx.drawImage(f.img, Math.round(f.x - w / 2), Math.round(f.y + f.img.height / 2 - h), w, h);
    });
    ents.slice().sort((a, b) => a.y - b.y).forEach(drawEnt);
    parts.forEach(p => { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); });
    drawProd();

    rings.forEach(r => {
      const k = 2 + Math.round(r.t / 0.2 * 6);
      ctx.fillStyle = r.hit ? C.white : C.dim;
      ctx.fillRect(r.x - k, r.y - k, 2, 1); ctx.fillRect(r.x + k - 1, r.y - k, 2, 1);
      ctx.fillRect(r.x - k, r.y + k, 2, 1); ctx.fillRect(r.x + k - 1, r.y + k, 2, 1);
      ctx.fillRect(r.x - k, r.y - k, 1, 2); ctx.fillRect(r.x - k, r.y + k - 1, 1, 2);
      ctx.fillRect(r.x + k, r.y - k, 1, 2); ctx.fillRect(r.x + k, r.y + k - 1, 1, 2);
    });
    pops.forEach(p => {
      const k = p.t / p.life;
      if (k > 0.75 && Math.floor(p.t * 20) % 2) return;       // flicker out
      label(p.str, p.x, Math.round(p.y - k * p.rise), p.color);
    });
    ctx.restore();

    if (state === 'play') {
      if (slowT > 0) {
        ctx.fillStyle = 'rgba(109,179,255,.07)';
        ctx.fillRect(0, 0, W, H);
        const w = Math.round((W - 8) * slowT / 4.5);
        ctx.fillStyle = C.blueD;
        ctx.fillRect(4, 3, W - 8, 1);
        ctx.fillStyle = C.blueL;
        ctx.fillRect(4, 3, w, 1);
      }
      if (banner) {
        const y = Math.round(H * 0.28);
        ctx.fillStyle = 'rgba(7,9,11,.72)';
        ctx.fillRect(0, y - 6, W, 30);
        const s = 2, x = Math.round((W - textW(banner.title, s)) / 2);
        text(banner.title, x, y, C.ink, s);
        label(banner.sub, W / 2, y + 14, C.orange);
      }
      if (kb.on) {
        const x = Math.round(kb.x), y = Math.round(kb.y);
        ctx.fillStyle = C.white;
        [[-5, -5, 3, 1], [3, -5, 3, 1], [-5, 5, 3, 1], [3, 5, 3, 1], [-5, -5, 1, 3], [5, -5, 1, 3], [-5, 3, 1, 3], [5, 3, 1, 3], [0, 0, 1, 1]]
          .forEach(r => ctx.fillRect(x + r[0], y + r[1], r[2], r[3]));
      }
    } else {
      ctx.fillStyle = 'rgba(7,9,11,.55)';
      ctx.fillRect(0, 0, W, H);
      if (state === 'menu') bigTitle(['FRIDAY DEPLOY'], ['FRIDAY', 'DEPLOY'], C.orange, C.orangeD, 'NEVER DEPLOY ON A FRIDAY');
      else if (state === 'pause') bigTitle(['PAUSED'], ['PAUSED'], C.ink, C.line, '');
      else bigTitle(['PROD IS DOWN'], ['PROD IS', 'DOWN'], Math.floor(clock * 2) % 2 ? C.red : C.orange, C.redD, '');
    }
  };

  /* ---------- Loop ---------- */
  const running = () => visible && !document.hidden && state !== 'pause' && (state === 'play' || !reduce.matches);
  const frame = now => {
    raf = 0;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    update(dt);
    draw();
    if (running()) raf = requestAnimationFrame(frame);
  };
  function kick() {
    if (raf) return;
    if (running()) { last = performance.now(); raf = requestAnimationFrame(frame); } else draw();
  }

  /* ---------- Input ---------- */
  canvas.addEventListener('pointerdown', e => {
    if (state !== 'play' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    kb.on = false;
    const r = canvas.getBoundingClientRect();
    tap((e.clientX - r.left) / r.width * canvas.width / PX, (e.clientY - r.top) / r.height * canvas.height / PX);
  });
  const KEYS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd', A: 'l', D: 'r', W: 'u', S: 'd' };
  canvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (state === 'play') { pause(); e.preventDefault(); } else if (state === 'pause') { resume(); e.preventDefault(); }
      return;
    }
    const fire = k === ' ' || k === 'Enter';
    if (state !== 'play') {
      if (fire && startBtn) { e.preventDefault(); startBtn.click(); }
      return;
    }
    if (KEYS[k]) { kb[KEYS[k]] = 1; kb.on = true; e.preventDefault(); }
    else if (fire) { e.preventDefault(); if (!e.repeat) { kb.on = true; tap(kb.x, kb.y); } }
  });
  canvas.addEventListener('keyup', e => { if (KEYS[e.key]) kb[KEYS[e.key]] = 0; });
  canvas.addEventListener('blur', () => { kb.l = kb.r = kb.u = kb.d = 0; });

  if (startBtn) startBtn.addEventListener('click', () => { if (state === 'pause') resume(); else start(); });
  if (pauseBtn) pauseBtn.addEventListener('click', () => { if (state === 'play') pause(); else resume(); });
  if (soundBtn) {
    const showSound = () => {
      soundBtn.setAttribute('aria-pressed', String(soundOn));
      soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
    };
    showSound();
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      store.set('fd-sound', soundOn ? '1' : '0');
      showSound();
      if (soundOn) jingle([523, 784]);
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (!visible) pause();
      kick();
    }, { threshold: 0.2 }).observe(stage);
  } else visible = true;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else kick(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); if (!raf) draw(); }).observe(stage);
  else window.addEventListener('resize', () => { resize(); if (!raf) draw(); });

  /* ---------- Boot ---------- */
  // the field guide next to the game shows the same sprites
  document.querySelectorAll('canvas[data-sprite]').forEach(c => {
    const frames = SPR[c.dataset.sprite];
    if (!frames) return;
    c.width = 15;
    c.height = 15;
    const g = c.getContext('2d');
    g.drawImage(frames[0], Math.floor((15 - frames[0].width) / 2), Math.floor((15 - frames[0].height) / 2));
  });
  resize();
  // a few residents so the first frame is not empty
  ['bug', 'legacy', 'feat', 'race', 'bug', 'heisen'].forEach((type, i) => spawn(type, 14 + i * (H - PROD - 30) / 6));
  hud();
  setState('menu');
  kick();
  // text metrics change once the web fonts arrive
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure = true; if (!raf) draw(); });
})();
