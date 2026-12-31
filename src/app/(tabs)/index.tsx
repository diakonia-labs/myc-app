import { useCurrentChurch } from '@/features/church/use-current-church';
import { Screen, ScreenTitle } from '@/ui/screen';

export default function HomeScreen() {
  const church = useCurrentChurch();

  return (
    <Screen layout="page">
      <ScreenTitle>{church?.name}</ScreenTitle>
    </Screen>
  );
}
