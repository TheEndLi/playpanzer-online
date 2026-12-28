'use strict';
  function tankCard(d, tr) {
    const unlocked = save.unlockedTanks.includes(d.id), sel = save.tank === d.id;
        return `
          <div class="tank-card ${sel ? 'selected' : ''} ${unlocked ? '' : 'locked'}" data-tank="${d.id}">
            <canvas width="280" height="160" data-preview="${d.id}"></canvas>
            <div class="tank-name">${tankName(d.id)}</div>
            <div class="tank-desc">${tr.weapons[d.wep]} · ${SPECIALS[d.id][0]} · Stufe ${tankLv(d.id)}, Prestige ${prOf(d.id)}</div>
            ${unlocked ? '' : `<div class="lock-badge">${ICONS.lock} ${d.cost} ${ICONS.coin}</div>`}
            <div class="stat-row"><span>${tr.statHp}</span><div class="stat-bar"><div class="stat-fill" style="width:${Math.min(100, d.hp / 3.2)}%"></div></div></div>
            <div class="stat-row"><span>${tr.statSpd}</span><div class="stat-bar"><div class="stat-fill" style="width:${Math.min(100, d.spd / 3.8)}%"></div></div></div>
            <div class="stat-row"><span>${tr.statDmg}</span><div class="stat-bar"><div class="stat-fill" style="width:${Math.min(100, d.dmg / 1.2)}%"></div></div></div>
          </div>
        `;
  }
  function menu() {
    dropOldTanks();
    const tr = t(); G = null; topbar.style.display = 'flex'; hudBtns.style.display = 'none'; M.style.display = 'flex';
    const curTank = TANKS[save.tank] || TANKS.scout_1;
    let body = '';
    if (currentTab === 'play') {
      const modeBtns = ['survival', 'bossrush', 'online'].map(m => modeCard(m, tr)).join('');
      body = playHtml(tr, modeBtns);
      if (!step) body = `<div class="lobby"><canvas id="lobbyTank" width="320" height="300"></canvas><div>${body}</div></div>`;
    } else if (currentTab === 'hangar') {
      const catHtml = Object.keys(tr.categories).map(c => `<button class="cat-btn ${currentCat === c ? 'active' : ''}" data-cat="${c}">${tr.categories[c]}</button>`).join('');
      const list = TANK_DEFS.filter(d => d.cat === currentCat && PAINT[d.id]);
      const cardsHtml = list.map(d => tankCard(d, tr)).join('');
      const camosHtml = Object.keys(CAMOS).map(cid => {
        const cm = CAMOS[cid], ok = save.unlockedCamos.includes(cid), act = save.camo === cid;
        return `<button class="camo-btn camo-card ${act ? 'active' : ''}" data-camo="${cid}"><canvas width="320" height="150" data-anim="${cid}"></canvas><span><span class="camo-swatch" style="background:${cm.col}"></span> ${tr.camos[cid]}${cm.pattern === 'anim' ? ' ✨' : ''}</span><small>${act ? '✓' : ok ? '' : cm.cost + ' ' + ICONS.coin}</small></button>`;;
      }).join('');
      body = `
        <button class="btn primary" data-garage="1" style="width:100%;margin-bottom:8px">${tankName(save.tank)} in der Werkstatt tunen</button>
        ${levelPanel()}
        <div class="cat-bar">${catHtml}</div>
        <div class="tank-grid">${cardsHtml}</div>
        ${statusMsg ? `<div class="controls-hint" style="color:var(--accent)">${statusMsg}</div>` : ''}
      `;
    } else if (currentTab === 'story') {
      body = `<button class="fight-btn campaign" data-mode="story"><span>Operation Eiserner Keil</span><small>3 Missionen, Comicszenen, Stand: Mission ${(save.op?.m || 0) + 1}</small></button>`;
    } else if (currentTab === 'online') {
      body = onlineHtml();
    } else if (currentTab === 'slot') {
      body = slotHtml();
    } else if (currentTab === 'shop') {
      body = `<div class="shop-wrap"><h2>🛒 Nachschublager</h2>${shopHtml()}</div>`;
    } else {
      body = `
        <div class="setting-row"><span>${tr.languageLabel}</span><div class="lang-switch">${['de','en','es','fr'].map(l => `<button class="lang-btn ${save.lang===l?'active':''}" data-setlang="${l}">${l.toUpperCase()}</button>`).join('')}</div></div>
        <div class="setting-row"><span>Konto</span><button class="icon-btn" id="kontoBtn">${esc(window.ppChip?.textContent || 'Anmelden')}</button></div>
        ${optsHtml()}
        ${customHtml()}
        <div class="setting-row"><span>Spielstand</span><button class="icon-btn" id="backupBtn">Sichern oder laden</button></div>
        ${isAdmin()?'<div class="setting-row"><span>Entwicklerkonsole</span><button class="icon-btn" id="devBtn">Öffnen</button></div>':''}
        <div class="setting-row"><span>Rechtliches</span><a class="icon-btn" href="rechtliches.html" target="_blank">Impressum & Datenschutz</a></div>
        <div class="setting-row"><span>Spieltempo</span><button class="icon-btn" id="speedBtn">${({0.55:'Sehr ruhig',0.7:'Ruhig',1:'Schnell'})[save.speed || .7]}</button></div>
        <div class="setting-row"><span>Hintergrundmusik</span><button class="icon-btn" id="musicBtn">${save.music === false ? 'Aus' : 'An'}</button></div>
        <div class="setting-row"><span>${tr.soundLabel}</span><button class="icon-btn" id="setSoundBtn">${save.muted ? tr.soundOff : tr.soundOn}</button></div>
        <div class="setting-row"><span>${tr.highscore}: ${save.best} · ${tr.credits}: ${save.credits}</span><button class="btn danger" id="resetBtn" style="padding:7px 14px;font-size:15px">${tr.resetScore}</button></div>
      `;
    }

    M.innerHTML = `
      <div class="card">
        <div class="header-row">
          <div><img src="${LOGO_URL}" alt="Playpanzer" style="width:min(300px,100%);display:block"><div class="subtitle">${save.name ? esc(save.name) + ' · ' : ''}${tr.subtitle}</div></div>
          <div class="wallet">${[['coin', 'Schrott', save.credits], ['gem', 'Sternkerne', save.gold], ['cup', 'Bestwert', save.best]].map(([i, n, v]) => `<div class="w-${i}">${ICONS[i]}<span><b>${Number(v).toLocaleString('de-DE')}</b><small>${n}</small></span></div>`).join('')}</div>
        </div>
        <div class="tabs">
          <button class="tab-btn ${currentTab==='play'?'active':''}" data-tab="play">${tr.tabPlay}</button>
          <button class="tab-btn ${currentTab==='online'?'active':''}" data-tab="online">Online</button>
          <button class="tab-btn ${currentTab==='story'?'active':''}" data-tab="story">Kampagne</button>
          <button class="tab-btn ${currentTab==='hangar'?'active':''}" data-tab="hangar">${tr.tabHangar}</button>
          <button class="tab-btn ${currentTab==='settings'?'active':''}" data-tab="settings">${tr.tabSettings}</button>
          <button class="tab-btn ${currentTab==='shop'?'active':''}" data-tab="shop">Shop</button>
          <button class="tab-btn ${currentTab==='slot'?'active':''}" data-tab="slot">Automat</button>
        </div>
        ${body}
      </div>
    `;

    M.querySelectorAll('.tab-btn').forEach(b => b.onclick = () => { statusMsg = ''; currentTab = b.dataset.tab; step = 0; menu(); });
    bindShop();
    bindSteps();
    M.querySelectorAll('[data-garage]').forEach(b => b.onclick = openGarage);
    M.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { save.opt = { ...save.opt, [b.dataset.opt]: !opt(b.dataset.opt) }; persist(); menu(); });
    const ni = document.getElementById('nameInput');
    if (ni) ni.oninput = () => { save.name = ni.value; persist(); };
    M.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => startGame(b.dataset.mode));
    M.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { currentCat = b.dataset.cat; menu(); });
    M.querySelectorAll('canvas[data-preview]').forEach(cv => {
      const cx = cv.getContext('2d'); cx.save(); cx.translate(cv.width / 2, cv.height / 2);
      art(cx, 44, CAMOS[camoOf(cv.dataset.preview)].col, cv.dataset.preview, -0.35, -0.15, camoOf(cv.dataset.preview), tuneOf(cv.dataset.preview)); cx.restore();
    });
    M.querySelectorAll('.tank-card[data-tank]').forEach(el => {
      el.onclick = () => {
        const id = el.dataset.tank, def = TANKS[id];
        if (save.unlockedTanks.includes(id)) { save.tank = id; statusMsg = ''; persist(); if (currentTab === 'play') step = 2; menu(); }
        else if (save.credits >= def.cost) { save.credits -= def.cost; save.unlockedTanks.push(id); save.tank = id; statusMsg = ''; persist(); sfx('perk'); if (currentTab === 'play') step = 2; menu(); }
        else { statusMsg = tr.needCredits; menu(); }
      };
    });
    if (currentTab === 'hangar') animateShop();
    M.querySelectorAll('[data-camo]').forEach(el => {
      el.onclick = () => {
        const cid = el.dataset.camo, cm = CAMOS[cid];
        if (save.unlockedCamos.includes(cid)) { if (save.tune?.[save.tank]) delete save.tune[save.tank].camo; save.camo = cid; statusMsg = ''; persist(); menu(); }
        else if (save.credits >= cm.cost) { save.credits -= cm.cost; save.unlockedCamos.push(cid); if (save.tune?.[save.tank]) delete save.tune[save.tank].camo; save.camo = cid; statusMsg = ''; persist(); sfx('perk'); menu(); }
        else { statusMsg = tr.needCredits; menu(); }
      };
    });
    M.querySelectorAll('[data-setlang]').forEach(b => b.onclick = () => { save.lang = b.dataset.setlang; persist(); updateLangButtons(); menu(); });
    const kb = document.getElementById('kontoBtn');
    if (kb) kb.onclick = () => window.ppChip?.click();
    const bk = document.getElementById('backupBtn');
    if (bk) bk.onclick = () => { persist(); backup(); };
    const pr = document.getElementById('prBtn');
    if (pr) pr.onclick = prestigeUp;
    const ss = document.getElementById('setSoundBtn');
    if (ss) ss.onclick = toggleSound;
    const rb = document.getElementById('resetBtn');
    if (rb) rb.onclick = () => ask(DE() ? 'Wirklich den gesamten Fortschritt zurücksetzen?' : 'Really reset all progress?', () => { save.txp = {}; save.prestige = {}; save.points = 0; save.beaten = []; save.best = 0; save.credits = 180; save.lvl = 1; save.up = {}; save.tup = {}; save.tune = {}; save.st = null; save.ch = null; save.tank = 'scout_1'; save.camo = 'standard'; save.unlockedTanks = ['scout_1']; save.unlockedCamos = ['standard']; persist(); menu(); });
  }

  function showPerkMenu() {
    const tr = t(); topbar.style.display = 'flex'; M.style.display = 'flex';
    const cards = G.perkChoices.map((pk, idx) => `<div class="perk-card" data-idx="${idx}"><div class="perk-icon">${pk.icon}</div><div class="perk-title">${tr.perks[pk.id].n}</div><div class="perk-desc">${tr.perks[pk.id].d}</div></div>`).join('');
    M.innerHTML = `<div class="card"><h1 class="title" style="font-size:32px;text-align:center">${tr.perkTitle}</h1><div class="subtitle" style="text-align:center">${tr.perkSub}</div><div class="perk-grid">${cards}</div></div>`;
    M.querySelectorAll('.perk-card').forEach(el => el.onclick = () => { G.perkChoices[+el.dataset.idx].apply(G.player); G.perkChoices = null; sfx('perk'); hideMenu(); topbar.style.display = 'none'; spawnWave(); });
  }

  function showPauseMenu() {
    const tr = t(); topbar.style.display = 'flex'; M.style.display = 'flex';
    M.innerHTML = `<div class="card narrow" style="text-align:center"><h1 class="title" style="font-size:36px;margin-bottom:16px">${tr.pauseTitle}</h1><div style="display:flex;flex-direction:column;gap:10px"><button class="btn primary" id="rBtn">${tr.resume}</button><button class="btn" id="reBtn">${tr.restart}</button><button class="btn danger" id="mBtn">${tr.mainMenu}</button></div></div>`;
    M.querySelector('#rBtn').parentElement.insertAdjacentHTML('beforeend', '<button class="camo-btn" id="pDev">Entwicklerkonsole</button>');
    const pd = document.getElementById('pDev'); if (isAdmin()) pd.onclick = devConsole; else pd.remove();
    document.getElementById('rBtn').onclick = () => { G.paused = false; hideMenu(); topbar.style.display = 'none'; };
    document.getElementById('reBtn').onclick = () => startGame(G.team ? 'team' : G.mode);
    document.getElementById('mBtn').onclick = () => { currentTab = 'play'; step = 0; menu(); };
  }

  function showGameOverMenu() {
    if (!G.settled) { G.settled = true; if (G.wave >= 3 || G.mode === 'rush') count('rounds'); persist(); }
    const tr = t(); topbar.style.display = 'flex'; hudBtns.style.display = 'none'; M.style.display = 'flex';
    M.innerHTML = `<div class="card narrow" style="text-align:center"><h1 class="title" style="font-size:34px;color:var(--danger)">${tr.gameOverTitle}</h1><div class="stats-summary"><div class="stat-box"><div class="val">${G.wave}</div><div class="lbl">${tr.waveReached}</div></div><div class="stat-box"><div class="val">${G.score}</div><div class="lbl">${tr.scoreLabel}</div></div><div class="stat-box"><div class="val">+${G.earned}</div><div class="lbl">${tr.creditsEarned}</div></div></div><div style="display:flex;flex-direction:column;gap:10px"><button class="btn primary" id="rtBtn">${tr.restart}</button><button class="btn" id="hmBtn">${tr.mainMenu}</button></div></div>`;
    M.querySelector('.stats-summary').insertAdjacentHTML('afterend', `<p>Abschüsse: ${G.kills || 0} · Beste Kombo: x${G.bestCombo || 0}${G.risk && G.pot ? ` · Verlorene Beute: ${G.pot}` : ''}</p>`);
    document.getElementById('rtBtn').onclick = () => startGame(G.team ? 'team' : G.mode);
    document.getElementById('hmBtn').onclick = () => { currentTab = 'play'; step = 0; menu(); };
  }

  let idleAt = 0;
  function loop(ts) {
    try {
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
      if (load > 0) { draw(); loading(); load -= dt; if (load <= 0) { tip++; if (G) sticks = { move: null, aim: null }; else { menu(); tutorial(); } } }
      else if (!G) { if (!document.hidden && ts - idleAt > 33) { idleAt = ts; menuBackground(ts); } }
      else { if (G && !document.hidden && !G.perkChoices && !G.paused && !G.over) { if (G.slow > 0) G.slow -= dt; update(dt * (save.speed || .7) * (G.slow > 0 ? .35 : 1)); draw(); } else if (ts - idleAt > 100) { idleAt = ts; draw(); } }
    } catch (err) { console.error(err); }
    requestAnimationFrame(loop);
  }
  // Letzten Stand auch beim Verlassen oder Wechseln der Seite sichern.
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

  M.style.display = 'none';
  requestAnimationFrame(loop);

