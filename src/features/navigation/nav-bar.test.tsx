import { render, screen } from '@testing-library/react-native';
import House from 'lucide-react-native/icons/house';

import { NavBar, type NavBarProps } from '@/features/navigation/nav-bar';

const props: Omit<NavBarProps, 'position'> = {
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
  items: [
    { key: 'a', label: 'Inicio', href: '/', icon: House, active: true, onPress: jest.fn() },
    {
      key: 'b',
      label: 'Ajustes',
      href: '/settings',
      icon: House,
      active: false,
      onPress: jest.fn(),
    },
  ],
};

describe.each(['side', 'bottom'] as const)('NavBar (%s)', (position) => {
  it('names every section and marks the current one', async () => {
    await render(<NavBar position={position} {...props} />);

    expect(screen.getByRole('tab', { name: 'Inicio' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Ajustes' })).not.toBeSelected();
  });
});

it('shows the name of the app only at the side', async () => {
  const { rerender } = await render(<NavBar position="side" {...props} />);
  expect(screen.getByText('Manage Your Church')).toBeOnTheScreen();

  await rerender(<NavBar position="bottom" {...props} />);
  expect(screen.queryByText('Manage Your Church')).toBeNull();
});
