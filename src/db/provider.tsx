import type { AbstractPowerSyncDatabase } from '@powersync/common';
import { PowerSyncContext } from '@powersync/react';
import { useEffect, useState, type ComponentType, type PropsWithChildren } from 'react';

import { PasswordNeededError, type PasswordMode } from '@/db/database-key-error';
import { openDatabase } from '@/db/open-database';

// Shared, so that the database is never opened twice.
let opening: Promise<AbstractPowerSyncDatabase> | undefined;

function openOnce(password?: string): Promise<AbstractPowerSyncDatabase> {
  opening ??= openDatabase(password).catch((error: unknown) => {
    opening = undefined; // So that it can be tried again.
    throw error;
  });
  return opening;
}

export type PasswordScreenProps = {
  mode: PasswordMode;
  /** Resolves to false if the password is not the right one. */
  onSubmit: (password: string) => Promise<boolean>;
};

export type DatabaseProviderProps = PropsWithChildren<{
  /** Shown if the database needs a password. */
  passwordScreen: ComponentType<PasswordScreenProps>;
}>;

/** Renders nothing until the database is open. If it can't be opened, it throws. */
export function DatabaseProvider({
  passwordScreen: PasswordScreen,
  children,
}: DatabaseProviderProps) {
  const [database, setDatabase] = useState<AbstractPowerSyncDatabase>();
  const [passwordMode, setPasswordMode] = useState<PasswordMode>();
  const [failure, setFailure] = useState<{ error: unknown }>();

  useEffect(() => {
    let mounted = true;
    openOnce().then(
      (value) => mounted && setDatabase(value),
      (error: unknown) => {
        if (!mounted) return;
        if (error instanceof PasswordNeededError) setPasswordMode(error.mode);
        else setFailure({ error });
      },
    );
    return () => {
      mounted = false;
    };
  }, []);

  async function submitPassword(password: string): Promise<boolean> {
    try {
      setDatabase(await openOnce(password));
      return true;
    } catch (error) {
      if (!(error instanceof PasswordNeededError)) setFailure({ error });
      return false;
    }
  }

  if (failure) throw failure.error;
  if (database) {
    return <PowerSyncContext.Provider value={database}>{children}</PowerSyncContext.Provider>;
  }
  return passwordMode ? <PasswordScreen mode={passwordMode} onSubmit={submitPassword} /> : null;
}
