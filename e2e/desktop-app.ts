import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { _electron, test as base, type ElectronApplication, type Page } from '@playwright/test';

const MAIN = path.join(__dirname, '..', 'dist-electron', 'main.js');

export type DesktopApp = { app: ElectronApplication; page: Page };

/** `launch` opens the app. Within a test, it always finds the same data. */
export const test = base.extend<{ launch: () => Promise<DesktopApp> }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires this parameter
  launch: async ({}, provide) => {
    const userData = await mkdtemp(path.join(tmpdir(), 'myc-e2e-'));
    const opened: ElectronApplication[] = [];

    await provide(async () => {
      const app = await _electron.launch({
        // The sandbox of Chromium needs permissions that CI runners don't have.
        args: [MAIN, `--user-data-dir=${userData}`, ...(process.env.CI ? ['--no-sandbox'] : [])],
      });
      opened.push(app);
      return { app, page: await app.firstWindow() };
    });

    await Promise.all(opened.map((app) => app.close().catch(() => undefined)));
    await rm(userData, { recursive: true, force: true });
  },
});

export { expect } from '@playwright/test';
