import { PowerSyncDatabase, WASQLiteVFS } from '@powersync/web';

import { DatabaseKeyError } from '@/db/database-key-error';
import { initDatabase } from '@/db/init-database';
import { AppSchema } from '@/db/schema';

const DB_FILENAME = 'myc.db';
// Metro can't bundle web workers: `pnpm web:assets` copies this one to public/.
const WORKER = '/@powersync/worker.js';

/** Opens the encrypted database of this computer, or creates it the first time. */
export async function openDatabase(): Promise<PowerSyncDatabase> {
  // Otherwise Chromium may delete the data when the disk is almost full.
  void navigator.storage.persist();

  const key = await getKey();
  // In local-only mode, connect() is never called: nothing leaves the device.
  return initDatabase(
    new PowerSyncDatabase({
      schema: AppSchema,
      database: {
        dbFilename: DB_FILENAME,
        vfs: WASQLiteVFS.OPFSCoopSyncVFS,
        worker: WORKER,
        // As a raw key, the cipher uses it as is, instead of as a password.
        encryptionKey: key && `raw:${key}`,
      },
      sync: { worker: WORKER },
    }),
  );
}

async function getKey(): Promise<string | undefined> {
  if (!window.mycDesktop) {
    // `pnpm web` in a browser, which has nowhere safe to keep a key.
    if (__DEV__) return undefined;
    throw new Error('The app can only store data in its desktop version.');
  }
  const result = await window.mycDesktop.getDatabaseKey(!(await databaseExists()));
  if ('problem' in result) throw new DatabaseKeyError(result.problem);
  return result.key;
}

async function databaseExists(): Promise<boolean> {
  const folder = await navigator.storage.getDirectory();
  try {
    await folder.getFileHandle(DB_FILENAME);
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return false;
    throw error;
  }
}
