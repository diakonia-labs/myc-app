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
  plugins: ['expo-router'],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
