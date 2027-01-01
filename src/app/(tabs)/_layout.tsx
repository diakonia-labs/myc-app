import { useIsFocused } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import House from 'lucide-react-native/icons/house';
import Settings from 'lucide-react-native/icons/settings-2';
import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { NavBar } from '@/features/navigation/nav-bar';
import { useWideLayout } from '@/theme/use-layout';

// Each section is added here when it is built, so no link leads nowhere.
const SECTIONS = {
  index: { href: '/', icon: House },
  settings: { href: '/settings', icon: Settings },
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const wide = useWideLayout();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: wide ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: 'transparent' },
      }}
      screenLayout={({ children }) => <Section wide={wide}>{children}</Section>}
      tabBar={({ state, descriptors, emitter, navigateToTab, insets }) => (
        <NavBar
          position={wide ? 'side' : 'bottom'}
          insets={insets}
          items={state.routes.map((route, index) => ({
            // Not route.key: it changes on the first visit, and the link would lose the focus.
            key: route.name,
            label: descriptors[route.key].options.title ?? route.name,
            ...SECTIONS[route.name as keyof typeof SECTIONS],
            active: index === state.index,
            onPress: () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (index !== state.index && !event.defaultPrevented) navigateToTab(route.key);
            },
          }))}
        />
      )}
    >
      <Tabs.Screen name="index" options={{ title: t('navigation.home') }} />
      <Tabs.Screen name="settings" options={{ title: t('navigation.settings') }} />
    </Tabs>
  );
}

function Section({ wide, children }: PropsWithChildren<{ wide: boolean }>) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    // The bar already stays clear of the system areas on its side of the window.
    <SafeAreaInsetsContext.Provider
      value={wide ? { ...insets, left: 0 } : { ...insets, bottom: 0 }}
    >
      {/* On web, the other sections are only covered: hide them from the keyboard and screen readers. */}
      <View className={focused ? 'flex-1' : 'flex-1 web:invisible'}>{children}</View>
    </SafeAreaInsetsContext.Provider>
  );
}
