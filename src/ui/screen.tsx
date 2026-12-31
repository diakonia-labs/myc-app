import type { PropsWithChildren } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { useWideLayout } from '@/theme/use-layout';
import { Text } from '@/ui/text';

export type ScreenProps = PropsWithChildren<{
  /** `page` fills the window, for the sections of the app. `form` is a centered column. */
  layout?: 'page' | 'form';
}>;

/** Scrollable page that stays clear of the system bars and the keyboard. */
export function Screen({ layout = 'form', children }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const wide = useWideLayout();
  return (
    <ScrollView
      className="flex-1 bg-bg-page"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: layout === 'form' && wide ? 'center' : 'flex-start',
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View
        className={cn(
          'w-full',
          layout === 'form' && 'max-w-[432px] gap-lg self-center px-md py-lg',
          layout === 'page' && (wide ? 'gap-lg p-xl' : 'gap-md px-md pb-lg pt-md'),
        )}
      >
        {children}
      </View>
    </ScrollView>
  );
}

/** Title of a section of the app, larger when there is room. */
export function ScreenTitle({ children }: { children?: string }) {
  const wide = useWideLayout();
  return (
    <Text variant={wide ? 'h1' : 'h2'} aria-level={1}>
      {children}
    </Text>
  );
}
