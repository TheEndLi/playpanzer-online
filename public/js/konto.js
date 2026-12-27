
// Anmeldung: Konto, Spielstand und Rangliste liegen in der Datenbank auf dem Server.
(() => {
  const KEY = 'kettenreaktion_save_v5', CUR = 'pp_user', TOK = 'pp_token', REV = 'pp_rev';
  const get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} };
  const user = get(TOK) ? get(CUR) : null;
  let sent = null, checked = false; // erst hochladen, wenn der Serverstand geprüft ist
  const chip = document.createElement('button');
  chip.className = 'icon-btn';
  chip.textContent = user ? user + ' abmelden' : 'Anmelden';
  window.ppChip = chip;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:300;background:#0b0d0af2;display:none;align-items:center;justify-content:center;padding:16px;color:#e4e6d6';
  box.innerHTML = `<div class="card narrow" style="display:flex;flex-direction:column;gap:10px"><h2>Anmelden</h2>
    <input id="lName" class="icon-btn" placeholder="Spielername" maxlength="14" autocomplete="username">
    <input id="lPass" class="icon-btn" type="password" placeholder="Passwort" autocomplete="current-password">
    <small id="lMsg">Dein Konto wird online gespeichert. Nimm kein Passwort, das du woanders nutzt. Alte Geräte-Konten bitte einmal neu erstellen.</small>
    <button class="btn primary" id="lIn">Anmelden</button><button class="btn" id="lNew">Konto erstellen</button><button class="btn" id="lGuest">Als Gast spielen</button></div>`;
  document.body.appendChild(box);
  const $ = s => box.querySelector(s), say = m => $('#lMsg').textContent = m;
  const reload = () => { window.ppLock = true; location.reload(); };

  // Spielstand eines früheren Geräte-Kontos übernehmen, wenn Name und Passwort passen
  async function oldSave(name, pass) {
    try {
      const a = JSON.parse(get('pp_accounts') || '{}')[name];
      if (!a?.save || !window.crypto?.subtle) return null;
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name + ':' + pass)))].map(b => b.toString(16).padStart(2, '0')).join('');
      return h === a.h ? a.save : null;
    } catch (_) { return null; }
  }
  async function go(isNew) {
    const name = $('#lName').value.trim(), password = $('#lPass').value;
    say('Verbinde … (bis zu 1 Minute)');
    try {
      persist();
      const save = isNew ? await oldSave(name, password) || get(KEY) : undefined;
      const a = await api(isNew ? '/api/register' : '/api/login', 'POST', { name, password, save });
      put('pp_guest', get(KEY));
      window.ppLock = true;
      if (a.save) put(KEY, a.save);
      put(TOK, a.token); put(CUR, a.name); put(REV, a.rev);
      reload();
    } catch (e) { say(e.status ? e.message : 'Server nicht erreichbar.'); }
  }
  // Spielstand hochladen, sobald er sich geändert hat
  async function sync(extra) {
    if (!user || !checked || window.ppLock) return;
    persist();
    const now = get(KEY);
    if (!now || now === sent) return;
    try { const r = await api('/api/save', 'PUT', { save: now }, extra); sent = now; put(REV, r.rev); } catch (_) {}
  }
  window.ppSync = async () => { // vor einem Online-Match: neu freigeschaltete Panzer hochladen
    if (user && !checked) { try { await api('/api/me'); checked = true; } catch (_) {} }
    await sync();
  };
  async function logout() {
    await sync();
    try { await api('/api/logout', 'POST'); } catch (_) {}
    window.ppLock = true;
    put(KEY, get('pp_guest')); put(TOK, null); put(CUR, null); put(REV, null);
    reload();
  }
  $('#lIn').onclick = () => go(false);
  $('#lNew').onclick = () => go(true);
  $('#lGuest').onclick = () => { box.style.display = 'none'; sessionStorage.setItem('pp_skip', '1'); };
  box.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(false); };
  chip.onclick = () => user ? logout() : (box.style.display = 'flex');
  if (!user && !sessionStorage.getItem('pp_skip')) box.style.display = 'flex';
  if (user) {
    // Neuerer Stand von einem anderen Gerät?
    api('/api/me').then(a => {
      checked = true;
      if (a.save && a.rev > +(get(REV) || 0)) { window.ppLock = true; put(KEY, a.save); put(REV, a.rev); reload(); }
    }).catch(e => { if (e.status === 401) { put(TOK, null); reload(); } });
    setInterval(() => checked ? sync() : api('/api/me').then(() => location.reload()).catch(() => {}), 15000);
    addEventListener('pagehide', () => sync({ keepalive: true }));
  }
})();
