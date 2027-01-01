import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { useWideLayout } from '@/theme/use-layout';
import { Icon } from '@/ui/icon';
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

/** Title of a screen inside a section, with a button to go back. */
export function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="min-h-control-md flex-row items-center gap-sm">
      <Pressable
        role="button"
        aria-label={t('navigation.back')}
        hitSlop={10}
        onPress={onBack}
        className="rounded-sm active:opacity-60 web:outline-none web:focus-visible:outline-2 web:focus-visible:outline-border-focus"
      >
        <Icon as={ChevronLeft} className="h-icon-lg w-icon-lg" />
      </Pressable>
      <Text variant="h3" aria-level={1} className="flex-1">
        {title}
      </Text>
    </View>
  );
}
