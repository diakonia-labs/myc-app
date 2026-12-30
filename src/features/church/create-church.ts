import type { AbstractPowerSyncDatabase } from '@powersync/common';
import { randomUUID } from 'expo-crypto';

/** The name as it is stored, or null if there is nothing to store. */
export function parseChurchName(input: string): string | null {
  return input.trim() || null;
}

/**
 * Creates the church and the organization it belongs to. The organization takes
 * the same name and is not shown to the user.
 */
export async function createChurch(
  db: Pick<AbstractPowerSyncDatabase, 'writeTransaction'>,
  input: string,
): Promise<void> {
  const name = parseChurchName(input);
  if (!name) throw new Error('A church needs a name.');

  const organizationId = randomUUID();
  const churchId = randomUUID();
  const now = new Date().toISOString();

  await db.writeTransaction(async (tx) => {
    await tx.execute(
      'INSERT INTO organizations (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
      [organizationId, name, now, now],
    );
    await tx.execute(
      'INSERT INTO churches (id, organization_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [churchId, organizationId, name, now, now],
    );
  });
}
