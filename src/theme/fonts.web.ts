import { Lato_400Regular } from '@expo-google-fonts/lato/400Regular';
import { Lato_700Bold } from '@expo-google-fonts/lato/700Bold';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader/600SemiBold';
import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

const FACES = [
  { family: 'Lato', weight: '400', file: Lato_400Regular },
  { family: 'Lato', weight: '700', file: Lato_700Bold },
  { family: 'Newsreader', weight: '600', file: Newsreader_600SemiBold },
];

/**
 * Web version of fonts.ts. Each family is registered once with its real
 * weights, from the files in the bundle, so it also works without a network.
 */
export function useAppFonts(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loading = FACES.map(async ({ family, weight, file }) => {
      const face = new FontFace(family, `url("${Asset.fromModule(file).uri}")`, { weight });
      document.fonts.add(await face.load());
    });
    void Promise.allSettled(loading).then(() => setReady(true));
  }, []);

  return ready;
}
