import { render, screen } from '@testing-library/react-native';

import { Logo } from '@/ui/logo';

describe('Logo', () => {
  it('shows the app name', async () => {
    await render(<Logo />);
    expect(screen.getByText('Manage Your Church')).toBeOnTheScreen();
  });

  it('keeps an accessible name when only the symbol is shown', async () => {
    await render(<Logo symbolOnly />);
    expect(screen.getByLabelText('Manage Your Church')).toBeOnTheScreen();
    expect(screen.queryByText('Manage Your Church')).toBeNull();
  });
});
