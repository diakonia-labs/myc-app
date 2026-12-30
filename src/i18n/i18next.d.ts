import type es from './locales/es.json';

// Makes t() reject keys that don't exist.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof es };
  }
}
