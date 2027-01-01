import type { AbstractPowerSyncDatabase } from '@powersync/common';
import { PowerSyncContext } from '@powersync/react';
import { useEffect, useState, type PropsWithChildren } from 'react';

import { openDatabase } from '@/db/open-database';

// Shared, so that the database is never opened twice.
let opening: Promise<AbstractPowerSyncDatabase> | undefined;

function openOnce(): Promise<AbstractPowerSyncDatabase> {
  opening ??= openDatabase().catch((error: unknown) => {
    opening = undefined; // So that it can be tried again.
    throw error;
  });
  return opening;
}

/** Renders nothing until the database is open. If it can't be opened, it throws. */
export function DatabaseProvider({ children }: PropsWithChildren) {
  const [database, setDatabase] = useState<AbstractPowerSyncDatabase>();
  const [failure, setFailure] = useState<{ error: unknown }>();

  useEffect(() => {
    let mounted = true;
    openOnce().then(
      (value) => mounted && setDatabase(value),
      (error: unknown) => mounted && setFailure({ error }),
    );
    return () => {
      mounted = false;
    };
  }, []);

  if (failure) throw failure.error;
  if (!database) return null;

  return <PowerSyncContext.Provider value={database}>{children}</PowerSyncContext.Provider>;
}
