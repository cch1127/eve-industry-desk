const { app, BrowserWindow, ipcMain, shell, clipboard, Notification, Tray, Menu, nativeImage, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const http = require('http');

const UA = 'EVE-Industry-Desk/1.0 (desktop app)';
let win, tray = null, closeToTray = false;
app.setAppUserModelId('net.eveindustrydesk.app'); // needed for Windows notifications
if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => showWin());
function showWin() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 900, minHeight: 600,
    backgroundColor: '#07090b', title: 'EVE Industry Desk',
    icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: false }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('close', e => { if (closeToTray && !app.isQuitting) { e.preventDefault(); win.hide(); } });
  // Any link with target=_blank opens in the user's normal browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); }
  });
}

// ---- network (runs in Node, so no browser CORS limits) ----
ipcMain.handle('http', async (_e, { url, method, body, headers }) => {
  const r = await fetch(url, {
    method: method || (body != null ? 'POST' : 'GET'),
    body: body ?? undefined,
    headers: { 'User-Agent': UA, ...(headers || {}) },
    signal: AbortSignal.timeout(90000)
  });
  return { status: r.status, body: await r.text() };
});

ipcMain.handle('download', async (_e, { url, file }) => {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(300000) });
  if (r.ok) await fs.writeFile(file, Buffer.from(await r.arrayBuffer()));
  return r.status;
});

