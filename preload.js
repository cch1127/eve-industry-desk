const { contextBridge, ipcRenderer, webFrame } = require('electron');
const fs = require('fs/promises');
const os = require('os');

const p = f => (f.startsWith('~') ? os.homedir() + f.slice(1) : f);

contextBridge.exposeInMainWorld('desk', {
  fs: {
    readFile: (f, enc) => fs.readFile(p(f), enc),
    writeFile: (f, data, enc) => fs.writeFile(p(f), data, enc || 'utf8'),
    stat: async f => { const s = await fs.stat(p(f)); return { size: s.size, mtimeMs: s.mtimeMs }; },
    exists: f => fs.access(p(f)).then(() => true, () => false),
    mkdir: (f, o) => fs.mkdir(p(f), o).then(() => undefined),
    rm: f => fs.rm(p(f), { force: true }),
    appendFile: (f, data) => fs.appendFile(p(f), data, 'utf8')
  },
  os: { homedir: () => os.homedir(), platform: () => process.platform },
  http: req => ipcRenderer.invoke('http', req),
  download: (url, file) => ipcRenderer.invoke('download', { url, file: p(file) }),
  openExternal: url => ipcRenderer.invoke('open-external', url),
  copy: text => ipcRenderer.invoke('copy', text),
  ssoListen: port => ipcRenderer.invoke('sso-listen', port),
  ssoWindow: (url, callback) => ipcRenderer.invoke('sso-window', { url, callback }),
  openPath: dir => ipcRenderer.invoke('open-path', p(dir)),
  onMainLog: cb => ipcRenderer.on('main-log', (_e, level, msg) => cb(level, msg)),
  onSdeProgress: cb => ipcRenderer.on('sde-progress', (_e, t) => cb(t)),
  sdeBuild: () => ipcRenderer.invoke('sde-build'),
  appVersion: () => ipcRenderer.invoke('app-version'),
  updateState: () => ipcRenderer.invoke('update-state'),
  updateCheck: () => ipcRenderer.invoke('update-check'),
  updateInstall: () => ipcRenderer.invoke('update-install'),
  uninstallWipe: () => ipcRenderer.invoke('uninstall-wipe'),
  backupSave: (name, data) => ipcRenderer.invoke('backup-save', { name, data }),
  backupOpen: () => ipcRenderer.invoke('backup-open'),
  setZoom: f => webFrame.setZoomFactor(Math.min(3, Math.max(0.5, +f || 1))),
  onUpdate: cb => ipcRenderer.on('update', (_e, st) => cb(st)),
  notify: (title, body) => ipcRenderer.invoke('notify', { title, body }),
  setTray: on => ipcRenderer.invoke('set-tray', on),
  trayTip: t => ipcRenderer.invoke('tray-tip', t),
  onTraySync: cb => ipcRenderer.on('tray-sync', () => cb()),
  info: { version: require('./package.json').version, electron: process.versions.electron, platform: process.platform, arch: process.arch }
});
