'use strict';
// Eigene Anpassungen (Schussfarbe, Büsche, Wackeln, Vibration) und übersetzte Meldungen
const CUSTOM = {
  shot:  { n: ['Schussfarbe','Shot color','Color de disparo','Couleur des tirs'], v: [null,'#7ee8ff','#7cff5a','#ff6bd6','#ffffff'], t: ['●','●','●','●','●'] },
  bushes:{ n: ['Büsche','Bushes','Arbustos','Buissons'], v: [22,32,10], t: ['● ●','● ● ●','●'] },
  shake: { n: ['Bildwackeln','Screen shake','Temblor de pantalla','Secousses'], v: [true,false], t: ['✓','✗'] },
  vib:   { n: ['Vibration (Android)','Vibration (Android)','Vibración (Android)','Vibration (Android)'], v: [true,false], t: ['✓','✗'] }
};
const langIdx = () => Math.max(0, ['de','en','es','fr'].indexOf(save.lang));
const customIdx = k => Math.max(0, CUSTOM[k].v.indexOf(save[k] === undefined ? CUSTOM[k].v[0] : save[k]));
const customHtml = () => Object.entries(CUSTOM).map(([k, c]) => `<div class="setting-row"><span>${c.n[langIdx()]}</span><button class="icon-btn" data-custom="${k}" ${k === 'shot' ? `style="color:${c.v[customIdx(k)] || '#ffae1a'}"` : ''}>${c.t[customIdx(k)]}</button></div>`).join('');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-custom]'); if (!b) return;
  const k = b.dataset.custom, v = CUSTOM[k].v;
  save[k] = v[(customIdx(k) + 1) % v.length]; persist(); menu();
});
function tl(txt) {
  const i = langIdx() - 1; if (i < 0) return txt;
  const rules = [
    [/^Welle (\d+): Boss!$/, ['Wave $1: Boss!','Oleada $1: ¡Jefe!','Vague $1 : Boss !']],
    [/^Welle (\d+): (\d+) Gegner$/, ['Wave $1: $2 enemies','Oleada $1: $2 enemigos','Vague $1 : $2 ennemis']],
    [/^(.*) ist wütend!$/, ['$1 is enraged!','¡$1 está furioso!','$1 est enragé !']],
    [/^Gegnerstärke (x.*)$/, ['Enemy strength $1','Fuerza enemiga $1','Force ennemie $1']],
    [/^Goldener Panzer.*$/, ['Golden tank! Get it','¡Tanque dorado! Atrápalo','Char doré ! Attrapez-le']],
    [/^Boss-Rush freigeschaltet!$/, ['Boss Rush unlocked!','¡Boss Rush desbloqueado!','Boss Rush débloqué !']]
  ];
  for (const [r, out] of rules) if (r.test(txt)) return txt.replace(r, out[i]);
  return txt;
}
