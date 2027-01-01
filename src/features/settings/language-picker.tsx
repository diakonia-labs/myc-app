import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LANGUAGES, setLanguage } from '@/i18n';
import { cn } from '@/lib/cn';
import { Card } from '@/ui/card';
import { Icon } from '@/ui/icon';
import { Radio, RadioGroup } from '@/ui/radio-group';
import { Text } from '@/ui/text';

const FOCUS = 'web:outline-none web:focus-visible:outline-2 web:focus-visible:outline-border-focus';

/** One option next to the other, for a settings row in a wide window. */
export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <RadioGroup
      aria-label={t('settings.language.title')}
      className="flex-row gap-xxs rounded-md bg-bg-subtle p-xxs"
    >
      {LANGUAGES.map((language) => {
        const checked = language === i18n.language;
        return (
          <Radio
            key={language}
            checked={checked}
            hitSlop={4}
            onPress={() => setLanguage(language)}
            className={cn(
              'h-[36px] w-[92px] items-center justify-center rounded-sm border-thin',
              checked ? 'border-border-strong bg-bg-surface' : 'border-bg-subtle bg-bg-subtle',
              FOCUS,
            )}
          >
            <Text variant="label" className={checked ? 'text-text-primary' : 'text-text-secondary'}>
              {t(`settings.language.names.${language}`)}
            </Text>
          </Radio>
        );
      })}
    </RadioGroup>
  );
}

/** One option under the other, each with its name in the current language. */
export function LanguageList() {
  const { t, i18n } = useTranslation();
  return (
    <Card>
      <RadioGroup aria-label={t('settings.language.title')}>
        {LANGUAGES.map((language, index) => {
          const checked = language === i18n.language;
          return (
            <Radio
              key={language}
              checked={checked}
              onPress={() => setLanguage(language)}
              className={cn(
                'min-h-[68px] flex-row items-center gap-sm px-md py-sm active:bg-bg-subtle web:hover:bg-bg-subtle',
                index > 0 && 'border-t-thin border-border-default',
                FOCUS,
                'web:focus-visible:-outline-offset-2',
              )}
            >
              <View className="flex-1">
                <Text variant="label">{t(`settings.language.names.${language}`)}</Text>
                <Text variant="body-sm" className="text-text-secondary">
                  {checked
                    ? t('settings.language.current')
                    : t(`settings.language.translatedNames.${language}`)}
                </Text>
              </View>
              {checked ? (
                <Icon as={Check} className="h-icon-lg w-icon-lg text-icon-accent" />
              ) : null}
            </Radio>
          );
        })}
      </RadioGroup>
    </Card>
  );
}
