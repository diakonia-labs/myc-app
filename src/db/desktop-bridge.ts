import type { DatabaseKeyProblem } from '@/db/database-key-error';

export type DatabaseKeyResult = { key: string } | { problem: DatabaseKeyProblem };

/** What the main process of Electron offers to the app (`electron/preload.ts`). */
export type DesktopBridge = {
  /**
   * The key of the database, in hexadecimal. With `create`, it is created if
   * there is none: only for when there is no database yet.
   */
  getDatabaseKey: (create: boolean) => Promise<DatabaseKeyResult>;
};

declare global {
  interface Window {
    /** Missing in a browser. */
    mycDesktop?: DesktopBridge;
  }
}
