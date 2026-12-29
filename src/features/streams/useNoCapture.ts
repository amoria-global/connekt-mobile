import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useNoCaptureFlag } from '@/features/live/appFlags';
import { allowScreenCapture, preventScreenCapture } from '@/utils/screenCapture';

let next = 0;

/**
 * No screenshots and no recordings while a live show is on the screen. Android makes them black and tells the person itself; an iPhone gives
 * an empty picture and covers the screen while it is recorded or mirrored. To see a show on a television there is "Watch on TV", which sends
 * the event to the TV instead of a copy of the screen.
 *
 * It can be switched off for iPhones or for Android phones from the website (appFlags.ts), without an app update.
 *
 * Every player holds a key of its own, so one that closes never opens the screen under another one, or under a photo preview.
 */
export function useNoCapture(playing: boolean) {
  const wanted = useNoCaptureFlag(Platform.OS);
  useEffect(() => {
    if (!playing || !wanted) return undefined;
    const key = `live-${++next}`;
    void preventScreenCapture(key);
    return () => { void allowScreenCapture(key); };
  }, [playing, wanted]);
}
