import { colorScheme } from 'nativewind';
import { useLayoutEffect } from 'react';
import { useColorScheme } from 'react-native';

/** On web, NativeWind only reacts to the `dark` class, so we keep it in sync. */
export function useSystemColorScheme(): void {
  const system = useColorScheme();

  useLayoutEffect(() => {
    colorScheme.set(system === 'dark' ? 'dark' : 'light');
  }, [system]);
}
