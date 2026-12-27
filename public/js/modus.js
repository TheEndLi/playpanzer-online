'use strict';
// Animierte Karten für die Moduswahl
const TANK_SVG = c => `<svg viewBox="0 0 90 46" width="90" height="46"><rect x="6" y="30" width="66" height="13" rx="6" fill="#15170f"/><path d="M12 30l7-10h44l9 10z" fill="${c}"/><rect x="28" y="10" width="28" height="12" rx="5" fill="${c}"/><rect x="54" y="13" width="34" height="5" rx="2" fill="${c}"/><g class="wheels" fill="#777"><circle cx="17" cy="37" r="4"/><circle cx="33" cy="37" r="4"/><circle cx="49" cy="37" r="4"/><circle cx="63" cy="37" r="4"/></g></svg>`;
function modeCard(m, tr) {
  const lock = m === 'bossrush' && !rushOpen();
  const [name, desc] = tr.modes[m];
  const color = { survival: '#7d9654', bossrush: '#b83a2e', online: '#3a7fb8' }[m];
  const attr = lock ? 'disabled' : `data-mode="${m}"`;
  return `<button class="mode-card ${m}" style="--c:${color}" ${attr}>
    <span class="scene"><span class="ground"></span><span class="mine">${TANK_SVG(color)}</span>${m === 'survival' ? '' : `<span class="foe">${TANK_SVG(m === 'online' ? '#d9a12b' : '#5a1510')}</span>`}<span class="shell"></span><span class="boom"></span></span>
    <span class="info"><b>${lock ? ICONS.lock + ' ' : ''}${name}</b><small>${desc}</small></span></button>`;
}
