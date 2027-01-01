import { SaveVideo } from './SaveVideo';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '@/theme';
import { V } from '@/features/streams/viewer/viewerTheme';
import { formatClock } from '@/features/wishes/composer';
import type { Wish } from '@/features/wishes/types';
import type { FeedState } from './WishesFeed';
import { PillButton, SectionCard, SkelBlock, StateNote } from './shared';
import { consentLine } from './consentLine';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { FilmList: (require('@/next/live/Wishes') as typeof import('@/next/live/Wishes')).FilmList } : null;

/**
 * Host: the video messages viewers sent in the live chat, newest first, with whether each sender agreed it may appear on
 * the host's social media pages (the same line the wish queue shows). Read only: a chat video has no approve or hide.
 * Same props on web (ChatVideoList in the dashboard).
 */
export const ChatVideoList = memo(function ChatVideoList({ state, videos, onRetry, onPlay, eventId }: { eventId?: string; state: FeedState; videos: Wish[]; onRetry: () => void; onPlay: (w: Wish) => void }) {
  if (next) return <next.FilmList state={state} videos={videos} onRetry={onRetry} onPlay={onPlay} save={(w) => (eventId ? <SaveVideo eventId={eventId} wish={w} /> : null)} />;
  const agreed = videos.filter((v) => v.consentAt).length;
  return (
    <SectionCard
      title="Live chat videos"
      subtitle={state === 'ready' && videos.length > 0 ? `${agreed} of ${videos.length} agreed to social media use` : 'Video messages viewers sent in the chat, and who agreed to social media use'}
    >
      {state === 'loading' ? (
        <View style={{ gap: 12 }} accessibilityRole="progressbar" accessibilityLabel="Loading video messages">
          {[0, 1].map((i) => (
            <View key={i} style={{ gap: 8 }}>
              <SkelBlock width="40%" height={12} />
              <SkelBlock width="90%" height={12} />
            </View>
          ))}
        </View>
      ) : state === 'error' ? (
        <StateNote icon="cloud-offline-outline" text="Could not load the video messages." actionLabel="Try again" onAction={onRetry} />
      ) : videos.length === 0 ? (
        <StateNote icon="videocam-outline" text="No video messages in the chat yet." />
      ) : (
        <View style={{ gap: 12 }}>
          {videos.map((w) => (
            <View key={w.id} style={s.item}>
              <View style={s.top}>
                <Text style={s.name} numberOfLines={1}>
                  {w.authorName}
                </Text>
                <Text style={s.meta}>{w.durationSeconds ? formatClock(w.durationSeconds) : 'Video'}</Text>
              </View>
              <Text style={s.meta} testID="consent-state">
                {consentLine(w)}
              </Text>
              <View style={s.actions}>
                <PillButton label="Watch" icon="play" onPress={() => onPlay(w)} />
                {eventId ? <SaveVideo eventId={eventId} wish={w} /> : null}
              </View>
            </View>
          ))}
        </View>
      )}
    </SectionCard>
  );
});

const s = StyleSheet.create({
  item: { gap: 6, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: V.border },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: V.text },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: V.textMuted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
