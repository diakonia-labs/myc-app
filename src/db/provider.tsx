import { PowerSyncContext } from '@powersync/react';
import { PowerSyncDatabase } from '@powersync/react-native';
import type { PropsWithChildren } from 'react';

import { AppSchema } from '@/db/schema';

// In local-only mode, connect() is never called: nothing leaves the device.
// TODO(DKLBS-9): open it with an encryption key. SQLCipher is already built in.
const database = new PowerSyncDatabase({
  schema: AppSchema,
  database: { dbFilename: 'myc.db' },
});

export function DatabaseProvider({ children }: PropsWithChildren) {
  return <PowerSyncContext.Provider value={database}>{children}</PowerSyncContext.Provider>;
}
