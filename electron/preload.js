// Workspace preload: the only host API exposed to the local Web UI.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('serapiHost', {
  showEngine: () => ipcRenderer.invoke('engine:show'),
  hideEngine: () => ipcRenderer.invoke('engine:hide'),
  loadEngine: (url) => ipcRenderer.invoke('engine:load', String(url)),
  invokeEngineApi: (method, args) => ipcRenderer.invoke('engine:api', String(method), args || []),
  lintEngine: (payload) => ipcRenderer.invoke('engine:lint', payload || {}),
  sidecar: {
    call: (method, params) => ipcRenderer.invoke('sidecar:call', String(method), params || {}),
  },
  rememberServer: (url, name) => ipcRenderer.invoke('config:remember', { url, name }),
  updateUiConfig: (patch) => ipcRenderer.invoke('config:update-ui', patch || {}),
  onEngineEvent: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on('engine:event', listener);
    return () => ipcRenderer.removeListener('engine:event', listener);
  },
  info: () => ipcRenderer.invoke('host:info'),
  checkUpdate: () => ipcRenderer.invoke('host:check-update'),
  projectInfo: () => ipcRenderer.invoke('host:project-info'),
  openExternal: (url) => ipcRenderer.invoke('host:open-external', String(url)),
  pickBackground: () => ipcRenderer.invoke('host:pick-background'),
  loadBackground: () => ipcRenderer.invoke('host:load-background'),
  saveBackground: (payload) => ipcRenderer.invoke('host:save-background', payload || {}),
  setEngineAutoClose: (enabled) => ipcRenderer.invoke('engine:auto-close', enabled !== false),
});
