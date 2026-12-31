import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';

import { Screen, ScreenTitle } from '@/ui/screen';
import { Text } from '@/ui/text';

export default function SettingsScreen() {
  const { t } = useTranslation();

  return (
    <Screen layout="page">
      <ScreenTitle>{t('settings.title')}</ScreenTitle>
      <Text variant="caption" className="text-text-secondary">
        {t('settings.version', { version: Constants.expoConfig?.version })}
      </Text>
    </Screen>
  );
}
