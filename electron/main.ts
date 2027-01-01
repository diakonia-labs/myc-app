import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  app,
  BrowserWindow,
  ipcMain,
  nativeTheme,
  net,
  protocol,
  safeStorage,
  session,
} from 'electron';

import type { DatabaseKeyRequest } from '../src/db/desktop-bridge';
import { APP_ORIGIN, APP_SCHEME, CONTENT_SECURITY_POLICY, resolveAppFile } from './app-protocol';
import { GET_DATABASE_KEY } from './channels';
import { getDatabaseKey } from './database-key';
import { isKeychainWeak } from './keychain';

const WEB_BUILD = path.join(__dirname, '..', 'dist');
// Loads the app from Metro, with live reload (`pnpm desktop:dev`).
const DEV_URL =
  !app.isPackaged && process.argv.includes('--dev') ? 'http://localhost:8081' : undefined;
const PAGE_ORIGIN = DEV_URL ?? APP_ORIGIN;
// `--keychain=weak` and `--keychain=strong` replace the real check, for the tests.
const KEYCHAIN = app.isPackaged
  ? undefined
  : process.argv.find((arg) => arg.startsWith('--keychain='))?.split('=')[1];

// It also names the data folder, so it can't change once the app is published.
// Development keeps its data apart from the installed app.
app.setName(app.isPackaged ? 'Manage Your Church' : 'Manage Your Church Dev');

// Workers, WebAssembly and OPFS need a secure origin, which file:// is not.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
]);

let mainWindow: BrowserWindow | null = null;

async function serveApp(request: Request): Promise<Response> {
  const file = resolveAppFile(WEB_BUILD, request.url);
  if (!file) return new Response(null, { status: 403 });
  try {
    const response = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(response.headers);
    headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return new Response(null, { status: 404 });
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 360,
    minHeight: 480,
    show: false,
    // color.bg.page in Penpot, so the window doesn't flash while it loads.
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0E1828' : '#F9F5EB',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow = window;
  window.once('ready-to-show', () => window.show());
  window.once('closed', () => {
    mainWindow = null;
  });

  // The app never leaves its own pages or opens other windows.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => {
    if (!event.url.startsWith(`${PAGE_ORIGIN}/`)) event.preventDefault();
  });

  void window.loadURL(`${PAGE_ORIGIN}/`);
}

// Two copies of the app can't share the same database.
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.on('window-all-closed', () => app.quit());

  void app.whenReady().then(() => {
    protocol.handle(APP_SCHEME, serveApp);
    // Keeping its own data is the only permission the app needs.
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) =>
      callback((permission as string) === 'persistent-storage'),
    );
    ipcMain.handle(GET_DATABASE_KEY, (event, request: Partial<DatabaseKeyRequest>) => {
      if (event.senderFrame?.origin !== PAGE_ORIGIN) throw new Error('Not allowed.');
      return getDatabaseKey(
        {
          folder: app.getPath('userData'),
          storage: safeStorage,
          isKeychainWeak: async () =>
            KEYCHAIN ? KEYCHAIN === 'weak' : isKeychainWeak(safeStorage),
        },
        {
          create: request.create === true,
          password: typeof request.password === 'string' ? request.password : undefined,
        },
      );
    });
    createWindow();
  });
} else {
  app.quit();
}
