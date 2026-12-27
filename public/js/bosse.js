'use strict';
  // --- 5 NEUE BOSSE ---  [Name, Farbe, Leben, Abklingzeit, Fähigkeit]
  const ring=(e,r,col,life=.6)=>G.rings.push({x:e.x,y:e.y,r:0,maxR:r,life,maxLife:life,col});
  const bshot=(e,a,v,col)=>G.bullets.push({x:e.x+Math.cos(a)*(e.r+8),y:e.y+Math.sin(a)*(e.r+8),vx:Math.cos(a)*v,vy:Math.sin(a)*v,dmg:e.dmg*.6,fromPlayer:false,r:7,col,life:2});
  const BOSSES=[
    ['Inferno','#ff5a1f',1,5,e=>{for(let i=0;i<16;i++)bshot(e,i*TAU/16,280,'#ff7a1f');ring(e,90,'#ff5a1f');}],
    ['Frostriese','#4fc3f7',1.2,7,(e,p,d)=>{ring(e,380,'#9fe8ff');if(d<380){G.frost=3;p.hp-=e.dmg*.4;}}],
    ['Brutmutter','#8e44ad',1.1,8,e=>{const n=6-G.enemies.filter(o=>o.drone).length;for(let i=0;i<Math.min(3,n);i++)spawnDrone();ring(e,110,'#ff4fb0');}],
    ['Phantom','#607d8b',.8,6,(e,p)=>{ring(e,70,'#cfd8dc');const a=Math.random()*TAU;e.x=Math.max(70,Math.min(WORLD_W-70,p.x+Math.cos(a)*300));e.y=Math.max(70,Math.min(WORLD_H-70,p.y+Math.sin(a)*300));resolveWalls(e);ring(e,70,'#cfd8dc');const t=Math.atan2(p.y-e.y,p.x-e.x);for(let i=-2;i<=2;i++)bshot(e,t+i*.22,330,'#cfd8dc');}],
    ['Titan','#c9a227',1.5,9,(e,p)=>{e.guard=3;e.guardHp=e.hp;e.mark={x:p.x,y:p.y,t:1.3};G.rings.push({x:p.x,y:p.y,r:0,maxR:120,life:1.3,maxLife:1.3,col:'#ff2d2d'});}]
  ];
  function bossSkill(e,dt){
    const b=BOSSES[e.kind],p=G.player;
    if(e.guard>0){e.guard-=dt;e.hp=Math.max(e.hp,e.guardHp);if(Math.random()<dt*6)ring(e,e.r+14,'#ffe27a',.25);}
    if(e.mark&&(e.mark.t-=dt)<=0){const m=e.mark;e.mark=null;if(Math.hypot(p.x-m.x,p.y-m.y)<120)p.hp-=e.dmg*1.5;areaBlast(m.x,m.y,120,30,'#ffae1a',false);G.shake=14;sfx('boom');}
    if((e.skillCd-=dt)<=0){e.skillCd=b[3];b[4](e,p,Math.hypot(p.x-e.x,p.y-e.y));}
  }

  // --- SPANNUNG: Ereignisse, Risiko, Kombos, Elite, Bossphase, Treffergefühl ---
  const EVENTS=[['fog','Nebel'],['night','Nachtkampf'],['meteor','Meteoritenregen'],['air','Luftangriff']];
  const banner=(txt,t=2.5)=>{G.msg=tl(txt);G.msgT=t;};
  const mark=(x,y,t)=>{G.marks.push({x,y,t});G.rings.push({x,y,r:0,maxR:90,life:t,maxLife:t,col:'#ff2d2d'});};
  function excite(dt){
    if(god)G.player.hp=G.player.maxHp;
    const p=G.player; G.marks=G.marks||[]; G.msgT-=dt; G.comboT-=dt; if(G.comboT<=0)G.combo=0;
    const timed=G.mode!=='survival'&&G.mode!=='bossrush';
    if(G.evW!==G.wave||(timed&&(G.evT-=dt)<=0)){
      G.evW=G.wave;G.evT=30;
      G.ev=Math.random()<.65?{id:EVENTS[(Math.random()*4)|0],t:20,next:2}:null; if(G.ev)banner('Ereignis: '+G.ev.id[1]);
    }
    const v=G.ev;
    if(v&&(v.t-=dt)>0&&(v.next-=dt)<=0){
      const r=()=>(Math.random()-.5)*500;
      if(v.id[0]==='meteor'){v.next=1.1;mark(p.x+r(),p.y+r(),1.4);}
      if(v.id[0]==='air'){v.next=5;const a=Math.random()*TAU;for(let i=-2;i<=2;i++)mark(p.x+Math.cos(a)*i*110,p.y+Math.sin(a)*i*110,1.8);}
    } else if(v&&v.t<=0)G.ev=null;
    for(const m of G.marks)if((m.t-=dt)<=0){
      if(Math.hypot(p.x-m.x,p.y-m.y)<90)p.hp-=p.maxHp*.15;
      areaBlast(m.x,m.y,90,60,'#ff8a1c',false);decal(m.x,m.y,46,false);G.shake=10;sfx('boom');
    }
    G.marks=G.marks.filter(m=>m.t>0);
    G.eliteT=(G.eliteT??25)-dt;
    if(G.eliteT<=0){G.eliteT=35+Math.random()*25;spawnBot(false);const e=G.enemies[G.enemies.length-1];e.gold=12;e.col='#ffd700';e.look=undefined;e.spd=Math.max(190,e.spd*1.15);banner('Goldener Panzer! Schnapp ihn dir');}
  }
  function flee(e,dt){
    if((e.gold-=dt)<=0){e.gone=true;e.hp=0;return true;}
    const a=Math.atan2(e.y-G.player.y,e.x-G.player.x)+Math.sin(e.gold*2);
    e.x+=Math.cos(a)*e.spd*dt;e.y+=Math.sin(a)*e.spd*dt;e.ang=a;resolveWalls(e);return true;
  }
  function rage(e,dt){
    if(!e.rage){
      if(e.hp>e.maxHp*.5)return;
      e.rage=true;e.spd*=1.35;e.rof*=1.4;e.burst=1.5;G.shake=18;G.slow=1;banner(`${G.bossName||'Boss'} ist wütend!`);ring(e,220,'#ff2d2d');
    }
    if((e.burst-=dt)<=0){e.burst=4;for(let i=0;i<10;i++)bshot(e,i*TAU/10+Math.random(),250,'#ff2d2d');}
  }
  function decal(x,y,r,wreck){G.decals=G.decals||[];G.decals.push({x,y,r,wreck});if(G.decals.length>60)G.decals.shift();}
  function loot(e,base){
    decal(e.x,e.y,e.r*1.4,!e.drone&&e.look!=='soldier');
    for(let i=0;i<14;i++){const a=Math.random()*TAU,v=60+Math.random()*220;G.particles.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:3+Math.random()*5,life:.6,maxLife:.6,col:i%2?'#ff8a1c':'#ffd23c'});}
    G.combo=(G.combo||0)+1;G.comboT=3;G.kills=(G.kills||0)+1;G.bestCombo=Math.max(G.bestCombo||0,G.combo);
    if(G.combo>1&&!save.muted&&audioCtx)tone(220+40*Math.min(G.combo,12),.3,'square',.03+.004*Math.min(G.combo,12),.01);
    let c=Math.round((base+(e.gold?150:0))*Math.min(2,1+.1*(G.combo-1)));
    if(G.risk){G.pot+=c*2;return c*2;}
    G.earned+=c;G.loot=(G.loot||0)+c;save.credits+=c;
    if(G.enemies.every(o=>o===e||o.hp<=0))G.slow=.9;
    return c;
  }
  function checkpoint(next){
    const done=G.wave-1; if(done%5){next();return;}
    G.perkChoices=[];topbar.style.display='flex';M.style.display='flex';
    const at=G.risk?G.pot:(G.loot||0);
    M.innerHTML=`<div class="card narrow" style="text-align:center"><h2>Welle ${done} geschafft</h2><p>Deine Beute: <b>${at} ${ICONS.coin}</b></p><p>Sichern beendet die Runde. Weiterspielen verdoppelt die Abschussmünzen, aber bei Zerstörung oder Abbruch ist die Beute weg.</p><button class="btn primary" id="cSafe" style="width:100%;margin-bottom:8px">Sichern und beenden</button><button class="btn" id="cRisk" style="width:100%">Riskieren und weiter</button></div>`;
    document.getElementById('cSafe').onclick=()=>{if(G.risk){save.credits+=G.pot;G.earned+=G.pot;G.pot=0;}G.over=true;G.perkChoices=null;persist();showGameOverMenu();};
    document.getElementById('cRisk').onclick=()=>{
      if(!G.risk){const m=Math.min(G.loot||0,save.credits);save.credits-=m;G.earned-=m;G.pot=m;G.risk=true;persist();}
      G.perkChoices=null;hideMenu();topbar.style.display='none';next();
    };
  }
  function weather(){
    const v=G.ev&&G.ev.id[0];
    if(v==='fog'||v==='night'){
      const R=Math.max(viewW,viewH),g=X.createRadialGradient(viewW/2,viewH/2,80,viewW/2,viewH/2,R*.55);
      g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,v==='night'?'rgba(0,4,16,.93)':'rgba(190,200,195,.85)');X.fillStyle=g;X.fillRect(0,0,viewW,viewH);
    }
    X.textAlign='center';X.font="24px 'Black Ops One', Impact";X.fillStyle='#ffd23c';
    if(G.msgT>0)X.fillText(G.msg,viewW/2,viewH*.33);
    if(G.combo>1)X.fillText(`Kombo x${G.combo}`,viewW/2,96);
    if(G.risk)X.fillText(`Beute in Gefahr: ${G.pot}`,viewW/2,124);
    X.textAlign='left';
  }