ipcMain.handle('open-external', (_e, url) => {
  if (/^https:\/\//.test(url)) return shell.openExternal(url);
});

const mainLog = (level, msg) => { try { win && !win.isDestroyed() && win.webContents.send('main-log', level, msg); } catch {} };
process.on('uncaughtException', e => mainLog('error', 'Main process: ' + (e && e.stack || e)));

ipcMain.handle('open-path', async (_e, dir) => {
  const err = await shell.openPath(dir);
  if (err) throw new Error(err);
});

ipcMain.handle('copy', (_e, text) => { clipboard.writeText(String(text)); return true; });

// ---- EVE SSO callback: a tiny one-shot server on localhost ----
let ssoServer = null;
ipcMain.handle('sso-listen', (_e, port) => new Promise((resolve, reject) => {
  if (ssoServer) { try { ssoServer.close(); } catch {} ssoServer = null; }
  const page = '<!doctype html><html><body style="font-family:Segoe UI,sans-serif;background:#0b1016;color:#dbe6ee;padding:48px"><h2>Logged in to EVE Industry Desk</h2><p>You can close this tab and go back to the app.</p></body></html>';
  const srv = http.createServer((req, res) => {
    if (!req.url.startsWith('/callback')) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(page);
    const q = req.url.slice(req.url.indexOf('?'));
    setTimeout(() => { try { srv.close(); } catch {} if (ssoServer === srv) ssoServer = null; }, 500);
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    resolve(q);
  });
  srv.on('error', reject);
  srv.listen(port, '127.0.0.1');
  ssoServer = srv;
  setTimeout(() => { if (ssoServer === srv) { srv.close(); ssoServer = null; reject(new Error('Login timed out')); } }, 10 * 60e3);
}));

// ---- One-click EVE SSO: CCP's login page in an app window; we catch the redirect ----
let ssoWin = null;
ipcMain.handle('sso-window', (_e, { url, callback }) => new Promise((resolve, reject) => {
  if (!/^https:\/\/login\.eveonline\.com\//.test(url)) return reject(new Error('Bad login URL'));
  if (ssoWin && !ssoWin.isDestroyed()) ssoWin.close();
  let done = false;
  const w = new BrowserWindow({
    width: 640, height: 920, minWidth: 480, minHeight: 600, parent: win, title: 'Log in with EVE Online: pick a character, then click Authorize',
    backgroundColor: '#07090b', autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { partition: 'persist:evesso', contextIsolation: true, sandbox: true }
  });
  ssoWin = w;
  const catchCb = (e, target) => {
    if (target && target.startsWith(callback)) {
      e.preventDefault();
      if (!done) { done = true; resolve(target.slice(target.indexOf('?'))); }
      setImmediate(() => { if (!w.isDestroyed()) w.close(); });
    }
  };
  w.webContents.on('will-redirect', catchCb);
  w.webContents.on('did-navigate', (_e, u) => mainLog('info', 'Login window at ' + u));
  w.webContents.on('did-fail-load', (_e, code, desc, u) => { if (!done) mainLog('warn', 'Login window failed to load ' + u + ': ' + desc + ' (' + code + ')'); });
  w.webContents.on('did-finish-load', async () => {
    // On the authorize page, bring the Authorize button into view and note what the page says
    try {
      if (/authorizeapp|\/oauth\/authorize/.test(w.webContents.getURL())) {
        const r = await w.webContents.executeJavaScript(`(()=>{const b=[...document.querySelectorAll('button,input[type=submit],a')].find(x=>/^\\s*authori[sz]e\\s*$/i.test(x.textContent||x.value||''));if(b){b.scrollIntoView({block:'center'});b.style.outline='3px solid #3fc1c9';b.style.outlineOffset='3px'}return (b?'Authorize button found':'Authorize button not found')+' · page says: '+(document.body?document.body.innerText.replace(/\\s+/g,' ').slice(0,240):'')})()`);
        mainLog('info', 'Login window: ' + r);
      }
    } catch (e) { mainLog('warn', 'Login window check failed: ' + e.message); }
    // CCP shows errors (like a callback mismatch) as a JSON page: put it in the logs
    try {
      const t = await w.webContents.executeJavaScript('document.body ? document.body.innerText.slice(0, 400) : ""');
      if (/^\s*\{[\s\S]*"error"/.test(t)) mainLog('error', 'EVE login error: ' + t.replace(/\s+/g, ' '));
    } catch {}
  });
  w.webContents.on('will-navigate', catchCb);
  // Pop-ups from the login page (e.g. help links) go to the normal browser
  w.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https:\/\//.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  w.on('closed', () => { if (ssoWin === w) ssoWin = null; if (!done) { done = true; reject(new Error('cancelled')); } });
  w.loadURL(url);
}));

// ---- EVE static data: stream CCP's SDE tables and keep only what the app needs ----
const readline = require('readline');
const { Readable } = require('stream');
const SDE_INDEX = 'https://sde.evetech.net/tranquility/latest/';
const sdeProgress = t => { try { win && !win.isDestroyed() && win.webContents.send('sde-progress', t); } catch {} };
async function eachLine(url, label, fn) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(600000) });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + url);
  const rl = readline.createInterface({ input: Readable.fromWeb(r.body), crlfDelay: Infinity });
  let n = 0;
  for await (const line of rl) {
    if (!line.trim()) continue;
    fn(JSON.parse(line));
    if (++n % 5000 === 0) sdeProgress('Reading ' + label + '… ' + n.toLocaleString());
  }
  mainLog('info', 'SDE ' + label + ': ' + n + ' records');
  return n;
}
ipcMain.handle('sde-build', async () => {
  const ir = await fetch(SDE_INDEX, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
  if (!ir.ok) throw new Error('HTTP ' + ir.status + ' for ' + SDE_INDEX);
  const idx = await ir.json();
  const url = t => { const e = idx.tables && idx.tables[t]; if (!e || !e.jsonl) throw new Error('SDE has no table ' + t); return e.jsonl.url; };
  const products = [], mats = {}, times = {}, names = {}, systems = [], bsk = {}, gates = [], rsch = {}, sdog = {};
  const inv = {}, groups = {}, cats = {}, tg = {}, tv = {}, tp = {}, tech = {}, pub = {}, mkt = {}, reproc = {}, schem = {}, dec = {};
  const en = x => x && typeof x === 'object' ? (x.en || Object.values(x)[0]) : x;
  sdeProgress('Downloading item groups…');
  await eachLine(url('categories'), 'categories', c => { cats[c.categoryID ?? c._key] = en(c.name); });
  await eachLine(url('groups'), 'groups', g => { groups[g.groupID ?? g._key] = [en(g.name), g.categoryID]; });
  sdeProgress('Downloading blueprints…');
  await eachLine(url('blueprints'), 'blueprints', b => {
    const bp = b.blueprintTypeID ?? b._key, A = b.activities || {};
    for (const [an, act] of [['manufacturing', 1], ['reaction', 11], ['reactions', 11]]) {
      const a = A[an];
      if (!a || !a.products || !a.products.length) continue;
      for (const p of a.products) products.push([p.typeID, bp, act, p.quantity]);
      mats[bp + ':' + act] = (a.materials || []).map(m => [m.typeID, m.quantity]);
      times[bp + ':' + act] = a.time || 0;
      if (a.skills && a.skills.length) bsk[bp + ':' + act] = a.skills.map(k => [k.typeID, k.level || 1]);
    }
    { const rm = A.research_material, rt = A.research_time, cp = A.copying;
      if (rm || rt || cp) rsch[bp] = [rm && rm.time || 0, rt && rt.time || 0, cp && cp.time || 0, b.maxProductionLimit || 0]; }
    const iv = A.invention;
    if (iv && iv.products && iv.products.length) inv[bp] = {
      mats: (iv.materials || []).map(m => [m.typeID, m.quantity]),
      products: iv.products.map(p => [p.typeID, p.quantity, p.probability || 0]),
      skills: (iv.skills || []).map(k => k.typeID), time: iv.time || 0
    };
  });
  sdeProgress('Downloading item names…');
  const decGroup = new Set(Object.entries(groups).filter(([, g]) => /decryptor/i.test(g[0] || '')).map(([id]) => +id));
  await eachLine(url('types'), 'item names', t => {
    const id = t.typeID ?? t._key, n = en(t.name);
    if (id == null || !n) return;
    names[id] = n;
    if (t.groupID != null) tg[id] = t.groupID;
    const vol = t.packagedVolume ?? t.volume; if (vol) tv[id] = vol;
    if (t.portionSize && t.portionSize !== 1) tp[id] = t.portionSize;
    if (t.techLevel && t.techLevel > 1) tech[id] = t.techLevel;
    if (t.published) pub[id] = 1;
    if (t.marketGroupID) mkt[id] = 1;
    if (decGroup.has(t.groupID) && t.description) {
      const d = en(t.description) || '';
      const num = re => { const m = re.exec(d); return m ? parseFloat(m[1]) : 0; };
      dec[id] = { prob: 1 + num(/Probability Multiplier:\s*([+-]?\d+(?:\.\d+)?)%/i) / 100, runs: num(/Max\.? Run Modifier:\s*([+-]?\d+)/i),
                  me: num(/Material Efficiency Modifier:\s*([+-]?\d+)/i), te: num(/Time Efficiency Modifier:\s*([+-]?\d+)/i) };
    }
  });
  sdeProgress('Downloading reprocessing yields…');
  await eachLine(url('typeMaterials'), 'reprocessing', r => { if (r.materials && r.materials.length) reproc[r.typeID ?? r._key] = r.materials.map(m => [m.materialTypeID, m.quantity]); });
  sdeProgress('Downloading planetary schematics…');
  await eachLine(url('planetSchematics'), 'PI schematics', r => {
    const ty = r.types || [], out = ty.find(x => !x.isInput);
    schem[r.schematicID ?? r._key] = { n: en(r.name), cycle: r.cycleTime, in: ty.filter(x => x.isInput).map(x => [x.typeID, x.quantity]), out: out ? [out.typeID, out.quantity] : null };
  });
  sdeProgress('Downloading solar systems…');
  await eachLine(url('mapSolarSystems'), 'solar systems', s => {
    const n = s.name && typeof s.name === 'object' ? s.name.en : s.name;
    systems.push([s.solarSystemID ?? s._key, n, s.securityStatus ?? s.security ?? 0, s.regionID]);
  });
  // skills: rank, primary/secondary attribute and prerequisites (for training times and skill plans)
  if (idx.tables && idx.tables.typeDogma) {
    const isSkill = new Set(Object.keys(tg).filter(k => groups[tg[k]] && groups[tg[k]][1] === 16).map(Number));
    sdeProgress('Downloading skill data…');
    await eachLine(url('typeDogma'), 'skill data', r => {
      const id = r.typeID ?? r._key; if (!isSkill.has(+id)) return;
      const a = {}; for (const x of r.dogmaAttributes || []) a[x.attributeID] = x.value;
      const pre = [[182, 277], [183, 278], [184, 279], [1285, 1286], [1289, 1287], [1290, 1288]].filter(([s]) => a[s]).map(([s, l]) => [a[s], a[l] || 1]);
      sdog[id] = [a[275] || 1, a[180] || 0, a[181] || 0, pre];
    });
  }
  if (idx.tables && idx.tables.mapStargates) {
    sdeProgress('Downloading stargates…');
    const seen = new Set();
    await eachLine(url('mapStargates'), 'stargates', g => {
      const a = g.solarSystemID, b = g.destination && g.destination.solarSystemID;
      if (!a || !b) return; const k = a < b ? a + ':' + b : b + ':' + a;
      if (!seen.has(k)) { seen.add(k); gates.push(a < b ? [a, b] : [b, a]); }
    });
  }
  if (!products.length) throw new Error('SDE blueprints table had no manufacturing data');
  return { v: 5, bsk, gates, rsch, sdog, build: idx.buildNumber, release: idx.release, products, mats, times, names, systems, inv, groups, cats, tg, tv, tp, tech, pub, mkt, reproc, schem, dec };
});

// ---- notifications and system tray ----
ipcMain.handle('notify', (_e, { title, body }) => {
  if (!Notification.isSupported()) return false;
  const n = new Notification({ title: String(title).slice(0, 120), body: String(body).slice(0, 300), icon: path.join(__dirname, 'icon.png') });
  n.on('click', showWin); n.show(); return true;
});
ipcMain.handle('tray-tip', (_e, t) => { if (tray) tray.setToolTip(String(t || 'EVE Industry Desk').slice(0, 127)); return true; });
ipcMain.handle('set-tray', (_e, on) => {
  closeToTray = !!on;
  if (on && !tray) {
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 }));
    tray.setToolTip('EVE Industry Desk');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open EVE Industry Desk', click: showWin },
      { label: 'Sync all pilots now', click: () => { win && win.webContents.send('tray-sync'); } },
      { type: 'separator' },
      { label: 'Quit', click: () => { app.isQuitting = true; app.quit(); } }
    ]));
    tray.on('click', showWin);
  } else if (!on && tray) { tray.destroy(); tray = null; }
  return true;
});
app.on('before-quit', () => { app.isQuitting = true; });

