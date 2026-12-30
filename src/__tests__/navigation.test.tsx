import { act, renderRouter, screen } from 'expo-router/testing-library';
import { useSyncExternalStore } from 'react';

import RootLayout from '@/app/_layout';
import HomeScreen from '@/app/index';
import WelcomeScreen from '@/app/welcome';
import { useCurrentChurch, type Church } from '@/features/church/use-current-church';
import i18n from '@/i18n';

jest.mock('@/db/provider', () => ({
  DatabaseProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@powersync/react', () => ({ usePowerSync: () => null }));
jest.mock('@/theme/fonts', () => ({ useAppFonts: () => true }));
jest.mock('@/features/church/use-current-church');

const routes = { _layout: RootLayout, index: HomeScreen, welcome: WelcomeScreen };
const CHURCH: Church = { id: '1', name: 'Iglesia de Prueba' };

// Stands in for the live query: changing the church updates the screens.
let church: Church | null = null;
const listeners = new Set<() => void>();
function setChurch(value: Church | null) {
  church = value;
  listeners.forEach((listener) => listener());
}

beforeEach(async () => {
  await i18n.changeLanguage('es');
  setChurch(null);
  jest.mocked(useCurrentChurch).mockImplementation(() =>
    useSyncExternalStore(
      (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      () => church,
    ),
  );
});

it('shows the welcome screen when there is no church', async () => {
  await renderRouter(routes);

  expect(screen.getByRole('heading', { name: 'Te damos la bienvenida' })).toBeOnTheScreen();
});

it('goes straight to the home screen when there is a church', async () => {
  setChurch(CHURCH);
  await renderRouter(routes);

  expect(screen.getByRole('heading', { name: CHURCH.name })).toBeOnTheScreen();
  expect(screen.queryByText('Te damos la bienvenida')).toBeNull();
});

it('goes to the home screen as soon as the church is created', async () => {
  await renderRouter(routes);
  await act(async () => setChurch(CHURCH));

  expect(screen.getByRole('heading', { name: CHURCH.name })).toBeOnTheScreen();
  expect(screen.queryByText('Te damos la bienvenida')).toBeNull();
});
