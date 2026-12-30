import { cva, type VariantProps } from 'class-variance-authority';
import { View, type ViewProps } from 'react-native';

import { cn } from '@/lib/cn';
import { Text } from '@/ui/text';

const noticeVariants = cva('w-full gap-xxs rounded-md px-md py-sm', {
  variants: {
    tone: {
      info: 'bg-feedback-info-bg',
      success: 'bg-feedback-success-bg',
      warning: 'bg-feedback-warning-bg',
      error: 'bg-feedback-error-bg',
    },
  },
  defaultVariants: { tone: 'info' },
});

const textVariants = cva('', {
  variants: {
    tone: {
      info: 'text-feedback-info-fg',
      success: 'text-feedback-success-fg',
      warning: 'text-feedback-warning-fg',
      error: 'text-feedback-error-fg',
    },
  },
  defaultVariants: { tone: 'info' },
});

export type NoticeProps = Omit<ViewProps, 'children'> &
  VariantProps<typeof noticeVariants> & { title: string; children?: string };

export function Notice({ tone, title, children, className, ...props }: NoticeProps) {
  return (
    <View className={cn(noticeVariants({ tone }), className)} {...props}>
      <Text variant="label" className={textVariants({ tone })}>
        {title}
      </Text>
      {children ? (
        <Text variant="body-sm" className={textVariants({ tone })}>
          {children}
        </Text>
      ) : null}
    </View>
  );
}
