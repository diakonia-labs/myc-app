import { column, Schema, Table } from '@powersync/common';

/**
 * Readable tables, only on this device. They are `localOnly`, so PowerSync
 * neither uploads their rows nor queues their changes. Synced data will live in
 * separate tables with an encrypted payload (see CLAUDE.md).
 *
 * PowerSync adds the `id` column (TEXT) to every table.
 */
const organizations = new Table(
  {
    name: column.text,
    created_at: column.text,
    updated_at: column.text,
  },
  { localOnly: true },
);

const churches = new Table(
  {
    organization_id: column.text,
    name: column.text,
    created_at: column.text,
    updated_at: column.text,
  },
  { localOnly: true, indexes: { organization: ['organization_id'] } },
);

export const AppSchema = new Schema({ organizations, churches });
