
// LOKALE Anmeldung. Für den Online-Modus durch Server-Anmeldung ersetzen (api-Funktion).
(() => {
  const KEY = 'kettenreaktion_save_v5', ACC = 'pp_accounts', CUR = 'pp_user';
  const get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  const accounts = () => JSON.parse(get(ACC) || '{}');
  const hash = async t => window.crypto?.subtle ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('') : String([...t].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261));
  const user = get(CUR);
  const chip = document.createElement('button');
  chip.className = 'icon-btn';
  chip.textContent = user ? user + ' abmelden' : 'Anmelden';
  window.ppChip = chip;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:300;background:#0b0d0af2;display:none;align-items:center;justify-content:center;padding:16px;color:#e4e6d6';
  box.innerHTML = `<div class="card narrow" style="display:flex;flex-direction:column;gap:10px"><h2>Anmelden</h2>
    <input id="lName" class="icon-btn" placeholder="Spielername" maxlength="16" autocomplete="username">
    <input id="lPass" class="icon-btn" type="password" placeholder="Passwort" autocomplete="current-password">
    <small id="lMsg">Konto wird nur auf diesem Gerät gespeichert. Nimm kein Passwort, das du woanders nutzt.</small>
    <button class="btn primary" id="lIn">Anmelden</button><button class="btn" id="lNew">Konto erstellen</button><button class="btn" id="lGuest">Als Gast spielen</button></div>`;
  document.body.appendChild(box);
  const $ = s => box.querySelector(s), say = m => $('#lMsg').textContent = m;
  // Spielstand wechseln: alten beim Konto ablegen, neuen laden
  function swap(name, isNew) {
    window.ppLock = true;
    const all = accounts(), old = get(CUR);
    if (old && all[old]) all[old].save = get(KEY); else if (!old) put('pp_guest', get(KEY));
    let next = name ? all[name].save : get('pp_guest');
    if (isNew) next = JSON.stringify({ ...JSON.parse(get(KEY) || '{}'), name });
    put(ACC, JSON.stringify(all)); put(KEY, next); put(CUR, name);
    location.reload();
  }
  async function go(isNew) {
    const name = $('#lName').value.trim(), pass = $('#lPass').value;
    if (name.length < 3 || pass.length < 6) return say('Name mind. 3, Passwort mind. 6 Zeichen.');
    const all = accounts(), h = await hash(name + ':' + pass), known = Object.hasOwn(all, name);
    if (isNew) {
      if (known || name === '__proto__') return say('Dieser Name ist schon vergeben.');
      all[name] = { h, save: null }; put(ACC, JSON.stringify(all));
    } else if (!known || all[name].h !== h) return say('Name oder Passwort ist falsch.');
    swap(name, isNew);
  }
  $('#lIn').onclick = () => go(false);
  $('#lNew').onclick = () => go(true);
  $('#lGuest').onclick = () => { box.style.display = 'none'; sessionStorage.setItem('pp_skip', '1'); };
  box.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(false); };
  chip.onclick = () => user ? swap(null) : (box.style.display = 'flex');
  if (!user && !sessionStorage.getItem('pp_skip')) box.style.display = 'flex';
})();
