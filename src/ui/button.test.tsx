import { render, screen, userEvent } from '@testing-library/react-native';

import { Button } from '@/ui/button';

describe('Button', () => {
  it('is a button named after its text and responds to a press', async () => {
    const onPress = jest.fn();
    await render(<Button onPress={onPress}>Guardar</Button>);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Guardar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(
      <Button disabled onPress={onPress}>
        Guardar
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Guardar' });

    await userEvent.setup().press(button);

    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });
});
