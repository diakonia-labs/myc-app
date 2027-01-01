import type { CommonPowerSyncDatabase } from '@powersync/common';

import { DatabaseKeyError } from '@/db/database-key-error';

/** Waits until the database is open, and tells apart a key that does not open it. */
export async function initDatabase<T extends Pick<CommonPowerSyncDatabase, 'init'>>(
  database: T,
): Promise<T> {
  try {
    await database.init();
  } catch (cause) {
    // What SQLite says when the key does not open the file.
    if (cause instanceof Error && cause.message.includes('file is not a database')) {
      throw new DatabaseKeyError('invalid', { cause });
    }
    throw cause;
  }
  return database;
}
