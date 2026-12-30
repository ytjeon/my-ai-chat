import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, Menu, shell, dialog } from 'electron';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

let mainWindow = null;
let backendHandle = null;

// Enforce single instance so double-clicking the app focuses the existing window
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

async function bootBackend() {
  const userDataDir = app.getPath('userData');
  process.env.DB_PATH = path.join(userDataDir, 'chat.db');
  process.env.FRONTEND_DIST_DIR = path.join(projectRoot, 'frontend', 'dist');

  const { startServer } = await import('../backend/dist/server.js');
  return startServer({
    port: 0, // Bind an ephemeral free port on localhost to avoid conflicts
    host: '127.0.0.1',
    frontendDistDir: process.env.FRONTEND_DIST_DIR,
  });
}

function createWindow(startUrl) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 820,
    minHeight: 600,
    title: 'Gemma 4 Chat',
    backgroundColor: '#131314',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Hide default File/Edit menu bar on Windows for a clean native app look (Alt still toggles if needed)
  if (process.platform === 'win32') {
    Menu.setApplicationMenu(null);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Open external links in the user's default OS browser instead of inside Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.loadURL(startUrl);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    const devUrl = process.env.ELECTRON_DEV_URL;
    if (devUrl) {
      createWindow(devUrl);
    } else {
      backendHandle = await bootBackend();
      createWindow(backendHandle.url);
    }
  } catch (err) {
    console.error('[Electron] Startup failed:', err);
    dialog.showErrorBox(
      'Gemma 4 Chat 시작 오류',
      `앱을 시작하는 중 오류가 발생했습니다.\n\n${err instanceof Error ? err.message : String(err)}`
    );
    app.quit();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const targetUrl = process.env.ELECTRON_DEV_URL ?? backendHandle?.url;
      if (targetUrl) createWindow(targetUrl);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  if (backendHandle) {
    try {
      await backendHandle.close();
    } catch {
      // ignore close error on shutdown
    }
    backendHandle = null;
  }
});
