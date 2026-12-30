import { cssInterop } from 'nativewind';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/ui/text';

cssInterop(Svg, { className: { target: 'style', nativeStyleToProp: { color: true } } });

const APP_NAME = 'Manage Your Church';

export type LogoProps = {
  /** `nav` is for the navigation bars, which have a dark background. */
  tone?: 'brand' | 'nav';
  symbolOnly?: boolean;
};

export function Logo({ tone = 'brand', symbolOnly = false }: LogoProps) {
  const nav = tone === 'nav';
  return (
    <View
      className="flex-row items-center gap-[10px]"
      {...(symbolOnly ? { role: 'img', 'aria-label': APP_NAME } : null)}
    >
      <View
        className={
          nav
            ? 'h-[38px] w-[32px] rounded-b-[8px] rounded-t-lg bg-nav-brand-mark'
            : 'h-[38px] w-[32px] rounded-b-[8px] rounded-t-lg bg-brand-mark'
        }
      >
        <Svg
          width={32}
          height={38}
          viewBox="0 0 32 38"
          aria-hidden
          className={nav ? 'text-nav-brand-mark-fg' : 'text-brand-mark-fg'}
        >
          <Path
            fill="currentColor"
            d="M16 23C9 23 7 18.5 7 14.5C13.5 14.5 16 17.5 16 23ZM16 26C16 19.5 19.5 16.5 25 16.5C25 21 22.5 26 16 26ZM16 23a1 1 0 0 1 1 1v8a1 1 0 0 1-2 0v-8a1 1 0 0 1 1-1Z"
          />
        </Svg>
      </View>
      {symbolOnly ? null : (
        <Text
          variant="h3"
          role="none"
          className={
            nav ? 'max-w-[140px] text-nav-brand-wordmark' : 'max-w-[140px] text-brand-wordmark'
          }
        >
          {APP_NAME}
        </Text>
      )}
    </View>
  );
}
