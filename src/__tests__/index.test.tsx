import { render, screen } from '@testing-library/react-native';

import IndexScreen from '@/app/index';

describe('IndexScreen', () => {
  it('shows the app name as a heading', async () => {
    await render(<IndexScreen />);

    expect(screen.getByRole('heading', { name: 'Manage Your Church' })).toBeOnTheScreen();
  });
});
