import type { ExpoConfig } from 'expo/config';

import { version } from './package.json';

// Provisional: it becomes permanent once the app is published in a store.
const APP_ID = 'org.diakonialabs.myc';

const config: ExpoConfig = {
  name: 'Manage Your Church',
  slug: 'myc-app',
  version,
  scheme: 'myc',
  orientation: 'default',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: APP_ID,
    supportsTablet: true,
  },
  android: {
    package: APP_ID,
  },
  web: {
    // Electron loads the web build as a single-page app.
    output: 'single',
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-localization',
    // It also keeps the database out of Android backups: without the key, which
    // never leaves the device, a restored copy could not be opened.
    ['expo-secure-store', { faceIDPermission: false }],
    [
      'expo-splash-screen',
      // color.bg.page in Penpot, light and dark.
      { backgroundColor: '#F9F5EB', dark: { backgroundColor: '#0E1828' } },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
