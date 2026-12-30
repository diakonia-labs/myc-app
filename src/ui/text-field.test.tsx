import { render, screen, userEvent } from '@testing-library/react-native';

import { TextField } from '@/ui/text-field';

describe('TextField', () => {
  it('can be found by its label and reports what is typed', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Nombre" onChangeText={onChangeText} />);

    await userEvent.setup().type(screen.getByLabelText('Nombre'), 'Betel');

    expect(onChangeText).toHaveBeenLastCalledWith('Betel');
  });

  it('replaces the hint with the error and announces it', async () => {
    const field = <TextField label="Nombre" hint="Podrás cambiarlo" />;
    const { rerender } = await render(field);
    expect(screen.getByText('Podrás cambiarlo')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();

    await rerender(<TextField label="Nombre" hint="Podrás cambiarlo" error="Escribe el nombre" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Escribe el nombre');
    expect(screen.queryByText('Podrás cambiarlo')).toBeNull();
  });

  it('cannot be edited when disabled', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Nombre" disabled onChangeText={onChangeText} />);
    const input = screen.getByLabelText('Nombre');

    await userEvent.setup().type(input, 'Betel');

    expect(input).toBeDisabled();
    expect(onChangeText).not.toHaveBeenCalled();
  });
});
