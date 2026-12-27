'use strict';
  // --- ZUSTAND & STEUERUNG ---
  let G = null, load = LT, tip = 0, last = 0, currentTab = 'play', currentCat = 'recon', statusMsg = '';
  const keys = {};
  const mouse = { x: 0, y: 0, down: false };
  let sticks = { move: null, aim: null };

  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if ((k === 'p' || k === 'escape') && G && !G.over && !G.perkChoices && load <= 0) {
      G.paused = !G.paused;
      if (G.paused) showPauseMenu(); else hideMenu();
    }
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  C.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  C.addEventListener('mousedown', e => { ensureAudio(); if (e.button === 0) mouse.down = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  C.addEventListener('touchstart', e => {
    ensureAudio();
    for (const tc of e.changedTouches) {
      if (tc.clientX < viewW * 0.5 && !sticks.move) sticks.move = { id: tc.identifier, ox: tc.clientX, oy: tc.clientY, x: tc.clientX, y: tc.clientY };
      else if (!sticks.aim) sticks.aim = { id: tc.identifier, ox: tc.clientX, oy: tc.clientY, x: tc.clientX, y: tc.clientY };
    }
  }, { passive: true });
  C.addEventListener('touchmove', e => {
    for (const tc of e.changedTouches) {
      if (sticks.move && tc.identifier === sticks.move.id) { sticks.move.x = tc.clientX; sticks.move.y = tc.clientY; }
      if (sticks.aim && tc.identifier === sticks.aim.id) { sticks.aim.x = tc.clientX; sticks.aim.y = tc.clientY; }
    }
  }, { passive: true });
  const endTouch = e => {
    for (const tc of e.changedTouches) {
      if (sticks.move && tc.identifier === sticks.move.id) sticks.move = null;
      if (sticks.aim && tc.identifier === sticks.aim.id) sticks.aim = null;
    }
  };
  C.addEventListener('touchend', endTouch); C.addEventListener('touchcancel', endTouch);
  pauseBtn.onclick = () => { if (G && !G.over && !G.perkChoices) { G.paused = !G.paused; if (G.paused) showPauseMenu(); else hideMenu(); } };

  function updateLangButtons() {
    document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === save.lang));
  }
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.onclick = () => { save.lang = btn.dataset.lang; persist(); updateLangButtons(); if (!G) menu(); };
  });
  updateLangButtons();

  // --- SPIELSTART (5 MODI) ---
  function startGame(mode) {
    ensureAudio();
    const spec = TANKS[save.tank] || TANKS.scout_1;
    G = {
      mode,
      
      wave: 1, score: 0, earned: 0, chain: 0, chainTimer: 0, shake: 0, recoil: 0, muzzle: 0, bossBanner: 0,
      timeLeft: 0,
      paused: false, over: false, perkChoices: null, saveTimer: 0,
      player: {
        x: WORLD_W / 2, y: WORLD_H / 2, r: spec.r, ang: 0, tur: 0,
        hp: Math.round(spec.hp * 0.7), maxHp: Math.round(spec.hp * 0.7), spd: spec.spd, rof: spec.rof, dmg: spec.dmg, bspd: spec.bspd,
        cd: 0, spdMult: 1, rofMult: 1, bonusShots: 0, boomMult: 1, vamp: 0
      },
      enemies: [], bullets: [], barrels: [], walls: [], particles: [], rings: [],
      camX: WORLD_W / 2, camY: WORLD_H / 2
    };
    G.walls = mapWalls(curMap());
    const barrelCount = 14;
    const bo = save.boosts, pl = G.player, tu = tuneOf(save.tank);
    for (const k of Object.keys(TYPES)) {
      const m = partOf(save.tank, k);
      pl.dmg *= m.dmg || 1; pl.rof *= m.rof || 1; pl.spd *= m.spd || 1; pl.maxHp *= m.hp || 1;
    }
    G.dr = partOf(save.tank, 'armorType').dr || 0; G.turn = partOf(save.tank, 'engineType').turn || 1;
    applyUps(pl);
    pl.hp = pl.maxHp = Math.round(pl.maxHp * (1 + 0.1 * (bo.armor || 0)) * 1.15);
    pl.dmg *= 1 + 0.1 * (bo.power || 0);
    spawnBushes(save.bushes ?? 22);
    spawnWave();
    load = LT;
    hideMenu(); topbar.style.display = 'none'; hudBtns.style.display = 'flex';
  }

  // Büsche: Deckung, in der Bots dich aus der Ferne nicht sehen
  function spawnBushes(count) {
    G.bushes = [];
    for (let tries = 0; G.bushes.length < count && tries < 600; tries++) {
      const x = 90 + Math.random() * (WORLD_W - 180), y = 90 + Math.random() * (WORLD_H - 180), r = 38 + Math.random() * 16;
      if (!pointInWalls(x, y, r) && G.bushes.every(b => Math.hypot(x - b.x, y - b.y) > r + b.r + 30)) G.bushes.push({ x, y, r });
    }
  }
  const inBush = o => (G.bushes || []).some(b => Math.hypot(o.x - b.x, o.y - b.y) < b.r);

  function spawnBarrels(count) {
    for (let i = 0; i < count; i++) {
      let x, y, ok = false, tries = 0;
      while (!ok && tries++ < 40) {
        x = 90 + Math.random() * (WORLD_W - 180); y = 90 + Math.random() * (WORLD_H - 180);
        ok = Math.hypot(x - G.player.x, y - G.player.y) > 160 && !pointInWalls(x, y, 26);
      }
      if (ok) G.barrels.push({ x, y, r: 17, fuse: 0, dead: false });
    }
  }

  // Überleben: Gegner von schwach nach stark
  const WAVE_ORDER = ['scout', 'soldier', 'flanker', 'buggy', 'mine', 'bomber', 'turret', 'hunter', 'sniper', 'heli', 'kamikaze', 'volley', 'mech', 'shield', 'colossus'];

  function pickBotType() {
    if (G.mode !== 'survival') return BOT_TYPES[(Math.random() * BOT_TYPES.length) | 0];
    const max = Math.min(WAVE_ORDER.length, G.wave + 1);   // pro Welle ein neuer Typ
    const min = Math.max(0, max - 6);                      // schwache Typen fallen später raus
    const i = min + Math.floor(Math.sqrt(Math.random()) * (max - min)); // stärkere häufiger
    return BOT_TYPES.find(b => b.id === WAVE_ORDER[i]);
  }

  function maxActiveBots() {
    if (G.mode === 'bossrush') return 2;
    
    if (G.mode === 'survival') return Math.min(12, 3 + Math.ceil(G.wave / 2));
    return 3;
  }

