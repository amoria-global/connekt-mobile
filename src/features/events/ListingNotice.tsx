/**
 * Where a published event stands with the public events page. Publishing works as before (link, QR code and wishes
 * open at once); the card only joins the events page after our team approves it. Owners see the state here, and the
 * reason when staff declined it. Nothing renders for an unpublished event or for an older server without the field.
 */
import { sayFor, type Named } from '@/features/wishes/naming';
import { Text, View } from 'react-native';
import { StatusChip } from '@/components/ui/StatusChip';
import { fontSize, fontWeight, makeStyles, radii, spacing } from '@/theme';
import type { EventItem } from './types';

export type ListingState = 'PENDING' | 'APPROVED' | 'REJECTED';

export function listingState(event: Pick<EventItem, 'published' | 'listingStatus'>): ListingState | null {
  if (event.published !== true) return null;
  const s = (event.listingStatus ?? '').toUpperCase();
  return s === 'PENDING' || s === 'APPROVED' || s === 'REJECTED' ? s : null;
}

export function listingNoteText(state: ListingState, reason?: string, event?: Named): string | null {
  const say = sayFor(event);
  if (state === 'APPROVED') return null;
  if (state === 'PENDING') {
    return say('Our team is checking this event before it shows on the public events page. Its link, QR code and wishes already work.');
  }
  const why = reason ? ` Reason: ${reason}.` : '';
  return `Our team did not list this event on the public events page.${why} ${say('Its link, QR code and wishes still work.')} Unpublish and publish it again to ask for another review.`;
}

export function ListingChip({ event }: { event: Pick<EventItem, 'published' | 'listingStatus'> }) {
  const state = listingState(event);
  if (!state) return null;
  if (state === 'APPROVED') return <StatusChip label="On events page" tone="success" compact />;
  if (state === 'REJECTED') return <StatusChip label="Not on events page" tone="error" compact />;
  return <StatusChip label="Under review" tone="pending" compact />;
}

export function ListingNote({ event }: { event: Pick<EventItem, 'published' | 'listingStatus' | 'listingReviewNote'> & Partial<Pick<EventItem, 'title' | 'category'>> }) {
  const styles = useStyles();
  const state = listingState(event);
  const text = state ? listingNoteText(state, event.listingReviewNote, event) : null;
  if (!state || !text) return null;
  return (
    <View style={styles.note} accessibilityRole="summary" accessibilityLiveRegion="polite">
      <Text style={styles.title}>{state === 'PENDING' ? 'Waiting for approval' : 'Not on the events page'}</Text>
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  note: { padding: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.glassTop, gap: 2 },
  title: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: c.text },
  body: { fontSize: fontSize.sm, color: c.textSoft },
}));
