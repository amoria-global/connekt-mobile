import type { Wish } from '@/features/wishes/types';

/** What the host is told about a video's social media agreement. Same sentences as the web host pages. */
export const consentLine = (w: Pick<Wish, 'consentAt'>) =>
  w.consentAt ? 'Sender agreed it may be shared on your social media pages.' : 'No agreement recorded for social media use. Ask the sender before you share it.';
