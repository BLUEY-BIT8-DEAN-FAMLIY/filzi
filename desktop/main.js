const { app, BrowserWindow, Menu, shell } = require('electron')

const SITE = 'https://bluey-bit8-dean-famliy.github.io/filzi/'

// Google blocks OAuth in windows that identify as Electron — present as plain Chrome
app.userAgentFallback = app.userAgentFallback.replace(/\s(FILZI|filzi-desktop|Electron)\/[\d.]+/g, '')

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    autoHideMenuBar: true,
    backgroundColor: '#0f172a',
    webPreferences: { contextIsolation: true },
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  win.loadURL(SITE)
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
