import '@/global.css';
import '@/i18n';

import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DatabaseKeyError } from '@/db/database-key-error';
import { DatabaseProvider } from '@/db/provider';
import { useCurrentChurch } from '@/features/church/use-current-church';
import { KeyErrorScreen } from '@/features/unlock/key-error-screen';
import { PasswordScreen } from '@/features/unlock/password-screen';
import { useAppFonts } from '@/theme/fonts';
import { useSystemColorScheme } from '@/theme/use-system-color-scheme';
import { Button } from '@/ui/button';
import { Notice } from '@/ui/notice';
import { Screen } from '@/ui/screen';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useSystemColorScheme();
  const fontsReady = useAppFonts();

  if (!fontsReady) return null;

  return (
    <View className="flex-1 bg-bg-page">
      <DatabaseProvider passwordScreen={PasswordScreen}>
        <RootNavigator />
      </DatabaseProvider>
      <StatusBar style="auto" />
    </View>
  );
}

/** Shows the welcome screen until there is a church, and the app from then on. */
function RootNavigator() {
  const church = useCurrentChurch();
  const ready = church !== undefined;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <Stack.Protected guard={church !== null}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings/language" />
      </Stack.Protected>
      <Stack.Protected guard={church === null}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
    </Stack>
  );
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  // It replaces the root layout, including its status bar.
  return (
    <>
      {error instanceof DatabaseKeyError ? (
        <KeyErrorScreen problem={error.problem} onRetry={retry} />
      ) : (
        <Screen>
          <Notice role="alert" tone="error" title={t('errors.unexpectedTitle')}>
            {t('errors.unexpectedBody')}
          </Notice>
          <Button onPress={retry}>{t('errors.retry')}</Button>
        </Screen>
      )}
      <StatusBar style="auto" />
    </>
  );
}
