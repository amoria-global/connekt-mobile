import { useSay } from '@/features/wishes/Say';
import { memo, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { Wish } from '@/features/wishes/types';
import { wishVideoSource } from '@/features/wishes/wishVideo';
import { useAuth } from '@/store/auth';
import { fonts, onMedia } from '@/theme';

function Clip({ url, preparing }: { url: string; preparing?: boolean }) {
  const say = useSay();
  const token = useAuth((st) => st.session?.token);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const player = useVideoPlayer(wishVideoSource(url, token), (p) => {
    p.play();
  });
  useEffect(() => {
    setStatus('loading');
    const sub = player.addListener('statusChange', ({ status: st }) => {
      if (st === 'readyToPlay') setStatus('ready');
      else if (st === 'error') setStatus('error');
    });
    return () => sub.remove();
  }, [player, url]);

  if (status === 'error') {
    return (
      <View style={s.fallback} accessibilityLiveRegion="polite">
        <Ionicons name="videocam-off-outline" size={36} color={onMedia.text} />
        <Text style={s.fallbackText}>{preparing ? 'This video is still being prepared. Try again in a minute.' : 'This video can’t be played in the app.'}</Text>
        <Pressable onPress={() => Linking.openURL(url).catch(() => undefined)} accessibilityRole="button" accessibilityLabel="Open the video in your browser" style={s.open}>
          <Text style={s.openText}>Open in browser</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <>
      <VideoView player={player} style={StyleSheet.absoluteFill} nativeControls contentFit="contain" accessibilityLabel={say('Video wish')} />
      {status === 'loading' ? <ActivityIndicator style={StyleSheet.absoluteFill} color={onMedia.text} accessibilityLabel="Loading the video" /> : null}
    </>
  );
}

/** Plays a video wish full screen. Used by the viewer's feed and the host's moderation queue. */
export const WishVideoModal = memo(function WishVideoModal({ wish, onClose }: { wish: Wish | null; onClose: () => void }) {
  const reduced = useReducedMotion();
  return (
    <Modal visible={!!wish} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <View style={s.player}>
        {wish?.videoUrl ? <Clip key={wish.videoUrl} url={wish.videoUrl} preparing={wish.videoStatus === 'PROCESSING'} /> : null}
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close video" style={s.close}>
          <Ionicons name="close" size={24} color={onMedia.text} />
        </Pressable>
      </View>
    </Modal>
  );
});

const s = StyleSheet.create({
  player: { flex: 1, backgroundColor: onMedia.black, justifyContent: 'center' },
  close: { position: 'absolute', top: 44, right: 12, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: onMedia.smoke },
  fallback: { alignItems: 'center', gap: 12, paddingHorizontal: 32 },
  fallbackText: { color: onMedia.text, fontFamily: fonts.medium, fontSize: 15, textAlign: 'center' },
  open: { minHeight: 48, paddingHorizontal: 20, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: onMedia.smoke },
  openText: { color: onMedia.text, fontFamily: fonts.bold, fontSize: 15 },
});
