import '@/global.css';
import '@/i18n';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useAppFonts } from '@/theme/fonts';
import { useSystemColorScheme } from '@/theme/use-system-color-scheme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useSystemColorScheme();
  const fontsReady = useAppFonts();

  useEffect(() => {
    if (fontsReady) void SplashScreen.hideAsync();
  }, [fontsReady]);

  if (!fontsReady) return null;

  return (
    <View className="flex-1 bg-bg-page">
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
      />
      <StatusBar style="auto" />
    </View>
  );
}
