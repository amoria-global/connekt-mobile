/**
 * Placeholder route for the "More" tab.
 *
 * The bottom bar intercepts taps on this tab via `listeners.tabPress` and
 * opens a bottom-sheet modal instead of navigating here, so this screen
 * is never actually rendered. It only exists so expo-router has a
 * registered route for the tab button.
 */
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';
import { NEXT } from '@/next/shell/flag';
import You from '@/next/shell/You';

/** In the new look this is the room of the person (src/next/shell/You.tsx). */
export default function MoreScreen() {
  return NEXT ? <You /> : <HomeInstead />;
}

function HomeInstead() {
  const { t } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    router.replace('/');
  }, [router]);

  return <View />;
}
