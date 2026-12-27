'use strict';
  // --- SPIELAUTOMAT (nur Spielmünzen) ---
  const art48=(c,d)=>`<svg viewBox="0 0 48 48" width="56" height="72" fill="${c}" stroke="#000" stroke-width="2" stroke-linejoin="round" style="display:block;margin:0 auto">${d}</svg>`;
  const SYM=[
    art48('#8fbf5a','<path d="M6 30h36l-4 10H10zM13 21h17v9H13zM30 23h16v4H30z"/>'),
    art48('#ff7a3d','<path d="M17 42V19c0-8 7-15 7-15s7 7 7 15v23zM17 34h14"/>'),
    art48('#4ac8ff','<path d="M24 3l6 13 15 2-11 10 3 15-13-8-13 8 3-15L3 18l15-2z"/>'),
    art48('#c58cff','<path d="M24 4l18 7v13c0 12-10 18-18 21C16 42 6 36 6 24V11z"/>'),
    art48('#ffc421','<path d="M6 36L4 12l12 10 8-16 8 16 12-10-2 24zM8 39h32v6H8z"/>')];
  const spins=()=>save.slot&&save.slot.day===today()?save.slot.n:0;
  let spinning=false;
  function slotHtml(){
    const n=spins(),r=save.slot?.r||[4,4,4];
    return `<style>@keyframes jack{50%{box-shadow:0 0 34px 8px #ffc421;transform:scale(1.04)}}.reel{width:84px;height:72px;overflow:hidden;border-radius:8px;background:linear-gradient(#000,#2c332a 50%,#000);border:2px solid #ffae1a}</style>
      <div class="camos-box" style="text-align:center"><strong>Panzer-Automat</strong><div id="machine" style="display:flex;justify-content:center;gap:8px;margin:12px auto;padding:12px;border-radius:14px;width:max-content;background:#0008">${r.map(i=>`<div class="reel"><div>${SYM[i]}</div></div>`).join('')}</div><div id="winText" style="font-size:22px;min-height:28px;color:#ffc421">${save.slot?.win?`Gewinn: ${save.slot.win} Schrott`:''}</div><button class="btn primary" id="spinBtn" style="width:100%" ${n>=5||(n&&save.credits<50)?'disabled':''}>${n>=5?'Morgen wieder':n?'Drehen: 50 Schrott':'Gratis drehen'}</button><small>Zwei gleiche: 40 · Drei gleiche: 400 · Drei Kronen: 1000 · noch ${Math.max(0,5-n)} von 5 Drehungen heute</small></div>`;
  }
  function spin(){
    const n=spins(),cost=n?50:0; if(spinning||n>=5||save.credits<cost)return;
    const r=[0,1,2].map(()=>(Math.random()*5)|0),same=new Set(r).size;
    const win=same===1?(r[0]===4?1000:400):same===2?40:0;
    save.credits+=win-cost; save.slot={day:today(),n:n+1,win,r}; persist(); spinning=true;
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('spinBtn').disabled=true; document.getElementById('winText').textContent='';
    document.querySelectorAll('.reel').forEach((reel,k)=>{
      const len=calm?1:18+k*8, dur=calm?.1:1.2+k*.6, strip=reel.firstElementChild;
      strip.innerHTML=Array.from({length:len},()=>SYM[(Math.random()*5)|0]).join('')+SYM[r[k]];
      strip.style.transition='none';strip.style.transform='translateY(0)';strip.style.filter=calm?'':'blur(1.5px)';strip.offsetHeight;
      strip.style.transition=`transform ${dur}s cubic-bezier(.15,.7,.25,1.08), filter ${dur}s ease-in`;
      strip.style.transform=`translateY(-${len*72}px)`;strip.style.filter='blur(0)';
      setTimeout(()=>{if(!save.muted&&audioCtx)tone(180+k*60,.25,'square',.08,.01);},dur*1000);
    });
    setTimeout(()=>{
      spinning=false; const m=document.getElementById('machine'); if(!m)return;
      document.getElementById('winText').textContent=win?`Gewinn: ${win} Schrott`:'Leider nichts';
      if(win){sfx('perk');if(!calm)m.style.animation=`jack .5s ${win>=400?6:2}`;}
      setTimeout(()=>{if(!G&&currentTab==='slot'&&!spinning)menu();},win>=400?3000:1200);
    },calm?200:2500);
  }
