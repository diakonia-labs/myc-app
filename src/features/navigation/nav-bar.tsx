import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { Icon } from '@/ui/icon';
import { Logo } from '@/ui/logo';
import { Text } from '@/ui/text';

export type NavItem = {
  key: string;
  label: string;
  /** Address of the section on web, where each item is a link. */
  href: string;
  icon: LucideIcon;
  active: boolean;
  onPress: () => void;
};

export type NavBarProps = {
  /** `side` in wide windows and `bottom` in narrow ones. */
  position: 'side' | 'bottom';
  items: NavItem[];
  insets: EdgeInsets;
};

/** Main navigation of the app. */
export function NavBar({ position, items, insets }: NavBarProps) {
  const { t } = useTranslation();
  const side = position === 'side';

  return (
    <View
      role={Platform.OS === 'web' ? 'navigation' : 'tablist'}
      aria-label={t('navigation.label')}
      className={cn(
        'border-nav-border bg-nav-bg',
        side ? 'w-[248px] gap-xxs border-r-thin px-md' : 'border-t-thin',
      )}
      style={
        side
          ? {
              paddingTop: insets.top + 24,
              paddingBottom: insets.bottom + 24,
              marginLeft: insets.left,
            }
          : { paddingTop: 8, paddingBottom: insets.bottom + 8 }
      }
    >
      {side ? (
        <View className="pb-md">
          <Logo tone="nav" />
        </View>
      ) : null}
      <View className={side ? 'gap-xxs' : 'flex-row'}>
        {items.map((item) => (
          <NavBarItem key={item.key} side={side} item={item} />
        ))}
      </View>
    </View>
  );
}

function NavBarItem({ side, item }: { side: boolean; item: NavItem }) {
  const { label, href, icon, active, onPress } = item;
  // On web, only a link with an address responds to the Enter key.
  const semantics = Platform.select({
    web: { role: 'link' as const, href, 'aria-current': active ? ('page' as const) : undefined },
    default: { role: 'tab' as const, 'aria-selected': active },
  });

  // The color of the bar, not transparent: Android would lose the rounded corners
  // when the section becomes active again.
  const background = active ? 'bg-nav-item-active' : 'bg-nav-bg';

  return (
    <Pressable
      {...semantics}
      aria-label={label}
      onPress={(event) => {
        // The app changes section by itself; the browser would load it again.
        event?.preventDefault();
        onPress();
      }}
      className={cn(
        'group rounded-md web:outline-none',
        // border-focus is dark, like the bar: it would not be seen here.
        'web:focus-visible:outline-2 web:focus-visible:outline-nav-text-active',
        side
          ? 'min-h-control-md flex-row items-center gap-sm px-sm active:bg-nav-item-active web:hover:bg-nav-item-active'
          : 'min-h-control-lg flex-1 items-center gap-xxs web:focus-visible:-outline-offset-2',
        side && background,
      )}
    >
      <View
        className={cn(
          !side &&
            'h-[32px] w-[48px] items-center justify-center rounded-full group-active:bg-nav-item-active web:group-hover:bg-nav-item-active',
          !side && background,
        )}
      >
        <Icon as={icon} className={active ? 'text-nav-icon-active' : 'text-nav-icon'} />
      </View>
      <Text
        variant={side ? 'label' : 'caption'}
        className={active ? 'text-nav-text-active' : 'text-nav-text'}
      >
        {label}
      </Text>
    </Pressable>
  );
}
