import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { app, BrowserWindow, nativeTheme, net, protocol, session } from 'electron';

import { APP_ORIGIN, APP_SCHEME, CONTENT_SECURITY_POLICY, resolveAppFile } from './app-protocol';

const WEB_BUILD = path.join(__dirname, '..', 'dist');
// Loads the app from Metro, with live reload (`pnpm desktop:dev`).
const DEV_URL =
  !app.isPackaged && process.argv.includes('--dev') ? 'http://localhost:8081' : undefined;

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
  const origin = DEV_URL ?? APP_ORIGIN;
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => {
    if (!event.url.startsWith(`${origin}/`)) event.preventDefault();
  });

  void window.loadURL(`${origin}/`);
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
    createWindow();
  });
} else {
  app.quit();
}
