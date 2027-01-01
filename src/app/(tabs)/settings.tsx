import Constants from 'expo-constants';
import Globe from 'lucide-react-native/icons/globe';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LanguageSwitch } from '@/features/settings/language-picker';
import { SettingsRow, SettingsSection } from '@/features/settings/settings-section';
import type { Language } from '@/i18n';
import { useWideLayout } from '@/theme/use-layout';
import { Screen, ScreenTitle } from '@/ui/screen';
import { Text } from '@/ui/text';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const wide = useWideLayout();

  return (
    <Screen layout="page">
      <ScreenTitle>{t('settings.title')}</ScreenTitle>
      <View className="w-full max-w-[640px]">
        <SettingsSection title={t('settings.app')}>
          {wide ? (
            <SettingsRow
              icon={Globe}
              title={t('settings.language.title')}
              description={t('settings.language.hint')}
              control={<LanguageSwitch />}
            />
          ) : (
            <SettingsRow
              icon={Globe}
              title={t('settings.language.title')}
              description={t(`settings.language.names.${i18n.language as Language}`)}
              href="/settings/language"
            />
          )}
        </SettingsSection>
      </View>
      <Text variant="caption" className="text-text-secondary">
        {t('settings.version', { version: Constants.expoConfig?.version })}
      </Text>
    </Screen>
  );
}
