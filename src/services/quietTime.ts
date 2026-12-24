import { useEffect } from 'react';
import { create } from 'zustand';

/**
 * Moments that nothing may interrupt or decorate: paying, uploading, watching or running a live stream, identity checks. A required
 * update waits until they are over (its full-screen page used to cover a buyer coming back from the card page, and reloading lost the
 * payment being waited for), and the festive layer stays off, because it animates on top of video.
 */
export const useHolds = create<{ holds: number }>(() => ({ holds: 0 }));

/** Holds quiet time while `active`, for work that is not a screen of its own (a payment sheet, an upload). */
export function useQuietWhile(active: boolean) {
  useEffect(() => {
    if (!active) return;
    useHolds.setState((s) => ({ holds: s.holds + 1 }));
    return () => useHolds.setState((s) => ({ holds: s.holds - 1 }));
  }, [active]);
}

const QUIET_PATHS = /^\/(events\/(pay|live-stream)|stream\/|payment\/|pay-on-tv|kyc)/;
export const isQuietPath = (path: string) => QUIET_PATHS.test(path);
