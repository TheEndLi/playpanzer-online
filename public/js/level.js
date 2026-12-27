'use strict';
// SPIELERLEVEL 1–100: EP, Belohnungen, Anzeige
const PMAX = 100;
const pStep = l => Math.round(10 * Math.pow(l, 1.35)) * 10;           // EP für Level l → l+1
const pTotal = l => { let s = 0; for (let k = 1; k < l; k++) s += pStep(k); return s; };
const pLevel = () => { let l = 1; while (l < PMAX && pxp() >= pTotal(l + 1)) l++; return l; };
function pxp() {
  if (save.pxp == null) { save.pxp = (stats().kills || 0) * 10; let l = 1; while (l < PMAX && save.pxp >= pTotal(l + 1)) l++; save.plv = l; }
  return save.pxp;
}
function reward(l) {
  if (l === PMAX) return { c: 50000, g: 30 };
  return { c: 100 + 20 * l + (l % 10 ? 0 : 2000), g: l % 10 ? 0 : 3 };
}
const LT_TXT = {
  de: ['Spielerlevel', 'EP bis Level', 'Nächste Belohnungen', 'Maximales Level erreicht', 'Level'],
  en: ['Player level', 'XP to level', 'Next rewards', 'Maximum level reached', 'Level'],
  es: ['Nivel de jugador', 'XP para el nivel', 'Próximos premios', 'Nivel máximo alcanzado', 'Nivel'],
  fr: ['Niveau du joueur', 'XP avant le niveau', 'Prochaines récompenses', 'Niveau maximum atteint', 'Niveau']
};
const lt = () => LT_TXT[save.lang] || LT_TXT.de;
const rewardText = r => `${r.c} ${ICONS.coin}${r.g ? ` + ${r.g} ${ICONS.gem}` : ''}`;
function addXp(n) {
  save.pxp = pxp() + Math.round(n * diff()[3]);
  const now = pLevel();
  if (now <= (save.plv || 1)) return;
  while ((save.plv || 1) < now) {
    save.plv = (save.plv || 1) + 1;
    const r = reward(save.plv);
    save.credits += r.c; save.gold = (save.gold || 0) + r.g;
  }
  persist(); sfx('perk');
  if (G) banner(`${lt()[4]} ${now}! +${reward(now).c}`, 3);
}
function levelHtml() {
  pxp();
  const l = pLevel(), max = l >= PMAX, have = max ? 1 : pxp() - pTotal(l), need = max ? 1 : pStep(l), x = lt();
  const next = [];
  for (let k = l + 1; k <= Math.min(PMAX, l + 4); k++) next.push(k);
  const big = Math.min(PMAX, Math.ceil((l + 5) / 10) * 10);
  if (!max && !next.includes(big)) next.push(big);
  return `<div class="camos-box">
    <div style="display:flex;align-items:center;gap:12px">
      <div style="width:64px;height:64px;flex:none;border-radius:50%;display:grid;place-items:center;font:900 28px sans-serif;background:conic-gradient(#7cff5a ${max ? 100 : have / need * 100}%,#333 0)"><span style="width:52px;height:52px;border-radius:50%;background:#11150e;display:grid;place-items:center">${l}</span></div>
      <div style="flex:1;min-width:0"><strong>${x[0]} ${l} / ${PMAX}</strong>
        <progress max="${need}" value="${have}" style="width:100%;accent-color:#7cff5a"></progress>
        <small>${max ? x[3] : `${have} / ${need} ${x[1]} ${l + 1}`}</small></div>
    </div>
    ${max ? '' : `<div style="margin-top:8px"><small>${x[2]}</small><div style="display:flex;gap:6px;overflow-x:auto">${next.map(k => `<div style="flex:none;padding:6px 8px;border:1px solid ${k % 10 ? '#555' : '#ffb020'};border-radius:6px;text-align:center"><b>${k}</b><br><small>${rewardText(reward(k))}</small></div>`).join('')}</div></div>`}
  </div>`;
}
// Anzeige während der Runde
function drawXp(w, h) {
  const l = pLevel(), f = l >= PMAX ? 1 : (pxp() - pTotal(l)) / pStep(l), bw = Math.min(260, w * .4), x = (w - bw) / 2;
  X.save(); X.fillStyle = '#000a'; X.fillRect(x, h - 16, bw, 8); X.fillStyle = '#7cff5a'; X.fillRect(x, h - 16, bw * f, 8);
  X.fillStyle = '#fff'; X.font = 'bold 12px sans-serif'; X.textAlign = 'center'; X.fillText(`${lt()[4]} ${l}`, w / 2, h - 20); X.restore();
}
