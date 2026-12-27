'use strict';
  // --- FORTSCHRITT: UPGRADES, BELOHNUNGEN, MISSIONEN ---
  const COST=[100,250,500,900,1500,2500,4000,6500,10000,15000];
  const RAR=[['Gewöhnlich','#9aa59a',1,0,0],['Selten','#4aa8ff',1.6,4,0],['Episch','#b56cff',2.5,8,1],['Legendär','#ffb020',4,12,3]];
  const P=d=>`<path d="${d}"/>`;
  // id: [Name, Seltenheit, Preisfaktor, Beschreibung, Wertname, Wert(level), Icon]
  const UPS={
    dmg:['Kanonenschaden',0,1,'Jede Granate trifft härter.','Schaden',l=>'+'+6*l+' %',P('M5 30h24l14-6v-8L29 12H5zM11 30a7 7 0 1 0 .1 0')],
    rof:['Feuerrate',0,1,'Die Kanone schießt in kürzeren Abständen.','Feuerrate',l=>'+'+4*l+' %',P('M4 12h26M4 24h34M4 36h26M36 12h8M42 24h2M36 36h8')],
    spd:['Motor',0,.8,'Dein Panzer fährt schneller.','Tempo',l=>'+'+3*l+' %',P('M8 18h8v-6h14v6h6l6 6v12H16l-8-8zM2 22v10')],
    hp:['Lebenspunkte',0,.9,'Mehr Leben zum Einstecken.','Leben',l=>'+'+7*l+' %',P('M24 42C-6 22 12-2 24 14 36-2 54 22 24 42zM24 19v14M17 26h14')],
    range:['Reichweite',0,.7,'Granaten fliegen weiter.','Reichweite',l=>'+'+6*l+' %',P('M24 8a16 16 0 1 0 .1 0M24 2v14M24 32v14M2 24h14M32 24h14')],
    reload:['Nachladen',0,1,'Chance, fast sofort nachzuladen.','Chance',l=>3*l+' %',P('M6 20h36v22H6zM12 20V9l4-5 4 5v11M28 20V9l4-5 4 5v11')],
    def:['Verteidigung',0,1,'Verringert erlittenen Schaden.','Schadensschutz',l=>2.5*l+' %',P('M24 4l18 7v13c0 12-10 18-18 21C16 42 6 36 6 24V11z')],
    blast:['Explosionsradius',0,.8,'Sprengschüsse und Angriffe treffen weiter.','Radius',l=>'+'+6*l+' %',P('M24 2l5 13 13-7-7 13 11 7-13 3 4 14-13-9-11 10 2-14L2 30l11-8-7-13 13 6z')],
    special:['Spezialfähigkeit',0,1,'Deine Fähigkeit (E) lädt schneller.','Abklingzeit',l=>'-'+4*l+' %',P('M24 3l6 13 15 2-11 10 3 15-13-8-13 8 3-15L3 18l15-2z')],
    critc:['Kritische Treffer',1,1,'Höhere Chance auf kritische Treffer.','Chance',l=>5+2*l+' %',P('M24 6a18 18 0 1 0 .1 0M24 15a9 9 0 1 0 .1 0M24 23v2M34 14L45 3')],
    critd:['Kritischer Schaden',1,1,'Kritische Treffer richten mehr Schaden an.','Krit-Schaden',l=>150+15*l+' %',P('M28 2L9 27h13l-3 19 20-27H26z')],
    ammo:['Explosionsmunition',1,1,'Chance, dass eine Granate explodiert.','Chance',l=>5*l+' %',P('M17 44V18l7-14 7 14v26zM4 14l8 4M44 14l-8 4M3 30h9M45 30h-9')],
    pierce:['Spezialgeschosse',1,1,'Chance, einen weiteren Gegner zu durchschlagen.','Chance',l=>8*l+' %',P('M2 24h36M30 14l14 10-14 10M14 6v36M24 10v28')],
    plate:['Verbesserte Panzerung',1,1,'Schutzschild beim Start und nach jeder Welle.','Schilddauer',l=>(.6*l).toFixed(1)+' s',P('M5 10h38v28H5zM5 24h38M18 10v14M30 24v14M11 17h1M37 31h1')],
    double:['Doppelschuss',2,1,'Chance auf eine zusätzliche Granate.','Chance',l=>8*l+' %',P('M4 16h24l10 0M4 32h24h10M38 10l8 6-8 6M38 26l8 6-8 6')],
    vamp:['Lebensraub',2,1,'Jeder Treffer heilt dich.','Heilung je Treffer',l=>(.6*l).toFixed(1),P('M24 4C16 17 10 23 10 31a14 14 0 0 0 28 0c0-8-6-14-14-27zM18 32q1 6 7 7')],
    chain:['Kettenblitz',3,1,'Treffer springen auf bis zu zwei Gegner über.','Chance',l=>4*l+' %',P('M8 8a5 5 0 1 0 .1 0M40 12a5 5 0 1 0 .1 0M24 36a5 5 0 1 0 .1 0M13 13l12 1-5 8 14-7M22 20l2 16')],
    turret:['Turmantrieb',0,.8,'Der Turm dreht sich schneller.','Drehtempo',l=>'+'+10*l+' %',P('M24 10a14 14 0 1 1-13 9M11 8v11h11')],
    boss:['Boss-Jäger',3,1,'Mehr Schaden gegen Bosse.','Boss-Schaden',l=>'+'+6*l+' %',P('M6 36L4 12l12 10 8-16 8 16 12-10-2 24zM8 43h32')]
  };
  const icon=(k,c)=>`<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" style="flex:none">${UPS[k][6]}</svg>`;
  const OLD={dmg:'gun',hp:'armor',spd:'engine',rof:'loader',turret:'turret'};
  const lv=k=>Math.max(0,Math.min(10,Math.floor(Math.max((save.tup?.[save.tank]||{})[k]||0,(save.up||{})[k]||0,(save.tune?.[save.tank]||{})[OLD[k]]||0))));
  const stats=()=>save.st=save.st||{wave:0,bosses:0,kills:0,waves:0,rounds:0};
  const price=k=>Math.round(COST[lv(k)]*UPS[k][2]*RAR[UPS[k][1]][2]/10)*10;
  const unlocked=k=>lv(k)>0||(stats().wave>=RAR[UPS[k][1]][3]&&stats().bosses>=RAR[UPS[k][1]][4]);
  function buyUp(k){
    if(!UPS[k]||lv(k)>=10||!unlocked(k))return;
    const c=price(k); if(save.credits<c)return 'Nicht genug Schrott';
    save.credits-=c; save.tup={...save.tup,[save.tank]:{...save.tup?.[save.tank],[k]:lv(k)+1}}; persist(); sfx('perk');
  }
  // Aufgaben: [Zähler, Ziel, Schrott, Text]
  const TASKS={
    day:[['kills',100,400,'Besiege 100 Gegner'],['waves',10,400,'Überlebe 10 Wellen'],['bosses',1,350,'Besiege 1 Boss']],
    week:[['kills',600,2000,'Besiege 600 Gegner'],['bosses',3,1500,'Besiege 3 Bosse'],['rounds',5,1200,'Spiele 5 vollständige Runden']],
    once:[['kills',1000,3000,'Mission: 1.000 Gegner besiegen'],['bosses',10,5000,'Mission: 10 Bosse besiegen'],['waves',100,4000,'Mission: 100 Wellen überleben'],['clean',5,1500,'Herausforderung: 5 Wellen ohne Schaden']]
  };
  function periods(){
    const n=new Date(), d=Math.floor((n.getTime()-n.getTimezoneOffset()*6e4)/864e5), keys={day:d,week:Math.floor((d+3)/7),once:0};
    save.ch=save.ch||{};
    // nur vorwärts: Uhr zurückstellen setzt nichts neu
    for(const p in keys) if(!save.ch[p]||keys[p]>save.ch[p].key) save.ch[p]={key:keys[p],n:{},done:{}};
  }
  function pay(c){save.credits+=c; if(G)G.earned+=c;}
  function count(k,v=1){
    periods(); if(k in stats())stats()[k]+=v;
    for(const p in TASKS){const s=save.ch[p]; s.n[k]=(s.n[k]||0)+v;
      TASKS[p].forEach((t,i)=>{if(!s.done[i]&&(s.n[t[0]]||0)>=t[1]){s.done[i]=1;pay(t[2]);}});}
  }
  const MAXLV=50, MAXPR=10;
  const xpFor=l=>(l-1)*100+10*(l-1)*(l-2);
  const tankXp=id=>(save.txp||{})[id]||0;
  const tankLv=id=>{let l=1;while(l<MAXLV&&tankXp(id)>=xpFor(l+1))l++;return l;};
  const prOf=id=>(save.prestige||{})[id]||0;
  function levelPanel(){
    const id=save.tank,l=tankLv(id),p=prOf(id),max=l>=MAXLV;
    return `<div class="setting-row" style="flex-wrap:wrap;gap:6px"><span><b>${tankName(id)}</b>: Stufe ${l}/${MAXLV}, Prestige ${p}</span><span>Online-Punkte: ${save.points||0}</span>
      <progress style="width:100%" max="${max?1:xpFor(l+1)-xpFor(l)}" value="${max?1:tankXp(id)-xpFor(l)}"></progress>
      ${max&&p<MAXPR?'<button class="btn primary" id="prBtn">Prestige aufsteigen</button>':`<small>Ab Stufe ${MAXLV} kannst du Prestige aufsteigen.</small>`}</div>`;
  }
  function prestigeUp(){
    const id=save.tank;
    if(tankLv(id)<MAXLV||prOf(id)>=MAXPR)return;
    ask('Stufe auf 1 zurücksetzen? Du erhältst dauerhaft +10 % EP und Punkte für diesen Panzer.',()=>{
    save.prestige={...save.prestige,[id]:prOf(id)+1}; save.txp={...save.txp,[id]:0}; persist(); sfx('perk'); menu();});
  }
  function xpToast(gain,up){
    let el=document.getElementById('xpToast');
    if(!el){el=document.createElement('div');el.id='xpToast';document.body.appendChild(el);
      el.style.cssText='position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 70px);transform:translateX(-50%);z-index:90;pointer-events:none;width:min(320px,80vw);padding:8px 12px;border-radius:8px;background:#10140fe6;color:#e4e6d6;text-align:center';}
    const l=tankLv(save.tank),max=l>=MAXLV;
    el.style.border='2px solid '+(up?'#ffb020':'#4a5a3a');
    el.innerHTML=`<b>${up?'Level up! Stufe '+l:'Stufe '+l}</b> · +${gain} EP<progress style="width:100%" max="${max?1:xpFor(l+1)-xpFor(l)}" value="${max?1:tankXp(save.tank)-xpFor(l)}"></progress><small>${max?'Maximalstufe: Prestige im Hangar':tankXp(save.tank)-xpFor(l)+' / '+(xpFor(l+1)-xpFor(l))+' EP'}</small>`;
    el.hidden=false; clearTimeout(xpToast.t); xpToast.t=setTimeout(()=>el.hidden=true,up?3500:2200);
    if(up)sfx('perk');
  }
  function waveDone(){
    const id=save.tank, bonus=1+.1*prOf(id);
    const before=tankLv(id), gain=Math.round((20+10*G.wave)*bonus);
    save.txp={...save.txp,[id]:tankXp(id)+gain};
    xpToast(gain,tankLv(id)>before);
    save.points=(save.points||0)+Math.round(10*G.wave*diff()[3]*bonus);
    persist();
    addXp(20+10*G.wave); count('waves'); if(!G.hit)count('clean'); G.hit=false; pay(30+10*G.wave);
    if(G.wave>stats().wave){stats().wave=G.wave;pay(150);}
  }
  function applyUps(p){
    const tl=tankLv(save.tank)-1; p.dmg*=1+.01*tl; p.maxHp*=1+.01*tl; p.dmg*=1+.06*lv('dmg'); p.rof*=1+.04*lv('rof'); p.spd*=1+.03*lv('spd'); p.maxHp*=1+.07*lv('hp');
    p.range=1+.06*lv('range'); p.blast=1+.06*lv('blast'); p.vamp+=.6*lv('vamp');
    G.trav=1+.1*lv('turret'); G.dr=1-(1-G.dr)*(1-.025*lv('def')); G.shield=Math.max(G.shield||0,.6*lv('plate'));
  }
  const luck=(k,f)=>Math.random()<f*lv(k);
  function hitDamage(e,d){
    if(e.isBoss)d*=1+.06*lv('boss');
    if(Math.random()<.05+.02*lv('critc'))d*=1.5+.15*lv('critd');
    if(luck('chain',.04)){
      G.enemies.filter(o=>o!==e&&o.hp>0&&Math.hypot(o.x-e.x,o.y-e.y)<260).slice(0,2).forEach(o=>{o.hp-=d*.5;G.rings.push({x:o.x,y:o.y,r:0,maxR:36,life:.25,maxLife:.25,col:'#9fe8ff'});});
    }
    return d;
  }
  function upHtml(view){
    periods(); const st=stats();
    const CATS={ups0:['dmg','rof','reload','critc','critd','ammo','pierce','double','chain','boss'],ups1:['hp','def','plate','vamp'],ups2:['turret','spd','range','blast','special']};
    const cards=Object.entries(UPS).filter(([k])=>(CATS[view]||[]).includes(k)).map(([k,u])=>{const l=lv(k),r=RAR[u[1]],open=unlocked(k),max=l>=10;
      return `<div style="border:2px solid ${r[1]};border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;background:#0005">
      <div style="display:flex;gap:10px;align-items:center">${icon(k,r[1])}<div><strong>${u[0]}</strong><br><small style="color:${r[1]}">${r[0]}</small></div></div>
      <small>${u[3]}</small><div>${max?'Level 10 (Maximum)':`Level ${l} → Level ${l+1}`}</div>
      <small>Aktuell (${u[4]}): ${u[5](l)}${max?'':`<br><b>Nach dem Kauf: ${u[5](l+1)}</b>`}</small>
      <progress max="10" value="${l}" style="width:100%;accent-color:${r[1]}"></progress>
      <button class="btn primary" data-up="${k}" style="margin-top:auto;font-size:15px${max||!open||save.credits<price(k)?';opacity:.45':''}" ${max||!open||save.credits<price(k)?'disabled':''}>${max?'Voll ausgebaut':!open?`Ab Welle ${r[3]}${r[4]?` + ${r[4]} Boss(e)`:''}`:`Kaufen: ${price(k)} Schrott`}</button></div>`;}).join('');
    const tasks=[['day','Heute'],['week','Diese Woche'],['once','Missionen']].map(([p,n])=>`<strong>${n}</strong>`+TASKS[p].map((t,i)=>{const s=save.ch[p];return `<div class="setting-row"><span>${s.done[i]?'✓ ':''}${t[3]}</span><span>${Math.min(t[1],s.n[t[0]]||0)}/${t[1]} · ${t[2]} ${ICONS.coin}</span></div>`;}).join('')).join('');
    if(view==='tasks')return `<div class="camos-box">${tasks}</div>`;
    return `<div class="controls-hint">Gilt für ${tankName(save.tank)}. Rekordwelle: ${st.wave} · Bosse: ${st.bosses}</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px">${cards}</div>`;
  }

