import { recordAlbumPurchase } from './api';

/**
 * After a photo purchase settles, the backend records it and answers with the buyer's real unlock code, which it also
 * emails. The record call can fail for a moment (the deposit is not settled on their side yet, a dropped connection),
 * so it is tried again with a growing pause, like the website does. The code is NEVER made up here: a code the server
 * did not issue unlocks nothing, and a buyer who saved or shared it would throw away the real one in their email.
 * Returns the server's code, or null when it could not be obtained, and the caller says so honestly.
 */
export const RECORD_RETRY_PAUSES_MS = [2000, 4000, 8000, 15000, 30000];

export async function recordPurchaseUnlockCode(
  refid: string,
  buyerId: string | undefined,
  pause: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<string | null> {
  for (let attempt = 0; attempt <= RECORD_RETRY_PAUSES_MS.length; attempt++) {
    try {
      const rec = await recordAlbumPurchase(refid, buyerId);
      if (rec.unlockCode) return rec.unlockCode;
    } catch {
      // Not recorded yet, or the connection dropped: try again below.
    }
    if (attempt < RECORD_RETRY_PAUSES_MS.length) await pause(RECORD_RETRY_PAUSES_MS[attempt]);
  }
  return null;
}
