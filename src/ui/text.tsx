import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { cn } from '@/lib/cn';
import { type } from '@/theme/typography.generated';

const HEADING_LEVELS: Partial<Record<keyof typeof type, number>> = {
  display: 1,
  h1: 1,
  h2: 2,
  h3: 3,
};

export type TextProps = RNTextProps & { variant?: keyof typeof type };

export function Text({ variant = 'body', className, ...props }: TextProps) {
  const level = HEADING_LEVELS[variant];
  return (
    <RNText
      {...(level ? { role: 'heading', 'aria-level': level } : null)}
      className={cn(type[variant], 'text-text-primary', className)}
      {...props}
    />
  );
}
