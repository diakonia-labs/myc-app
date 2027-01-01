import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { DatabaseKeyProblem } from '@/db/database-key-error';
import { Button } from '@/ui/button';
import { Logo } from '@/ui/logo';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';

export type KeyErrorScreenProps = { problem: DatabaseKeyProblem; onRetry: () => void };

/** The data is on the device, but its key is missing or does not open it. */
// TODO(DKLBS-13): offer to restore a backup, as in the Penpot design.
export function KeyErrorScreen({ problem, onRetry }: KeyErrorScreenProps) {
  const { t } = useTranslation();
  return (
    <Screen>
      <Logo />
      <View role="alert" className="gap-xs">
        <Text variant="h1">{t('unlock.keyError.title')}</Text>
        <Text className="text-text-secondary">{t(`unlock.keyError.${problem}`)}</Text>
      </View>
      <Button size="lg" onPress={onRetry}>
        {t('unlock.keyError.retry')}
      </Button>
    </Screen>
  );
}
