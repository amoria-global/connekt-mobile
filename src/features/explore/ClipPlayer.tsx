/**
 * The clip player of the item page. Before purchase it plays only the server-made 10 second watermarked preview (the
 * file is that long, so nothing here is what stops it) and shows the locked rest of the clip on its timeline; with
 * `owned` it plays the signed full clip with no watermark and the whole timeline. Nothing here is a purchase: the ended
 * card and the buttons around it are the item page's.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, onMedia, radii, spacing } from '@/theme';
import { clock } from './layout';
import { clockPair, previewShare } from './clipPlayback';

export function ClipPlayer({ url, previewSeconds, fullSeconds, owned, replayKey, onEnd, canBuy }: {
  url: string; previewSeconds: number; fullSeconds: number; owned: boolean; replayKey: number; onEnd: () => void; canBuy: boolean;
}) {
  const { t } = useLanguage();
  const styles = useStyles();
  const [now, setNow] = useState(0);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const ended = useRef(false);
  const length = owned ? fullSeconds : previewSeconds;
  const player = useVideoPlayer(url, p => { p.muted = true; p.timeUpdateEventInterval = 0.25; p.play(); });

  useEffect(() => {
    const a = player.addListener('timeUpdate', e => {
      setNow(e.currentTime);
      // The preview file ends by itself; this only keeps the clock honest if a player ever runs a hair past it.
      if (!owned && e.currentTime >= previewSeconds - 0.05 && !ended.current) { ended.current = true; player.pause(); onEnd(); }
    });
    const b = player.addListener('playToEnd', () => { if (!ended.current) { ended.current = true; onEnd(); } });
    const c = player.addListener('playingChange', e => setPlaying(e.isPlaying));
    return () => { a.remove(); b.remove(); c.remove(); };
  }, [player, owned, previewSeconds, onEnd]);
  useEffect(() => { player.muted = muted; }, [muted, player]);
  useEffect(() => {
    if (replayKey > 0) { ended.current = false; player.currentTime = 0; player.play(); }
  }, [replayKey, player]);

  const share = owned ? 1 : previewShare(previewSeconds, fullSeconds);
  const played = Math.min(1, now / Math.max(1, length)) * share * 100;
  return (
    <View style={styles.wrap}>
      <VideoView player={player} style={styles.video} contentFit="contain" nativeControls={false} />
      <View style={styles.pill} accessibilityLabel={owned ? t('explore_fullClipYours') : t('explore_previewFirst').replace('{s}', String(previewSeconds))}>
        <Ionicons name={owned ? 'checkmark-circle' : 'pulse'} size={13} color={onMedia.text} />
        <Text style={styles.pillText}>{owned ? t('explore_fullClipYours') : t('explore_previewFirst').replace('{s}', String(previewSeconds))}</Text>
      </View>
      <View style={styles.controls}>
        <Pressable onPress={() => (playing ? player.pause() : player.play())} accessibilityRole="button" accessibilityLabel={playing ? t('explore_pause') : t('explore_play')} hitSlop={8} style={styles.btn}>
          <Ionicons name={playing ? 'pause' : 'play'} size={18} color={onMedia.text} />
        </Pressable>
        <View style={styles.timeline} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: Math.round(length), now: Math.round(now) }}>
          <View style={[styles.locked, { left: `${share * 100}%` }]} />
          <View style={[styles.played, { width: `${played}%` }]} />
          {!owned && share < 1 && (
            <View style={[styles.mark, { left: `${share * 100}%` }]}>
              <Ionicons name="lock-closed" size={9} color={onMedia.text} /><Text style={styles.markText}>{clock(previewSeconds)}</Text>
            </View>
          )}
        </View>
        <Pressable onPress={() => setMuted(m => !m)} accessibilityRole="button" accessibilityState={{ selected: !muted }} accessibilityLabel={muted ? t('explore_unmute') : t('explore_mute')} hitSlop={8} style={styles.btn}>
          <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={18} color={onMedia.text} />
        </Pressable>
      </View>
      <View style={styles.labels}>
        <Text style={styles.labelText}>{owned ? clockPair(now, fullSeconds) : `${clockPair(now, previewSeconds)} ${t('explore_previewWord')}`}</Text>
        {!owned && <Text style={styles.labelText}>{canBuy ? `🔒 ${t('explore_afterPurchase').replace('{full}', clock(fullSeconds))}` : `🔒 ${clock(fullSeconds)}`}</Text>}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { flex: 1, backgroundColor: onMedia.ground },
  video: { flex: 1, width: '100%' },
  pill: { position: 'absolute', left: spacing.lg, top: 64, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, minHeight: 26, borderRadius: radii.full, backgroundColor: onMedia.smoke },
  pillText: { color: onMedia.text, fontFamily: fonts.semibold, fontSize: fontSize.xs },
  controls: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: 28, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  btn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: onMedia.smoke },
  timeline: { flex: 1, height: 6, borderRadius: 3, backgroundColor: onMedia.smoke, justifyContent: 'center' },
  locked: { position: 'absolute', right: 0, top: 0, bottom: 0, borderTopRightRadius: 3, borderBottomRightRadius: 3, backgroundColor: onMedia.text, opacity: 0.28 },
  played: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 3, backgroundColor: c.accent },
  mark: { position: 'absolute', top: -20, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, borderRadius: radii.full, backgroundColor: onMedia.smoke, transform: [{ translateX: -22 }] },
  markText: { color: onMedia.text, fontFamily: fonts.semibold, fontSize: 10 },
  labels: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: 6, flexDirection: 'row', justifyContent: 'space-between' },
  labelText: { color: onMedia.text, fontFamily: fonts.regular, fontSize: fontSize.xs },
}));
