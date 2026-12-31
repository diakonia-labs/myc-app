import { usePowerSync } from '@powersync/react';
import { useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type TextInput } from 'react-native';

import { createChurch, parseChurchName } from '@/features/church/create-church';
import { BrandPanel } from '@/features/onboarding/brand-panel';
import { useBrandPanelLayout } from '@/theme/use-layout';
import { Button } from '@/ui/button';
import { Logo } from '@/ui/logo';
import { Notice } from '@/ui/notice';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const db = usePowerSync();
  const withPanel = useBrandPanelLayout();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [name, setName] = useState('');
  const [status, setStatus] = useState<'idle' | 'missing-name' | 'saving' | 'failed'>('idle');

  async function submit() {
    if (status === 'saving') return;
    if (!parseChurchName(name)) {
      setStatus('missing-name');
      inputRef.current?.focus();
      return;
    }
    setStatus('saving');
    try {
      // The root layout goes to the home screen as soon as the church exists.
      await createChurch(db, name);
    } catch {
      setStatus('failed');
    }
  }

  return (
    <View className="flex-1 flex-row">
      {withPanel ? <BrandPanel /> : null}
      <Screen>
        {withPanel ? null : <Logo />}
        <View className="gap-xs">
          <Text variant="h1">{t('onboarding.welcome.title')}</Text>
          <Text className="text-text-secondary">{t('onboarding.welcome.body')}</Text>
        </View>
        <TextField
          ref={inputRef}
          label={t('onboarding.welcome.churchName')}
          placeholder={t('onboarding.welcome.churchNamePlaceholder')}
          hint={t('onboarding.welcome.churchNameHint')}
          error={status === 'missing-name' ? t('onboarding.welcome.churchNameRequired') : undefined}
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (status !== 'saving') setStatus('idle');
          }}
          onSubmitEditing={submit}
          autoCapitalize="sentences"
          returnKeyType="done"
        />
        <Notice title={t('onboarding.welcome.localDataTitle')}>
          {t('onboarding.welcome.localDataBody')}
        </Notice>
        {status === 'failed' ? (
          <Notice role="alert" tone="error" title={t('onboarding.welcome.createError')} />
        ) : null}
        <Button size={withPanel ? 'md' : 'lg'} disabled={status === 'saving'} onPress={submit}>
          {t('onboarding.welcome.create')}
        </Button>
      </Screen>
    </View>
  );
}
