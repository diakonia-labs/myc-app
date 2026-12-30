import * as SplashScreen from 'expo-splash-screen';
import { useEffect, type PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Logo } from '@/ui/logo';
import { Notice } from '@/ui/notice';

// TODO(DKLBS-6): open the database with @powersync/web and render the children.
export function DatabaseProvider(_props: PropsWithChildren) {
  const { t } = useTranslation();

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <View className="w-full max-w-[432px] gap-lg self-center px-md py-3xl">
      <Logo />
      <Notice title={t('webUnavailable.title')}>{t('webUnavailable.body')}</Notice>
    </View>
  );
}
