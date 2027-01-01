import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import RootLayout from '@/app/_layout';
import LanguageScreen from '@/app/settings/language';
import WelcomeScreen from '@/app/welcome';
import i18n from '@/i18n';
import { saveLanguage } from '@/i18n/saved-language';
import { useWideLayout } from '@/theme/use-layout';

jest.mock('@/db/provider', () => ({
  DatabaseProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@powersync/react', () => ({ usePowerSync: () => null }));
jest.mock('@/theme/fonts', () => ({ useAppFonts: () => true }));
jest.mock('@/theme/use-layout');
jest.mock('@/features/church/use-current-church', () => ({
  useCurrentChurch: () => ({ id: '1', name: 'Iglesia de Prueba' }),
}));

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': HomeScreen,
  '(tabs)/settings': SettingsScreen,
  'settings/language': LanguageScreen,
  welcome: WelcomeScreen,
};

beforeEach(async () => {
  jest.mocked(saveLanguage).mockClear();
  await i18n.changeLanguage('es');
});

it('changes the language from its own screen in a narrow window', async () => {
  jest.mocked(useWideLayout).mockReturnValue(false);
  await renderRouter(routes, { initialUrl: '/settings' });
  const user = userEvent.setup();

  await user.press(screen.getByRole('link', { name: /Idioma/ }));
  expect(screen.getByRole('heading', { name: 'Idioma' })).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: /Español/ })).toBeChecked();
  expect(screen.getByRole('radio', { name: /English/ })).not.toBeChecked();

  await user.press(screen.getByRole('radio', { name: /English/ }));
  expect(screen.getByRole('heading', { name: 'Language' })).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: /English/ })).toBeChecked();
  expect(screen.getByRole('radio', { name: /Español/ })).not.toBeChecked();
  expect(saveLanguage).toHaveBeenCalledWith('en');

  await user.press(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('heading', { name: 'Settings' })).toBeOnTheScreen();
  expect(screen.getByRole('link', { name: /Language.*English/ })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Home' })).toBeOnTheScreen();
});

it('changes the language in Settings itself in a wide window', async () => {
  jest.mocked(useWideLayout).mockReturnValue(true);
  await renderRouter(routes, { initialUrl: '/settings' });
  expect(screen.queryByRole('link', { name: /Idioma/ })).toBeNull();
  expect(screen.getByRole('radio', { name: 'Español' })).toBeChecked();

  await userEvent.setup().press(screen.getByRole('radio', { name: 'English' }));

  expect(screen.getByRole('heading', { name: 'Settings' })).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();
  expect(saveLanguage).toHaveBeenCalledWith('en');
});
