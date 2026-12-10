const { app, BrowserWindow, ipcMain, Menu, nativeImage, Tray } = require('electron')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { uIOhook } = require('uiohook-napi')

let mainWindow
let tray
let listening = false
let isQuitting = false

function sendStatus(status, message = '') {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('listening-status', { status, message })
  }
}

function sendInputEvent(type) {
  if (listening && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('input-sound', type)
  }
}

uIOhook.on('keydown', () => sendInputEvent('key'))
uIOhook.on('mousedown', () => sendInputEvent('click'))

function setListening(shouldListen) {
  if (shouldListen === listening) return

  if (!shouldListen) {
    uIOhook.stop()
    listening = false
    sendStatus('stopped')
    return
  }

  try {
    uIOhook.start()
    listening = true
    sendStatus('listening')
  } catch (error) {
    listening = false
    console.error('ClickTone could not start global input listening:', error)
    sendStatus('error', error instanceof Error ? error.message : String(error))
  }
}

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow()
    return
  }

  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function createTray() {
  const iconSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18">
      <path d="M2 7v4m4-7v10m4-8v6m4-9v12" fill="none" stroke="#8b70ed" stroke-linecap="round" stroke-width="2"/>
    </svg>
  `
  const icon = nativeImage.createFromDataURL(
    `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString('base64')}`
  )

  if (process.platform === 'darwin') icon.setTemplateImage(true)

  tray = new Tray(icon)
  tray.setToolTip('ClickTone çalışıyor')
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'ClickTone’u aç', click: showWindow },
    { type: 'separator' },
    { label: 'ClickTone’dan çık', click: () => app.quit() }
  ]))
  tray.on('click', showWindow)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 440,
    height: 680,
    minWidth: 380,
    minHeight: 620,
    backgroundColor: '#101116',
    title: 'ClickTone',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.loadFile(path.join(__dirname, 'index.html'))
  mainWindow.on('close', (event) => {
    if (isQuitting) return
    event.preventDefault()
    mainWindow.hide()
  })
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

ipcMain.handle('set-listening', (_event, shouldListen) => {
  if (typeof shouldListen !== 'boolean') {
    throw new TypeError('Listening state must be a boolean.')
  }
  setListening(shouldListen)
})

ipcMain.handle('get-sound', async (_event, soundName) => {
  if (soundName !== 'keyboard' && soundName !== 'mouse') {
    throw new TypeError('Unknown sound asset.')
  }
  const fileName = soundName === 'keyboard' ? 'keyboard-click.mp3' : 'mouse-click.mp3'
  const sound = await readFile(path.join(__dirname, 'assets', fileName))
  return new Uint8Array(sound)
})

app.whenReady().then(() => {
  createTray()
  createWindow()
  app.on('activate', () => {
    showWindow()
  })
})

app.on('before-quit', () => {
  isQuitting = true
  if (listening) {
    uIOhook.stop()
    listening = false
  }
  if (tray) tray.destroy()
})
