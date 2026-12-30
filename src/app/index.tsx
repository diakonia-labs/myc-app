import { useCurrentChurch } from '@/features/church/use-current-church';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';

export default function HomeScreen() {
  const church = useCurrentChurch();

  return (
    <Screen>
      <Text variant="h2" aria-level={1}>
        {church?.name}
      </Text>
    </Screen>
  );
}
