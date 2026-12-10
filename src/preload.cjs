const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('clickTone', {
  setListening: (shouldListen) => ipcRenderer.invoke('set-listening', shouldListen),
  getSound: (soundName) => ipcRenderer.invoke('get-sound', soundName),
  onStatus: (callback) => {
    ipcRenderer.on('listening-status', (_event, payload) => callback(payload))
  },
  onInput: (callback) => {
    ipcRenderer.on('input-sound', (_event, type) => callback(type))
  }
})
