import { render, screen, userEvent } from '@testing-library/react-native';

import WelcomeScreen from '@/app/welcome';
import { createChurch } from '@/features/church/create-church';
import i18n from '@/i18n';

jest.mock('@powersync/react', () => ({ usePowerSync: () => 'db' }));
jest.mock('@/features/church/create-church', () => ({
  ...jest.requireActual('@/features/church/create-church'),
  createChurch: jest.fn(),
}));

const field = () => screen.getByLabelText('Nombre de la iglesia');
const createButton = () => screen.getByRole('button', { name: 'Crear mi iglesia' });

beforeEach(async () => {
  jest.mocked(createChurch).mockReset().mockResolvedValue();
  await i18n.changeLanguage('es');
  await render(<WelcomeScreen />);
});

it('explains that the data stays on the device and no account is needed', () => {
  expect(screen.getByText(/No necesitas cuenta/)).toBeOnTheScreen();
  expect(screen.getByText('Se guardan solo en este dispositivo.')).toBeOnTheScreen();
});

it('creates the church with the name entered', async () => {
  const user = userEvent.setup();
  await user.type(field(), 'Iglesia de Prueba');
  await user.press(createButton());

  expect(createChurch).toHaveBeenCalledTimes(1);
  expect(createChurch).toHaveBeenCalledWith('db', 'Iglesia de Prueba');
});

it.each(['', '   '])('shows an error and creates nothing with the name "%s"', async (name) => {
  const user = userEvent.setup();
  if (name) await user.type(field(), name);
  await user.press(createButton());

  expect(screen.getByRole('alert')).toHaveTextContent('Escribe el nombre para continuar');
  expect(createChurch).not.toHaveBeenCalled();

  await user.type(field(), 'Betel');
  expect(screen.queryByRole('alert')).toBeNull();
});

it('does not create two churches with a double press', async () => {
  jest.mocked(createChurch).mockReturnValue(new Promise(() => {}));
  const user = userEvent.setup();
  await user.type(field(), 'Betel');
  await user.press(createButton());
  await user.press(createButton());

  expect(createChurch).toHaveBeenCalledTimes(1);
});

it('lets the user try again if saving fails', async () => {
  jest.mocked(createChurch).mockRejectedValueOnce(new Error('disk full'));
  const user = userEvent.setup();
  await user.type(field(), 'Betel');
  await user.press(createButton());

  expect(screen.getByText(/No se ha podido crear la iglesia/)).toBeOnTheScreen();

  await user.press(createButton());
  expect(createChurch).toHaveBeenCalledTimes(2);
});
