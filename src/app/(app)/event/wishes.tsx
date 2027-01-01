/**
 * The host's Event wishes screen: every wish viewers sent for an event, upcoming or live, with Approve and Hide, the
 * Wish invites switch and the link and QR to collect more. It does not need a stream, so a host who has not gone live,
 * or a client whose photographer streams, can still read and moderate wishes. Opened from the event screen with
 * ?id=<eventId>&title=<name>. The same page exists on web (HostWishesHost).
 */
import { Naming, useSay } from '@/features/wishes/Say';
import { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HostWishInvitesRow } from '@/features/wishes/HostWishInvitesRow';
import { ChatVideoList, EventHeader, InviteOthers, ModerationQueue } from '@/features/live/sections';
import { useHostChatVideos, useHostWishes } from '@/features/wishes/useWishFeed';
import { WishVideoModal } from '@/features/live/sections/WishVideoModal';
import { WishClipsCard } from '@/features/live/sections/WishClipsCard';
import { Toast, useToast } from '@/features/streams/studio/Toast';
import { wishLink } from '@/features/wishes/wishPage';
import type { Wish } from '@/features/wishes/types';
import { V } from '@/features/streams/viewer/viewerTheme';
import { fonts } from '@/theme';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { Wishes: (require('@/next/live/Wishes') as typeof import('@/next/live/Wishes')).default, Block: (require('@/next/page') as typeof import('@/next/page')).Block, useAirWords: (require('@/next/live/words') as typeof import('@/next/live/words')).useAirWords } : null;

/** A wedding has wishes, every other event has moments: everything on the screen says it that way. */
export default function EventWishesScreen() {
  const { id, title, category } = useLocalSearchParams<{ id: string; title?: string; category?: string }>();
  return <Naming event={title || category ? { title, category } : null}><HostWishes id={id} title={title} /></Naming>;
}

function HostWishes({ id, title }: { id: string; title?: string }) {
  const say = useSay();
  const air = next?.useAirWords();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { toast, show } = useToast();
  const hostWishes = useHostWishes(id);
  const chatVideos = useHostChatVideos(id);
  const [playing, setPlaying] = useState<Wish | null>(null);
  const name = title || 'Event';
  const none = hostWishes.state === 'ready' && hostWishes.wishes.length === 0;

  const onShare = async () => {
    try {
      await Share.share({ title: name, message: `${say('Send a wish')} for "${name}"\n${wishLink(id)}` });
    } catch {
      // dismissed
    }
  };

  const queue = (
    <ModerationQueue
      state={hostWishes.state}
      wishes={hostWishes.wishes}
      busyId={hostWishes.busyId}
      onApprove={(w) => hostWishes.approve(w).catch(() => show(air?.badShow ?? 'Could not approve it'))}
      onHide={(w) => hostWishes.hide(w).catch(() => show(air?.badHide ?? 'Could not hide it'))}
      onRetry={hostWishes.reload}
      onPlay={setPlaying}
      eventId={id}
    />
  );
  if (next) return (
    <View style={{ flex: 1 }}>
      <next.Wishes name={name} again={() => { hostWishes.reload(); chatVideos.reload(); }}>
        {queue}
        <next.Block title=""><HostWishInvitesRow eventId={id} /></next.Block>
        <InviteOthers eventId={id} title={name} prominent />
        <WishClipsCard eventId={id} title={name} />
        <ChatVideoList state={chatVideos.state} videos={chatVideos.videos} onRetry={chatVideos.reload} onPlay={setPlaying} eventId={id} />
      </next.Wishes>
      <WishVideoModal wish={playing} onClose={() => setPlaying(null)} />
      <Toast message={toast} top={64} />
    </View>
  );

  return (
    <View style={s.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <EventHeader title={name} onBack={() => router.back()} onShare={onShare} topInset={insets.top} />
        <View style={[s.pad, s.stack]}>
          {queue}
          <ChatVideoList state={chatVideos.state} videos={chatVideos.videos} onRetry={chatVideos.reload} onPlay={setPlaying} eventId={id} />
          {none ? <Text style={s.hint}>{say('No wishes yet. Share the wish link so guests can send theirs.')}</Text> : null}
          <HostWishInvitesRow eventId={id} />
          <InviteOthers eventId={id} title={name} prominent />
          <WishClipsCard eventId={id} title={name} />
        </View>
      </ScrollView>
      <WishVideoModal wish={playing} onClose={() => setPlaying(null)} />
      <Toast message={toast} top={insets.top + 64} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: V.bg },
  pad: { paddingHorizontal: 14 },
  stack: { gap: 12 },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: V.textMuted ?? V.text },
});
