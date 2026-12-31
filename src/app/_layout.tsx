import '@/global.css';
import '@/i18n';

import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DatabaseProvider } from '@/db/provider';
import { useCurrentChurch } from '@/features/church/use-current-church';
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
      <DatabaseProvider>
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
      </Stack.Protected>
      <Stack.Protected guard={church === null}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
    </Stack>
  );
}

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <Screen>
      <Notice role="alert" tone="error" title={t('errors.unexpectedTitle')}>
        {t('errors.unexpectedBody')}
      </Notice>
      <Button onPress={retry}>{t('errors.retry')}</Button>
    </Screen>
  );
}
