/** What the owner of an event can do with it now. The conditions are those of the older card (features/events/ClientEventsDashboard). */
import { isLiveNow } from '@/features/client/homeModel';
import { isDraftEvent } from '@/features/events/clientEventsModel';
import type { EventItem } from '@/features/events/types';
import { isOpenHybrid, modeOf } from '@/features/hybrid/hybridUi';

export type Step = 'draft' | 'answers' | 'choose' | 'ended' | 'post' | 'watch' | 'control' | 'open';
const OVER = ['COMPLETED', 'DONE', 'CANCELLED', 'CANCELED'];

export const isHybridDraft = (e: EventItem) => isDraftEvent(e) && ((e.status ?? '').toUpperCase() === 'DRAFT' || (e.bookingStatus ?? '').toUpperCase() === 'DRAFT' || (e.description ?? '').includes('[DRAFT_STATE]') || modeOf(e.bookingMode) === 'HYBRID');

/** The most pressing first. "open" is always there, last. */
export function stepsOf(e: EventItem, organizer: boolean): Step[] {
  const status = (e.status ?? '').toUpperCase(), draft = isHybridDraft(e), out: Step[] = [];
  if (isLiveNow(e)) out.push(organizer ? 'control' : 'watch');
  if (draft) out.push('draft');
  if (isOpenHybrid(e.bookingMode, status, !!e.photographerName)) out.push(['MATCHES_AWAITING_SELECTION', 'CANDIDATES_AVAILABLE'].includes(status) ? 'choose' : ['HYBRID_TIMEOUT', 'MATCHING_FAILED'].includes(status) ? 'ended' : 'answers');
  if (!draft && !e.photographerName && modeOf(e.bookingMode) === 'DIRECT' && !OVER.includes(status)) out.push('post');
  return [...out, 'open'];
}
