import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { _electron, test as base, type ElectronApplication, type Page } from '@playwright/test';

const MAIN = path.join(__dirname, '..', 'dist-electron', 'main.js');

export type LaunchOptions = {
  /** Whether the system has a safe place for the key. By default, it does. */
  keychain?: 'strong' | 'weak';
  /** Language of the computer, such as `fr-FR`. By default, the real one. */
  locale?: string;
};

export type DesktopApp = { app: ElectronApplication; page: Page };

type Fixtures = {
  /** Folder with the data of the app, only for one test. */
  userData: string;
  /** Opens the app. Within a test, it always finds the same data. */
  launch: (options?: LaunchOptions) => Promise<DesktopApp>;
};

/** On Linux, the real check has to notice by itself that there is no keyring. */
function keychainArgs(keychain: 'strong' | 'weak'): string[] {
  const weakLinux = keychain === 'weak' && process.platform === 'linux';
  return [weakLinux ? '--password-store=basic' : `--keychain=${keychain}`];
}

export const test = base.extend<Fixtures>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires this parameter
  userData: async ({}, provide) => {
    const userData = await mkdtemp(path.join(tmpdir(), 'myc-e2e-'));
    await provide(userData);
    await rm(userData, { recursive: true, force: true });
  },
  launch: async ({ userData }, provide) => {
    const opened: ElectronApplication[] = [];

    await provide(async ({ keychain = 'strong', locale } = {}) => {
      const app = await _electron.launch({
        locale,
        args: [
          MAIN,
          `--user-data-dir=${userData}`,
          // Keeps the tests out of the real keychain of macOS.
          '--use-mock-keychain',
          ...keychainArgs(keychain),
          // The sandbox of Chromium needs permissions that CI runners don't have.
          ...(process.env.CI ? ['--no-sandbox'] : []),
        ],
      });
      opened.push(app);
      return { app, page: await app.firstWindow() };
    });

    await Promise.all(opened.map((app) => app.close().catch(() => undefined)));
  },
});

export { expect } from '@playwright/test';
