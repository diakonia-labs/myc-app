import { render, screen } from '@testing-library/react-native';

import WelcomeScreen from '@/app/index';
import i18n from '@/i18n';

describe('WelcomeScreen', () => {
  it.each([
    ['es', 'Te damos la bienvenida'],
    ['en', 'Welcome'],
  ])('greets in the language of the app (%s)', async (language, title) => {
    await i18n.changeLanguage(language);
    await render(<WelcomeScreen />);

    expect(screen.getByRole('heading', { name: title })).toBeOnTheScreen();
  });
});
