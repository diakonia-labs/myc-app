import { Platform, Pressable, View, type PressableProps, type ViewProps } from 'react-native';

const STEPS: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
  ' ': 0,
};

/** The keys of a native radio group, which React Native Web does not add. */
function handleKey(event: Parameters<NonNullable<ViewProps['onKeyDown']>>[0]) {
  const step = STEPS[event.nativeEvent.key];
  if (step === undefined) return;
  const group = event.currentTarget as unknown as HTMLElement;
  const radios = [...group.querySelectorAll<HTMLElement>('[role="radio"]')];
  const current = radios.findIndex((radio) => radio === document.activeElement);
  if (current === -1) return;
  event.preventDefault(); // Otherwise, the page would scroll.
  const next = radios[(current + step + radios.length) % radios.length];
  next.focus();
  next.click();
}

export type RadioGroupProps = ViewProps & { 'aria-label': string };

/** Options of which exactly one is always chosen. */
export function RadioGroup(props: RadioGroupProps) {
  return (
    <View role="radiogroup" {...Platform.select({ web: { onKeyDown: handleKey } })} {...props} />
  );
}

export type RadioProps = Omit<PressableProps, 'role'> & { checked: boolean };

/** Without styles of its own, except for the focus. */
export function Radio({ checked, ...props }: RadioProps) {
  return (
    <Pressable
      role="radio"
      aria-checked={checked}
      // The Tab key goes to the chosen option, and the arrows to the others.
      {...Platform.select({ web: { tabIndex: checked ? (0 as const) : (-1 as const) } })}
      {...props}
    />
  );
}
