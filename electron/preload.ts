// The only bridge between the app and the main process. It runs isolated from
// the app, which only sees what is exposed here.
import { contextBridge, ipcRenderer } from 'electron';

import type { DesktopBridge } from '../src/db/desktop-bridge';
import { GET_DATABASE_KEY } from './channels';

const bridge: DesktopBridge = {
  getDatabaseKey: (request) => ipcRenderer.invoke(GET_DATABASE_KEY, request),
};

contextBridge.exposeInMainWorld('mycDesktop', bridge);
