import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import { AppSchema } from '@/db/schema';
import { createChurch, parseChurchName } from '@/features/church/create-church';

jest.mock('expo-crypto', () => ({ randomUUID: () => jest.requireActual('crypto').randomUUID() }));

/** A real SQLite database with the tables of the app's schema. */
function openTestDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  for (const table of AppSchema.tables) {
    const columns = table.columns.map(({ name, type }) => `${name} ${type}`);
    sqlite.exec(`CREATE TABLE ${table.name} (id TEXT PRIMARY KEY, ${columns.join(', ')})`);
  }
  const tx = {
    execute: async (sql: string, params: SQLInputValue[] = []) =>
      sqlite.prepare(sql).run(...params),
  };
  const db = {
    writeTransaction: (callback: (t: typeof tx) => Promise<unknown>) => callback(tx),
  } as unknown as Parameters<typeof createChurch>[0];
  return { db, all: (sql: string) => sqlite.prepare(sql).all() };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('createChurch', () => {
  it('stores the church in an organization with the same name', async () => {
    const { db, all } = openTestDatabase();
    await createChurch(db, '  Iglesia de Prueba ');

    const [organization] = all('SELECT * FROM organizations');
    const churches = all('SELECT * FROM churches');
    expect(organization).toMatchObject({
      id: expect.stringMatching(UUID),
      name: 'Iglesia de Prueba',
    });
    expect(churches).toHaveLength(1);
    expect(churches[0]).toMatchObject({
      id: expect.stringMatching(UUID),
      organization_id: organization?.id,
      name: 'Iglesia de Prueba',
      created_at: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
    });
  });

  it('stores nothing without a name', async () => {
    const { db, all } = openTestDatabase();

    await expect(createChurch(db, '   ')).rejects.toThrow();

    expect(all('SELECT * FROM organizations')).toHaveLength(0);
    expect(all('SELECT * FROM churches')).toHaveLength(0);
  });
});

it('keeps every table on the device', () => {
  expect(AppSchema.tables.filter((table) => !table.localOnly)).toEqual([]);
});

it.each([
  ['Betel', 'Betel'],
  ['  Betel  ', 'Betel'],
  ['', null],
  [' \n\t ', null],
])('parses the name %j as %j', (input, expected) => {
  expect(parseChurchName(input)).toBe(expected);
});
