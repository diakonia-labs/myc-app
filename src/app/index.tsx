import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/ui/logo';
import { Text } from '@/ui/text';

// Only the header of the welcome screen: the form comes with the local database.
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-bg-page" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[432px] gap-lg self-center px-md py-lg">
        <Logo />
        <View className="gap-xs">
          <Text variant="h1">{t('onboarding.welcome.title')}</Text>
          <Text className="text-text-secondary">{t('onboarding.welcome.body')}</Text>
        </View>
      </View>
    </View>
  );
}
