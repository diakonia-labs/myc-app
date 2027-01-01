import { Link, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Card } from '@/ui/card';
import { Icon } from '@/ui/icon';
import { Text } from '@/ui/text';

export function SettingsSection({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="w-full gap-xs">
      <Text variant="label" role="heading" aria-level={2} className="text-text-secondary">
        {title}
      </Text>
      <Card>{children}</Card>
    </View>
  );
}

export type SettingsRowProps = {
  icon: LucideIcon;
  title: string;
  description: string;
} & (
  | {
      /** Screen that the row opens. */
      href: Href;
      control?: never;
    }
  | {
      /** Changes the setting without leaving the screen. */
      control: ReactNode;
      href?: never;
    }
);

const ROW = 'min-h-[68px] flex-row items-center gap-sm px-md py-sm';

export function SettingsRow({ icon, title, description, href, control }: SettingsRowProps) {
  const content = (
    <>
      <Icon as={icon} className="text-text-secondary" />
      <View className="flex-1">
        <Text variant="label">{title}</Text>
        <Text variant="body-sm" className="text-text-secondary">
          {description}
        </Text>
      </View>
      {control ?? <Icon as={ChevronRight} className="text-text-secondary" />}
    </>
  );

  if (!href) return <View className={ROW}>{content}</View>;
  return (
    <Link href={href} asChild>
      <Pressable
        className={`${ROW} active:bg-bg-subtle web:outline-none web:hover:bg-bg-subtle web:focus-visible:outline-2 web:focus-visible:-outline-offset-2 web:focus-visible:outline-border-focus`}
      >
        {content}
      </Pressable>
    </Link>
  );
}
