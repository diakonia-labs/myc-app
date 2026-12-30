import { cva, type VariantProps } from 'class-variance-authority';
import { Pressable, type PressableProps } from 'react-native';

import { cn } from '@/lib/cn';
import { Text } from '@/ui/text';

const buttonVariants = cva(
  'flex-row items-center justify-center gap-xs rounded-md px-md web:outline-none web:focus-visible:outline-2 web:focus-visible:outline-offset-2 web:focus-visible:outline-border-focus',
  {
    variants: {
      variant: {
        primary:
          'bg-action-primary active:bg-action-primary-hover web:hover:bg-action-primary-hover',
        secondary:
          'bg-action-secondary active:bg-action-secondary-hover web:hover:bg-action-secondary-hover',
        ghost: 'bg-transparent active:bg-bg-subtle web:hover:bg-bg-subtle',
        danger: 'bg-action-danger active:bg-action-danger-hover web:hover:bg-action-danger-hover',
      },
      size: {
        md: 'min-h-control-md',
        lg: 'min-h-control-lg',
      },
      disabled: {
        true: 'pointer-events-none opacity-45',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

const labelVariants = cva('text-center', {
  variants: {
    variant: {
      primary: 'text-text-on-primary',
      secondary: 'text-text-on-secondary',
      ghost: 'text-text-link',
      danger: 'text-text-on-danger',
    },
  },
  defaultVariants: { variant: 'primary' },
});

export type ButtonProps = Omit<PressableProps, 'children' | 'disabled'> &
  Omit<VariantProps<typeof buttonVariants>, 'disabled'> & {
    children: string;
    disabled?: boolean;
  };

export function Button({
  variant,
  size,
  disabled = false,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <Pressable
      role="button"
      disabled={disabled}
      className={cn(buttonVariants({ variant, size, disabled }), className)}
      {...props}
    >
      <Text variant="label" className={labelVariants({ variant })}>
        {children}
      </Text>
    </Pressable>
  );
}
