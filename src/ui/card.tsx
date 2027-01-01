import { View, type ViewProps } from 'react-native';

import { cn } from '@/lib/cn';

/** Surface that groups rows. They reach its edges, so each one sets its own padding. */
export function Card({ className, ...props }: ViewProps) {
  return (
    <View
      className={cn(
        'overflow-hidden rounded-lg border-thin border-border-default bg-bg-surface',
        className,
      )}
      {...props}
    />
  );
}
