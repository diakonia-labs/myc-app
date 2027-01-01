import { useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type TextInput } from 'react-native';

import type { PasswordScreenProps } from '@/db/provider';
import { BrandLayout } from '@/features/onboarding/brand-layout';
import { useBrandPanelLayout } from '@/theme/use-layout';
import { Button } from '@/ui/button';
import { Notice } from '@/ui/notice';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';

const MIN_LENGTH = 12;

/** For computers with nowhere safe to keep the key: Linux without a keyring. */
// TODO(DKLBS-13): offer to restore a backup, as in the Penpot design.
export function PasswordScreen({ mode, onSubmit }: PasswordScreenProps) {
  const { t } = useTranslation();
  const withPanel = useBrandPanelLayout();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const repeatedRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [status, setStatus] = useState<
    'idle' | 'opening' | 'empty' | 'short' | 'different' | 'wrong'
  >('idle');
  const creating = mode === 'create';

  async function submit() {
    if (status === 'opening') return;
    // Counts letters as the user sees them, not as they are stored.
    const length = [...password.normalize('NFKC')].length;
    if (creating ? length < MIN_LENGTH : length === 0) {
      setStatus(creating ? 'short' : 'empty');
      passwordRef.current?.focus();
      return;
    }
    if (creating && repeated !== password) {
      setStatus('different');
      repeatedRef.current?.focus();
      return;
    }
    setStatus('opening');
    // If it is right, the app replaces this screen.
    if (!(await onSubmit(password))) {
      setStatus('wrong');
      passwordRef.current?.focus();
    }
  }

  function edit(setValue: (value: string) => void) {
    return (value: string) => {
      setValue(value);
      if (status !== 'opening') setStatus('idle');
    };
  }

  const passwordErrors: Partial<Record<typeof status, string>> = {
    empty: t('unlock.password.empty'),
    short: t('unlock.password.short', { count: MIN_LENGTH }),
    wrong: t('unlock.password.wrong'),
  };

  return (
    <BrandLayout>
      <View className="gap-xs">
        <Text variant="h1">{t(`unlock.password.${mode}.title`)}</Text>
        <Text className="text-text-secondary">{t(`unlock.password.${mode}.body`)}</Text>
      </View>
      <TextField
        ref={passwordRef}
        label={t('unlock.password.label')}
        hint={creating ? t('unlock.password.hint', { count: MIN_LENGTH }) : undefined}
        error={passwordErrors[status]}
        value={password}
        onChangeText={edit(setPassword)}
        onSubmitEditing={creating ? () => repeatedRef.current?.focus() : submit}
        submitBehavior="submit"
        secureTextEntry
        autoCapitalize="none"
        autoComplete={creating ? 'new-password' : 'current-password'}
        autoFocus
      />
      {creating ? (
        <>
          <TextField
            ref={repeatedRef}
            label={t('unlock.password.repeat')}
            error={status === 'different' ? t('unlock.password.different') : undefined}
            value={repeated}
            onChangeText={edit(setRepeated)}
            onSubmitEditing={submit}
            submitBehavior="submit"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
          />
          <Notice tone="warning" title={t('unlock.password.warningTitle')}>
            {t('unlock.password.warningBody')}
          </Notice>
        </>
      ) : null}
      <Button size={withPanel ? 'md' : 'lg'} disabled={status === 'opening'} onPress={submit}>
        {t(`unlock.password.${mode}.submit`)}
      </Button>
    </BrandLayout>
  );
}
