import * as Label from '@rn-primitives/label';
import { useId, type ComponentRef, type Ref } from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/lib/cn';
import { type } from '@/theme/typography.generated';
import { Text } from '@/ui/text';

export type TextFieldProps = Omit<TextInputProps, 'editable' | 'id' | 'nativeID'> & {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  /** Help shown under the field. The error replaces it. */
  hint?: string;
  error?: string;
  disabled?: boolean;
};

export function TextField({
  label,
  hint,
  error,
  disabled = false,
  className,
  ...props
}: TextFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const messageId = `${id}-message`;
  const message = error ?? hint;

  // React Native has no equivalent for these. On mobile, the error is announced
  // through role="alert".
  const webProps = Platform.select({
    web: {
      disabled,
      'aria-invalid': error !== undefined,
      'aria-describedby': message ? messageId : undefined,
    },
  });

  return (
    <View className={cn('w-full gap-xxs', className)}>
      <Label.Root>
        <Label.Text
          nativeID={labelId}
          htmlFor={id}
          className={cn(
            type.label,
            // On web this sits inside a <label>, whose line height would add extra space.
            'web:block',
            disabled ? 'text-text-disabled' : 'text-text-primary',
          )}
        >
          {label}
        </Label.Text>
      </Label.Root>
      <TextInput
        id={id}
        aria-label={label}
        aria-labelledby={labelId}
        aria-disabled={disabled}
        editable={!disabled}
        className={cn(
          type.body,
          // The border is part of the padding, so the text doesn't move when it gets thicker.
          'min-h-control-md rounded-sm border-thin border-border-strong bg-bg-surface px-[11px] py-0 text-text-primary placeholder:text-text-secondary web:outline-none',
          'focus:border-focus focus:border-border-focus focus:px-[10px]',
          error !== undefined && 'border-feedback-error-fg focus:border-feedback-error-fg',
          disabled &&
            'border-border-default bg-bg-subtle text-text-disabled placeholder:text-text-disabled',
        )}
        {...webProps}
        {...props}
      />
      {message ? (
        <Text
          id={messageId}
          role={error !== undefined ? 'alert' : undefined}
          variant="caption"
          className={error !== undefined ? 'text-feedback-error-fg' : 'text-text-secondary'}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}
