import { usePathname } from 'expo-router';
import { isQuietPath, useHolds } from './quietTime';

/** True while nothing may interrupt or decorate the screen (see quietTime). */
export function useQuietTime(): boolean {
  const holds = useHolds((s) => s.holds);
  const path = usePathname();
  return holds > 0 || isQuietPath(path ?? '');
}
