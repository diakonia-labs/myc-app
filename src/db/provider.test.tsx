import { usePowerSync } from '@powersync/react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Try } from 'expo-router/build/views/Try';
import { Text } from 'react-native';

import { ErrorBoundary } from '@/app/_layout';
import { DatabaseKeyError } from '@/db/database-key-error';
import { openDatabase } from '@/db/open-database';
import { DatabaseProvider } from '@/db/provider';
import i18n from '@/i18n';

jest.mock('@/db/open-database', () => ({ openDatabase: jest.fn() }));
jest.mock('@powersync/react', () => {
  const { createContext, useContext } = jest.requireActual('react');
  const PowerSyncContext = createContext(null);
  return { PowerSyncContext, usePowerSync: () => useContext(PowerSyncContext) };
});

function Content() {
  return <Text>{`open: ${String(usePowerSync())}`}</Text>;
}

it('explains a key problem and opens the data when trying again works', async () => {
  // React reports the errors that reach an error boundary.
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  await i18n.changeLanguage('es');
  jest
    .mocked(openDatabase)
    .mockRejectedValueOnce(new DatabaseKeyError('missing'))
    .mockRejectedValueOnce(new DatabaseKeyError('invalid'))
    .mockResolvedValueOnce('db' as never);

  await render(
    <Try catch={ErrorBoundary}>
      <DatabaseProvider passwordScreen={() => null}>
        <Content />
      </DatabaseProvider>
    </Try>,
  );
  const user = userEvent.setup();
  const retry = () => user.press(screen.getByRole('button', { name: 'Volver a intentarlo' }));

  expect(await screen.findByRole('heading', { name: 'No podemos abrir tus datos' })).toBeVisible();
  expect(screen.getByText(/Falta la clave.*No hemos borrado nada/)).toBeVisible();

  await retry();
  expect(await screen.findByText(/no es válida.*No hemos borrado nada/)).toBeVisible();

  await retry();
  expect(await screen.findByText('open: db')).toBeVisible();
  expect(openDatabase).toHaveBeenCalledTimes(3);
  consoleError.mockRestore();
});
