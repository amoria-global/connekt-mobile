/**
 * What everybody sees when a gift arrives on a live stream: a banner in the picture, which counts up when the same person sends the same
 * gift again, and the show of the gift (GiftAct). Small gifts play in the picture; big ones fill the screen, so a screen whose picture is
 * only a part of it passes `big={false}` here and puts a `GiftBigShow` over everything. Shows wait for each other.
 *
 * Display only, and touches go through it. It draws on all platforms: showing somebody's gift is not a purchase, so no policy gates it.
 *
 * Feed it an append-only `events` array, deduped by id (the chat row's id) by the caller. What is already in it on mount is taken as seen,
 * so entering full screen never plays old gifts again.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutLeft, SlideInLeft, ZoomIn } from 'react-native-reanimated';
import { fonts, onFill } from '@/theme';
import { giftFaces, giftLight, giftRoom } from '@/theme/gifts';
import { GiftAct } from './GiftAct';
import type { GiftEvent } from './giftMeta';
import { GIFT_ART, giftName, giftSize, kindOf, useGiftWords } from './giftLooks';

export { parseGiftMeta, type GiftEvent, type GiftMeta } from './giftMeta';
export { formatGiftUsd, formatGiftUsdBase } from './giftMoney';

/** The gifts that are new since the last look; those that were there from the start are not. */
function useNewGifts(events: GiftEvent[], onNew: (fresh: GiftEvent[]) => void) {
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (seen.current === null) { seen.current = new Set(events.map((e) => e.id)); return; }
    const known = seen.current, fresh = events.filter((e) => !known.has(e.id));
    if (!fresh.length) return;
    fresh.forEach((e) => known.add(e.id));
    onNew(fresh);
  }, [events, onNew]);
}
/** One after the other. When many arrive at once the dearest are played and the rest only have their banner. */
const queue = (line: GiftEvent[], fresh: GiftEvent[]) => { const all = [...line, ...fresh]; return all.length <= 5 ? all : [all[0], ...all.slice(1).sort((a, b) => b.amountUsd - a.amountUsd).slice(0, 4)]; };

export function GiftFace({ name, size = 34 }: { name: string; size?: number }) {
  const hue = giftFaces[[...name].reduce((n, x) => n + x.charCodeAt(0), 0) % giftFaces.length];
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: hue, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.bold, fontSize: size * 0.44, color: onFill }}>{name.trim().charAt(0).toUpperCase()}</Text></View>;
}

type Banner = { key: string; gift: GiftEvent; count: number };
const STAY_MS = 5200;

export function GiftOverlay({ events, bannerBottom = 56, big = true, style }: { events: GiftEvent[]; /** From the lower edge of the picture to the banners. */ bannerBottom?: number; /** Whether big gifts play here too. */ big?: boolean; style?: StyleProp<ViewStyle> }) {
  const { w, language } = useGiftWords();
  const [banners, setBanners] = useState<Banner[]>([]), [line, setLine] = useState<GiftEvent[]>([]), [low, setLow] = useState(false), clocks = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const onNew = useCallback((fresh: GiftEvent[]) => {
    for (const g of fresh) {
      const key = `${g.senderName.trim().toLowerCase()}:${kindOf(g.code)}`;
      setBanners((all) => (all.some((b) => b.key === key) ? all.map((b) => (b.key === key ? { ...b, gift: g, count: b.count + 1 } : b)) : [{ key, gift: g, count: 1 }, ...all].slice(0, 3)));
      clearTimeout(clocks.current[key]);
      clocks.current[key] = setTimeout(() => setBanners((all) => all.filter((b) => b.key !== key)), STAY_MS);
    }
    const mine = fresh.filter((g) => giftSize(g) !== 'big');
    if (mine.length) setLine((l) => queue(l, mine));
  }, []);
  useNewGifts(events, onNew);
  useEffect(() => { const c = clocks.current; return () => Object.values(c).forEach(clearTimeout); }, []);
  const now = line[0];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]} onLayout={(e) => setLow(e.nativeEvent.layout.height < 300)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* In a low picture the banner keeps to the left and the show to the right. */}
      {now ? <View style={[StyleSheet.absoluteFill, low && s.right]}><GiftAct key={now.id} kind={kindOf(now.code)} share={giftSize(now) === 'middle' ? 0.6 : 0.46} most={giftSize(now) === 'middle' ? 220 : 150} onEnd={() => setLine((l) => l.slice(1))} /></View> : null}
      <View style={[s.banners, { bottom: bannerBottom }, low && s.narrow]}>
        {banners.slice(0, low ? 2 : 3).map((b) => {
          const kind = kindOf(b.gift.code), light = giftLight[kind], art = low ? 46 : 62;
          return (
            <Animated.View key={b.key} entering={SlideInLeft.springify().damping(15).mass(0.7)} exiting={FadeOutLeft.duration(300)} style={s.banner}>
              <LinearGradient colors={[light.b, `${light.b}cc`, `${light.b}22`]} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[s.fill, { paddingRight: art + 14 }]}>
                <GiftFace name={b.gift.senderName} size={low ? 28 : 34} />
                <View style={s.who}>
                  <Text style={s.name} numberOfLines={1}>{b.gift.senderName}</Text>
                  <Text style={s.what} numberOfLines={1}>{w.sent(giftName(b.gift.code, b.gift.name, language))}</Text>
                  {b.gift.message ? <Text style={[s.what, s.words]} numberOfLines={1}>{b.gift.message}</Text> : null}
                </View>
              </LinearGradient>
              <Animated.View entering={ZoomIn.delay(120).springify().damping(9)} style={{ position: 'absolute', right: 8, width: art, height: art }}><Image source={GIFT_ART[kind]} style={StyleSheet.absoluteFill} contentFit="contain" /></Animated.View>
              {b.count > 1 ? <Animated.Text key={b.count} entering={ZoomIn.springify().damping(8)} style={[s.times, { textShadowColor: light.b }]}>×{b.count}</Animated.Text> : null}
            </Animated.View>
          );
        })}
      </View>
      {big ? <GiftBigShow events={events} /> : null}
    </View>
  );
}

