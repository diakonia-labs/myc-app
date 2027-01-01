import { render, screen, userEvent } from '@testing-library/react-native';

import { PasswordScreen } from '@/features/unlock/password-screen';
import i18n from '@/i18n';

jest.mock('@/db/open-database', () => ({ openDatabase: jest.fn() }));

const PASSWORD = 'una contraseña larga';
const password = () => screen.getByLabelText('Contraseña');
const repeated = () => screen.getByLabelText('Repite la contraseña');
const onSubmit = jest.fn<Promise<boolean>, [string]>();

beforeEach(async () => {
  onSubmit.mockReset().mockResolvedValue(true);
  await i18n.changeLanguage('es');
});

describe('when creating the password', () => {
  const submit = () => screen.getByRole('button', { name: 'Continuar' });

  it('warns that the data is lost without it and never shows what is typed', async () => {
    await render(<PasswordScreen mode="create" onSubmit={onSubmit} />);

    expect(screen.getByText('Si la olvidas, perderás los datos')).toBeOnTheScreen();
    expect(password().props.secureTextEntry).toBe(true);
    expect(repeated().props.secureTextEntry).toBe(true);
  });

  it('submits it once it is long enough and both match', async () => {
    await render(<PasswordScreen mode="create" onSubmit={onSubmit} />);
    const user = userEvent.setup();

    await user.type(password(), 'corta');
    await user.press(submit());
    expect(screen.getByRole('alert')).toHaveTextContent(/al menos 12 caracteres/);

    await user.clear(password());
    await user.type(password(), PASSWORD);
    await user.type(repeated(), `${PASSWORD}.`);
    await user.press(submit());
    expect(screen.getByRole('alert')).toHaveTextContent('Las contraseñas no coinciden');
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(repeated());
    await user.type(repeated(), PASSWORD);
    await user.press(submit());
    expect(onSubmit).toHaveBeenCalledWith(PASSWORD);
  });
});

describe('when opening with the password', () => {
  const submit = () => screen.getByRole('button', { name: 'Abrir' });

  it('explains that it is wrong every time, until it is edited', async () => {
    onSubmit.mockResolvedValue(false);
    await render(<PasswordScreen mode="enter" onSubmit={onSubmit} />);
    const user = userEvent.setup();
    expect(screen.queryByLabelText('Repite la contraseña')).toBeNull();

    await user.type(password(), 'otra');
    await user.press(submit());
    expect(screen.getByRole('alert')).toHaveTextContent(/no es correcta/);

    await user.type(password(), '!');
    expect(screen.queryByRole('alert')).toBeNull();
    await user.press(submit());
    expect(screen.getByRole('alert')).toHaveTextContent(/no es correcta/);
    expect(onSubmit).toHaveBeenLastCalledWith('otra!');
  });

  it('asks for it when it is empty', async () => {
    await render(<PasswordScreen mode="enter" onSubmit={onSubmit} />);
    await userEvent.setup().press(submit());

    expect(screen.getByRole('alert')).toHaveTextContent('Escribe tu contraseña para continuar');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not submit twice while it opens', async () => {
    onSubmit.mockReturnValue(new Promise(() => {}));
    await render(<PasswordScreen mode="enter" onSubmit={onSubmit} />);
    const user = userEvent.setup();
    await user.type(password(), 'otra');
    await user.press(submit());
    await user.press(submit());

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
