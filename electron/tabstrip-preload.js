const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tabbar', {
  back: () => ipcRenderer.invoke('engine:hide'),
  list: () => ipcRenderer.invoke('tabs:list'),
  create: () => ipcRenderer.invoke('tabs:create'),
  activate: (id) => ipcRenderer.invoke('tabs:activate', String(id)),
  close: (id) => ipcRenderer.invoke('tabs:close', String(id)),
  onUpdate: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on('tabs:updated', listener);
    return () => ipcRenderer.removeListener('tabs:updated', listener);
  },
});
