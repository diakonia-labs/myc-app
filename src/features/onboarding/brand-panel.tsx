import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Path } from 'react-native-svg';

import { Logo } from '@/ui/logo';
import { Svg } from '@/ui/svg';
import { Text } from '@/ui/text';

/** Side of the welcome screen in large windows. */
export function BrandPanel() {
  const { t } = useTranslation();
  return (
    <View className="w-[480px] gap-xl bg-nav-bg px-2xl pt-2xl">
      <Logo tone="nav" />
      <Text variant="h1" role="none" aria-level={undefined} className="text-nav-text-active">
        {t('onboarding.brand.slogan')}
      </Text>
      {/* In low windows it is cut from below. */}
      <View
        aria-hidden
        className="mt-auto h-[420px] shrink overflow-hidden rounded-t-[192px] bg-nav-item-active"
      >
        <Svg width={384} height={420} viewBox="0 0 384 420" className="text-nav-bg">
          <Path
            fill="currentColor"
            d="M192 244C136 244 120 208 120 176C172 176 192 200 192 244ZM192 268C192 216 220 192 264 192C264 228 244 268 192 268ZM184 244h16v80h-16Z"
          />
        </Svg>
      </View>
    </View>
  );
}
