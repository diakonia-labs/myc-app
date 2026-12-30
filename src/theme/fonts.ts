import { Lato_400Regular } from '@expo-google-fonts/lato/400Regular';
import { Lato_700Bold } from '@expo-google-fonts/lato/700Bold';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader/600SemiBold';
import { useFonts } from 'expo-font';

/**
 * Loads the fonts bundled with the app. On iOS and Android each weight is its
 * own family. Returns true once they are ready, or if they failed to load, so
 * the app never gets stuck.
 */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({ Lato_400Regular, Lato_700Bold, Newsreader_600SemiBold });
  return loaded || error !== null;
}
