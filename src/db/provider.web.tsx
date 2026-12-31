import { PowerSyncContext } from '@powersync/react';
import { PowerSyncDatabase, WASQLiteVFS } from '@powersync/web';
import { useEffect, type PropsWithChildren } from 'react';

import { AppSchema } from '@/db/schema';

// Metro can't bundle web workers: `pnpm web:assets` copies this one to public/.
const WORKER = '/@powersync/worker.js';

// In local-only mode, connect() is never called: nothing leaves the device.
// TODO(DKLBS-9): open it with an encryption key, inside `database`.
const database = new PowerSyncDatabase({
  schema: AppSchema,
  database: {
    dbFilename: 'myc.db',
    vfs: WASQLiteVFS.OPFSCoopSyncVFS,
    worker: WORKER,
  },
  sync: { worker: WORKER },
});

export function DatabaseProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    // Otherwise Chromium may delete the data when the disk is almost full.
    void navigator.storage.persist();
  }, []);

  return <PowerSyncContext.Provider value={database}>{children}</PowerSyncContext.Provider>;
}
