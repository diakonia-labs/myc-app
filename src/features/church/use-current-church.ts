import { useQuery } from '@powersync/react';

export type Church = { id: string; name: string };

/**
 * The church on this device: `undefined` while it loads and `null` if none has
 * been created yet. It updates by itself when the data changes.
 */
export function useCurrentChurch(): Church | null | undefined {
  const { data, isLoading, error } = useQuery<Church>(
    'SELECT id, name FROM churches ORDER BY created_at, id LIMIT 1',
  );
  if (error) throw error;
  if (isLoading) return undefined;
  return data[0] ?? null;
}
