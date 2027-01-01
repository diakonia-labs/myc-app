import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LanguageList } from '@/features/settings/language-picker';
import { Screen, ScreenHeader } from '@/ui/screen';
import { Text } from '@/ui/text';

/** Only linked from narrow windows. In wide ones, Settings changes it in place. */
export default function LanguageScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen layout="page">
      <ScreenHeader
        title={t('settings.language.title')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings'))}
      />
      <View className="w-full max-w-[640px] gap-md">
        <LanguageList />
        <Text variant="body-sm" className="text-text-secondary">
          {t('settings.language.note')}
        </Text>
      </View>
    </Screen>
  );
}
