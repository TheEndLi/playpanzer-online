'use strict';
  // --- HINTERGRUNDMUSIK: ruhiger Feldzug-Marsch (eigene Komposition) ---
  let beat=0, noiseBuf=null;
  function tone(f,len,type,vol,att=.05){
    const o=audioCtx.createOscillator(),g=audioCtx.createGain(),lp=audioCtx.createBiquadFilter(),n=audioCtx.currentTime;
    o.type=type;o.frequency.value=f;lp.type='lowpass';lp.frequency.value=900;
    g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+att);g.gain.exponentialRampToValueAtTime(.0001,n+len);
    o.connect(lp);lp.connect(g);g.connect(audioCtx.destination);o.start(n);o.stop(n+len);
  }
  function noise(len,freq,vol){
    if(!noiseBuf){noiseBuf=audioCtx.createBuffer(1,audioCtx.sampleRate,audioCtx.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
    const src=audioCtx.createBufferSource(),lp=audioCtx.createBiquadFilter(),g=audioCtx.createGain(),n=audioCtx.currentTime;
    src.buffer=noiseBuf;lp.type='lowpass';lp.frequency.setValueAtTime(freq,n);lp.frequency.exponentialRampToValueAtTime(80,n+len);
    g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.0001,n+len);
    src.connect(lp);lp.connect(g);g.connect(audioCtx.destination);src.start(n);src.stop(n+len);
  }
  // Kanonenschuss: Knall, tiefer Schlag und Nachhall
  function cannon(heavy){
    if(save.muted||!audioCtx)return;
    noise(.09,3500,.25); noise(heavy?.9:.55,700,.35);
    const o=audioCtx.createOscillator(),g=audioCtx.createGain(),n=audioCtx.currentTime;
    o.frequency.setValueAtTime(heavy?110:130,n);o.frequency.exponentialRampToValueAtTime(32,n+.3);
    g.gain.setValueAtTime(.5,n);g.gain.exponentialRampToValueAtTime(.0001,n+.4);
    o.connect(g);g.connect(audioCtx.destination);o.start(n);o.stop(n+.4);
  }
  const CHORDS=[[110,164.8,220],[87.3,130.8,174.6],[98,146.8,196],[82.4,123.5,164.8]];
  const HORN=[330,0,0,392,440,0,0,0,349,0,0,330,262,0,0,0,294,0,0,330,392,0,0,0,330,0,294,0,247,0,0,0];
  setInterval(()=>{
    if(!audioCtx||audioCtx.state!=='running'||save.muted||save.music===false||document.hidden)return;
    const i=beat++%64;
    if(i%16===0)CHORDS[i/16].forEach(f=>tone(f,6.5,'sawtooth',.025,1.5));
    if(i%4===0)tone(55,.4,'sine',.14,.01);
    if(G&&G.enemies.some(e=>e.rage)){tone(i%2?82:110,.25,'sawtooth',.07,.01);noise(.1,1500,.08);}
    if(i%8===4||i%16===14)noise(.12,2200,.06);
    const h=HORN[i%32]; if(h&&(i>31||!G))tone(h,1.3,'sawtooth',.035,.12);
  },400);
  addEventListener('pointerdown',ensureAudio);
  addEventListener('keydown',ensureAudio);

