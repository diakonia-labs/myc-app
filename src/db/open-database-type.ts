import type { AbstractPowerSyncDatabase } from '@powersync/common';

/** Only desktop uses the password, after a PasswordNeededError. */
export type OpenDatabase = (password?: string) => Promise<AbstractPowerSyncDatabase>;
