import '@/i18n';

import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);
// The tests use the language of the device, and don't save another one.
jest.mock('@/i18n/saved-language');
