import { ANDROID_DATABASE_PATH, IOS_LIBRARY_PATH, isSQLCipher } from '@op-engineering/op-sqlite';
import { PowerSyncDatabase } from '@powersync/react-native';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { getDatabaseKey } from '@/db/database-key';
import { DatabaseKeyError } from '@/db/database-key-error';
import { AppSchema } from '@/db/schema';

const DB_FILENAME = 'myc.db';

/** Opens the encrypted database of this device, or creates it the first time. */
export async function openDatabase(): Promise<PowerSyncDatabase> {
  // Without SQLCipher the key would be ignored and the data stored as plain text.
  if (!isSQLCipher()) throw new Error('The app was built without SQLCipher.');

  const folder = Platform.OS === 'ios' ? IOS_LIBRARY_PATH : ANDROID_DATABASE_PATH;
  const file = new File(`file://${encodeURI(folder)}`, DB_FILENAME);
  const key = await getDatabaseKey(() => file.exists);

  // In local-only mode, connect() is never called: nothing leaves the device.
  const database = new PowerSyncDatabase({
    schema: AppSchema,
    database: {
      dbFilename: DB_FILENAME,
      dbLocation: folder,
      // As a raw key, SQLCipher uses it as is. It would treat plain text as a
      // password and spend time deriving a key from it on every connection.
      sqliteOptions: { encryptionKey: `x'${key}'` },
    },
  });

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
