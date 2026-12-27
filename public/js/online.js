'use strict';
// ONLINE-MODUS (Gerüst). Spätere Server-Logik gehört in Online.findMatch.
const Online = {
  ready: false,
  user() { try { return localStorage.getItem('pp_user'); } catch (_) { return null; } },
  async findMatch() { throw new Error('Noch kein Server'); }
};
function onlineHtml() {
  const u = Online.user();
  return `<div class="setting-row"><span>Konto</span><span>${u ? u.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`) : 'Nicht angemeldet'}</span></div>
    <div class="setting-row"><span>Online-Punkte</span><span>${save.points || 0}</span></div>
    <button class="btn primary" style="width:100%" onclick="location.href='online.html'">${({de:'Alle gegen alle',en:'Free for all',es:'Todos contra todos',fr:'Chacun pour soi'})[save.lang]}</button>`;
}
// Eigene Sicherheitsabfrage (confirm() ist auf veröffentlichten Seiten gesperrt)
function ask(text, yes) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:400;background:#000c;display:flex;align-items:center;justify-content:center;padding:16px;color:#e4e6d6';
  d.innerHTML = '<div class="card narrow" style="display:flex;flex-direction:column;gap:10px"><p></p><button class="btn primary">Ja</button><button class="btn">Abbrechen</button></div>';
  d.querySelector('p').textContent = text;
  const [j, n] = d.querySelectorAll('button');
  j.onclick = () => { d.remove(); yes(); };
  n.onclick = () => d.remove();
  document.body.appendChild(d);
}
// Spielstand als Text sichern und wieder laden
function backup() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:350;background:#000c;display:flex;align-items:center;justify-content:center;padding:16px;color:#e4e6d6';
  d.innerHTML = '<div class="card narrow" style="display:flex;flex-direction:column;gap:10px"><p>Zum Sichern den Text kopieren und speichern. Zum Laden einen gesicherten Text einfügen.</p><textarea rows="6" style="width:100%;user-select:text;-webkit-user-select:text"></textarea><button class="btn primary">Diesen Text laden</button><button class="btn">Schließen</button></div>';
  const t = d.querySelector('textarea'), [load_, close] = d.querySelectorAll('button');
  t.value = JSON.stringify(save);
  t.onfocus = () => t.select();
  t.onkeydown = e => e.stopPropagation();
  close.onclick = () => d.remove();
  load_.onclick = () => {
    let data;
    try { data = JSON.parse(t.value); } catch (_) {}
    if (!data || !Array.isArray(data.unlockedTanks)) return d.querySelector('p').textContent = 'Das ist kein gültiger Spielstand. Füge den ganzen Text ein.';
    ask('Aktuellen Spielstand durch diesen ersetzen?', () => { window.ppLock = true; localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); location.reload(); });
  };
  document.body.appendChild(d);
}
