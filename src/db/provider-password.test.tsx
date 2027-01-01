import { usePowerSync } from '@powersync/react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { PasswordNeededError } from '@/db/database-key-error';
import { openDatabase } from '@/db/open-database';
import { DatabaseProvider, type PasswordScreenProps } from '@/db/provider';

// Apart from provider.test.tsx, because the open database is kept between tests.
jest.mock('@/db/open-database', () => ({ openDatabase: jest.fn() }));
jest.mock('@powersync/react', () => {
  const { createContext, useContext } = jest.requireActual('react');
  const PowerSyncContext = createContext(null);
  return { PowerSyncContext, usePowerSync: () => useContext(PowerSyncContext) };
});

function Content() {
  return <Text>{`open: ${String(usePowerSync())}`}</Text>;
}

it('asks for the password until it opens the database', async () => {
  const results: boolean[] = [];
  function PasswordStub({ mode, onSubmit }: PasswordScreenProps) {
    return (
      <Pressable role="button" onPress={async () => results.push(await onSubmit('secret'))}>
        <Text>{mode}</Text>
      </Pressable>
    );
  }
  jest
    .mocked(openDatabase)
    .mockRejectedValueOnce(new PasswordNeededError('enter'))
    .mockRejectedValueOnce(new PasswordNeededError('enter'))
    .mockResolvedValueOnce('db' as never);

  await render(
    <DatabaseProvider passwordScreen={PasswordStub}>
      <Content />
    </DatabaseProvider>,
  );
  const user = userEvent.setup();

  await user.press(await screen.findByRole('button', { name: 'enter' }));
  expect(results).toEqual([false]);
  await user.press(screen.getByRole('button', { name: 'enter' }));

  expect(await screen.findByText('open: db')).toBeVisible();
  expect(results).toEqual([false, true]);
  expect(jest.mocked(openDatabase).mock.calls).toEqual([[undefined], ['secret'], ['secret']]);
});
