import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { BrandPanel } from '@/features/onboarding/brand-panel';
import { useBrandPanelLayout } from '@/theme/use-layout';
import { Logo } from '@/ui/logo';
import { Screen } from '@/ui/screen';

/** Form outside the sections of the app, with the brand next to it or above. */
export function BrandLayout({ children }: PropsWithChildren) {
  const withPanel = useBrandPanelLayout();
  return (
    <View className="flex-1 flex-row bg-bg-page">
      {withPanel ? <BrandPanel /> : null}
      <Screen>
        {withPanel ? null : <Logo />}
        {children}
      </Screen>
    </View>
  );
}