// ---- automatic updates from GitHub Releases (installed copy only) ----
let updater = null, updateState = { state: 'idle' };
function sendUpdate(state, extra) { updateState = Object.assign({ state }, extra || {}); if (win && !win.isDestroyed()) win.webContents.send('update', updateState); }
function setupUpdates() {
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) return; // portable .exe can't self-update
  try { updater = require('electron-updater').autoUpdater; } catch (e) { return; }
  updater.autoDownload = true; updater.autoInstallOnAppQuit = true;
  updater.on('checking-for-update', () => sendUpdate('checking'));
  updater.on('update-available', i => sendUpdate('downloading', { version: i.version, percent: 0 }));
  updater.on('update-not-available', () => sendUpdate('current', { version: app.getVersion() }));
  updater.on('download-progress', p => sendUpdate('downloading', { version: updateState.version, percent: Math.round(p.percent || 0) }));
  updater.on('update-downloaded', i => sendUpdate('ready', { version: i.version }));
  updater.on('error', e => { sendUpdate('error', { message: String(e && e.message || e).slice(0, 300) }); if (win && !win.isDestroyed()) win.webContents.send('main-log', 'warn', 'Update check failed: ' + (e && e.message || e)); });
  const check = () => updater.checkForUpdates().catch(() => {});
  setTimeout(check, 8000); setInterval(check, 4 * 3600 * 1000);
}
ipcMain.handle('app-version', () => app.getVersion());
// settings backup: save / open a file the user picks
ipcMain.handle('backup-save', async (_e, { name, data }) => {
  const r = await dialog.showSaveDialog(win, { title: 'Save backup', defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: 'EVE Industry Desk backup', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null; await fs.writeFile(r.filePath, String(data), 'utf8'); return r.filePath;
});
ipcMain.handle('backup-open', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Restore backup', properties: ['openFile'], filters: [{ name: 'EVE Industry Desk backup', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return null; const st = await fs.stat(r.filePaths[0]); if (st.size > 20e6) throw new Error('That file is too big to be a backup');
  return fs.readFile(r.filePaths[0], 'utf8');
});
// Uninstall and wipe: delete everything the app stored, then run the Windows uninstaller (installed copy) and quit.
ipcMain.handle('uninstall-wipe', async () => {
  const os = require('os'), fsSync = require('fs'), { spawn } = require('child_process');
  const dirs = [path.join(os.homedir(), '.eve-industry-desk'), app.getPath('userData'), path.join(process.env.LOCALAPPDATA || '', 'eve-industry-desk-updater')];
  for (const d of dirs) { try { await fs.rm(d, { recursive: true, force: true, maxRetries: 3 }); } catch (e) {} }
  const un = path.join(path.dirname(process.execPath), 'Uninstall EVE Industry Desk.exe');
  const installed = app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR && fsSync.existsSync(un);
  if (installed) {
    // wait a moment so this window has closed before the uninstaller starts
    spawn('cmd.exe', ['/c', 'ping -n 3 127.0.0.1 >nul & start "" "' + un + '" /S'], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
  app.isQuitting = true; if (tray) { tray.destroy(); tray = null; }
  setTimeout(() => app.exit(0), 300);
  return { installed };
});
ipcMain.handle('update-state', () => updateState);
ipcMain.handle('update-check', async () => { if (!updater) return { state: 'unsupported' }; try { await updater.checkForUpdates(); } catch (e) { sendUpdate('error', { message: String(e.message || e) }); } return updateState; });
ipcMain.handle('update-install', () => { if (updater && updateState.state === 'ready') { app.isQuitting = true; updater.quitAndInstall(true, true); } return true; });

app.whenReady().then(() => { Menu.setApplicationMenu(null); createWindow(); setupUpdates(); }); // no hidden menu: the app handles its own zoom keys
app.on('window-all-closed', () => app.quit());
