'use strict';
  // --- MENÜ IN SCHRITTEN: Start > Panzer > Schwierigkeit > Modus ---
  let step=0;
  const DIFF=[['Leicht','Schwächere Gegner, 20 % weniger Schrott',.7,.8],['Normal','Ausgewogen',1,1],['Schwer','Stärkere Gegner, 30 % mehr Schrott',1.4,1.3]];
  const diff=()=>DIFF[save.diff??1]||DIFF[1];
  function playHtml(tr,modeBtns){
    const big=(attr,txt,sub,on)=>`<button class="btn ${on?'primary':''}" ${attr} style="width:100%;margin-bottom:10px">${txt}${sub?`<small>${sub}</small>`:''}</button>`;
    if(!step){periods();const s=save.ch.day;return levelHtml()+`<button class="fight-btn" data-step="1"><span>Gefecht starten</span><small>Panzer, Schwierigkeit und Modus wählen</small></button><button class="fight-btn" data-mode="story"><span>Kampagne</span><small>Operation Eiserner Keil, 3 Missionen</small></button>`+big('data-garage="1"','Tuning-Werkstatt','Upgrades, Panzer, Aussehen, Aufgaben')+`<div class="camos-box"><strong>Tägliche Aufgaben</strong>${TASKS.day.map((q,i)=>{const n=Math.min(q[1],s.n[q[0]]||0);return `<div class="setting-row" style="flex-wrap:wrap"><span>${q[3]}</span><span>${s.done[i]?'✓ erhalten':`${n}/${q[1]} · ${q[2]} ${ICONS.coin}`}</span><progress max="${q[1]}" value="${n}" style="width:100%;accent-color:#ffae1a"></progress></div>`;}).join('')}</div>`;}
    const chips=['Panzer','Schwierigkeit','Modus'].map((n,i)=>`<button class="camo-btn ${step===i+1?'active':''}" ${i+1<=step?`data-step="${i+1}"`:'disabled style="opacity:.4"'}>${i+1}. ${n}</button>`).join('');
    const head=`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="camo-btn" data-step="${step-1}">Zurück</button>${chips}</div><div class="controls-hint">${tankName(save.tank)}${step>2?' · '+diff()[0]:''}</div>`;
    const bar=(n,v)=>`<div class="stat-row"><span>${n}</span><div class="stat-bar"><div class="stat-fill" style="width:${Math.min(100,v)}%"></div></div></div>`;
    if(step===1)return head+(statusMsg?`<div class="controls-hint">${statusMsg}</div>`:'')+`<div class="tank-grid">${TANK_DEFS.filter(d=>PAINT[d.id]).map(d=>tankCard(d,tr)).join('')}</div>`;
    if(step===2)return head+`<div class="diff-grid">${DIFF.map((d,i)=>{const pct=v=>v===1?'normal':(v>1?'+':'−')+Math.round(Math.abs(v-1)*100)+' %';
      return `<button class="diff-card d${i} ${(save.diff??1)===i?'sel':''}" data-diff="${i}"><span class="chev">${'<i></i>'.repeat(i+1)}</span><span class="diff-name">${d[0]}</span><span class="diff-fact">Gegnerstärke <b>${pct(d[2])}</b></span><span class="diff-fact">Schrott und Punkte <b>${pct(d[3])}</b></span></button>`;}).join('')}</div>`;
    return head+mapsHtml()+`<div class="mode-grid">${modeBtns}</div><div class="controls-hint">${TOUCH?'Links wischen: fahren. FEUER-Knopf gedrückt halten zum Schießen, gezielt wird selbst.':tr.controls}</div>`;
  }
  // --- TUTORIAL (bei jedem Spielstart, überspringbar) ---
  function tutorial(n=0){
    const T=[['Willkommen bei Playpanzer','Zerstöre Gegner, überlebe Wellen und sammle Schrott.'],
      ['Steuerung',TOUCH?'Links wischen zum Fahren. FEUER-Knopf gedrückt halten zum Schießen, gezielt wird selbst. Der Knopf darüber löst die Spezialfähigkeit aus.':t().controls+' · E: Spezialfähigkeit'],
      ['Spiel starten','Drücke auf „Gefecht starten“, wähle Panzer, Schwierigkeit und Modus.'],
      ['Stärker werden','In der Tuning-Werkstatt rüstest du jeden Panzer einzeln auf. Im Shop holst du dein Tagesgeschenk.']];
    let el=document.getElementById('tut');
    if(!el){el=document.createElement('div');el.id='tut';el.style.cssText='position:fixed;inset:0;z-index:200;background:#000d;color:#e4e6d6;display:flex;align-items:center;justify-content:center;padding:20px';document.body.appendChild(el);}
    el.innerHTML=`<div style="max-width:420px;width:100%;background:#151a14;border-top:4px solid #ffae1a;border-radius:10px;padding:22px"><small>${n+1} von ${T.length}</small><h2>${T[n][0]}</h2><p>${T[n][1]}</p><div style="display:flex;gap:10px;justify-content:space-between;margin-top:18px"><button class="camo-btn" id="tSkip">Überspringen</button><button class="btn primary" id="tNext">${n<T.length-1?'Weiter':'Los geht’s'}</button></div></div>`;
    el.querySelector('#tSkip').onclick=()=>el.remove();
    el.querySelector('#tNext').onclick=()=>n<T.length-1?tutorial(n+1):el.remove();
  }
  function bindSteps(){
    const go=n=>{step=n;menu();M.scrollTop=0;};
    M.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step));
    M.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{save.tank=b.dataset.pick;persist();go(2);});
    M.querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{save.diff=+b.dataset.diff;persist();go(3);});
    const v=document.getElementById('speedBtn'); if(v)v.onclick=()=>{save.speed={0.7:.55,0.55:1,1:.7}[save.speed||.7];persist();menu();};
    const dv=document.getElementById('devBtn'); if(dv)dv.onclick=devConsole;
    const sp=document.getElementById('spinBtn'); if(sp)sp.onclick=spin;
    const m=document.getElementById('musicBtn'); if(m)m.onclick=()=>{save.music=save.music===false;persist();menu();};
  }