/** The gifts that fill the screen. Put it last in the screen's root view; touches go through it. */
export function GiftBigShow({ events }: { events: GiftEvent[] }) {
  const { w, language } = useGiftWords(), [line, setLine] = useState<GiftEvent[]>([]);
  // The hand the names are written in. Until it is there, the display type of the app stands in.
  const [ready] = useFonts({ AlexBrush: require('../../../../assets/fonts/AlexBrush-Regular.ttf') });
  const onNew = useCallback((fresh: GiftEvent[]) => { const mine = fresh.filter((g) => giftSize(g) === 'big'); if (mine.length) setLine((l) => queue(l, mine)); }, []);
  useNewGifts(events, onNew);
  const now = line[0];
  if (!now) return null;
  const light = giftLight[kindOf(now.code)];
  return (
    <Animated.View key={now.id} entering={FadeIn.duration(260)} exiting={FadeOut.duration(300)} pointerEvents="none" style={[StyleSheet.absoluteFill, s.over]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <LinearGradient colors={[giftRoom, `${light.b}8c`, giftRoom]} locations={[0, 0.48, 1]} style={StyleSheet.absoluteFill} />
      <GiftAct kind={kindOf(now.code)} share={0.42} most={320} onEnd={() => setLine((l) => l.slice(1))} />
      <Animated.View entering={FadeInDown.delay(500).duration(500)} style={s.from}>
        <Text style={[s.hand, ready ? { fontFamily: 'AlexBrush' } : s.plain]} numberOfLines={2} adjustsFontSizeToFit>{now.senderName}</Text>
        <Text style={s.did}>{w.sent(giftName(now.code, now.name, language))}</Text>
        {now.message ? <Text style={s.said} numberOfLines={3}>{now.message}</Text> : null}
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  right: { left: '38%' },
  banners: { position: 'absolute', left: 10, width: 300, maxWidth: '84%', flexDirection: 'column-reverse', gap: 12 },
  narrow: { width: '62%', gap: 8 },
  banner: { alignSelf: 'flex-start', maxWidth: '100%', justifyContent: 'center' },
  fill: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 6, paddingLeft: 6, borderRadius: 26 },
  who: { flexShrink: 1, minWidth: 0 },
  name: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: onFill },
  what: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: onFill },
  words: { fontStyle: 'italic' },
  times: { position: 'absolute', left: '100%', marginLeft: -4, fontFamily: fonts.bold, fontSize: 30, fontStyle: 'italic', color: onFill, textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 }, minWidth: 60 },
  over: { zIndex: 60, elevation: 60 },
  from: { position: 'absolute', left: 20, right: 20, top: '69%', alignItems: 'center' },
  hand: { fontSize: 58, lineHeight: 74, color: onFill, textAlign: 'center', paddingHorizontal: 12 },
  plain: { fontFamily: fonts.display, fontSize: 34, lineHeight: 44 },
  did: { fontFamily: fonts.bold, fontSize: 20, color: onFill, textAlign: 'center' },
  said: { marginTop: 8, fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, fontStyle: 'italic', color: onFill, textAlign: 'center' },
});
