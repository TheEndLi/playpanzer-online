'use strict';
  // --- ENTWICKLERKONSOLE (Taste ^ oder F2) ---
  let god=false;
  // Nur dieses Konto darf die Konsole öffnen
  const ADMIN='admin';
  const isAdmin=()=>false;
  function devConsole(){
    if(!isAdmin())return;
    const old=document.getElementById('dev'); if(old){old.querySelector('#devX').click();return;}
    const resume=G&&!G.paused; if(G)G.paused=true;
    const el=document.createElement('div');el.id='dev';
    el.style.cssText='position:fixed;left:0;right:0;top:0;z-index:300;background:#000e;color:#7cff5a;font:14px monospace;padding:10px;border-bottom:2px solid #7cff5a';
    el.innerHTML='<pre id="devOut" style="max-height:40vh;overflow:auto;white-space:pre-wrap;margin:0 0 8px">help zeigt alle Befehle</pre><div style="display:flex;gap:6px"><input id="devIn" autocomplete="off" autocapitalize="off" style="flex:1;min-width:0;background:#111;color:#7cff5a;border:1px solid #7cff5a;padding:8px;font:inherit"><button class="camo-btn" id="devX">Schließen</button></div>';
    document.body.appendChild(el);
    const out=el.querySelector('#devOut'),inp=el.querySelector('#devIn');
    el.querySelector('#devX').onclick=()=>{el.remove();if(G){if(resume)G.paused=false;}else menu();};
    inp.onkeydown=ev=>{
      ev.stopPropagation(); if(ev.key==='Escape'||ev.key==='F2')return el.querySelector('#devX').click();
      if(ev.key!=='Enter')return;
      const [c,a]=inp.value.trim().toLowerCase().split(/\s+/),num=Math.max(0,Math.min(1e6,parseInt(a)||0)); inp.value='';
      const need=fn=>G?(fn(),'ok'):'Nur während einer Runde';
      const CMD={
        help:()=>'coins N · gold N · god · kill · wave N · boss · event fog|night|meteor|air · maxup · unlock · spins · speed 0.3-2',
        coins:()=>{save.credits+=num;return `+${num} Schrott`;}, gold:()=>{save.gold+=num;return `+${num} Sternkerne`;},
        god:()=>{god=!god;return 'Unverwundbar: '+(god?'an':'aus');},
        kill:()=>need(()=>G.enemies.forEach(e=>e.hp=0)),
        wave:()=>need(()=>G.wave=Math.max(1,num)),
        boss:()=>need(()=>spawnBot(true)),
        event:()=>{const x=EVENTS.find(q=>q[0]===a);return x?need(()=>G.ev={id:x,t:20,next:1}):'Unbekanntes Ereignis';},
        maxup:()=>{save.tup={...save.tup,[save.tank]:Object.fromEntries(Object.keys(UPS).map(k=>[k,10]))};return 'Alle Upgrades für '+tankName(save.tank);},
        unlock:()=>{save.unlockedTanks=Object.keys(PAINT);return 'Alle Panzer frei';},
        spins:()=>{save.slot=null;return 'Drehungen zurückgesetzt';},
        speed:()=>{save.speed=Math.max(.3,Math.min(2,parseFloat(a)||.7));return 'Tempo '+save.speed;}
      };
      out.textContent+=`\n> ${c}${a?' '+a:''}\n${Object.hasOwn(CMD,c)?CMD[c]():'Unbekannter Befehl'}`;out.scrollTop=1e6;persist();
    };
    inp.focus();
  }
  addEventListener('keydown',ev=>{
    if(ev.key==='F2'||ev.key==='^'||ev.code==='Backquote'){ev.preventDefault();devConsole();}
  });
  // Level aus allen Abschüssen, 200 Schrott je Aufstieg
