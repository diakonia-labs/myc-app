import type { DatabaseKeyProblem, PasswordMode } from '@/db/database-key-error';

export type DatabaseKeyRequest = {
  /** Creates the key if there is none: only for when there is no database yet. */
  create: boolean;
  /** Only when a previous answer asked for it. */
  password?: string;
};

export type DatabaseKeyResult =
  /** In hexadecimal. */
  { key: string } | { problem: DatabaseKeyProblem } | { passwordNeeded: PasswordMode };

/** What the main process of Electron offers to the app (`electron/preload.ts`). */
export type DesktopBridge = {
  getDatabaseKey: (request: DatabaseKeyRequest) => Promise<DatabaseKeyResult>;
};

declare global {
  interface Window {
    /** Missing in a browser. */
    mycDesktop?: DesktopBridge;
  }
}
