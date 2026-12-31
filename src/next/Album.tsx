/** An album as a wall of photos in rows that keep every shape. The first time it opens, the photos come up in the developer under a red lamp. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, useWindowDimensions, View, type LayoutRectangle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brackets, Btn, feel, FIXED, OUT, Pen, Round, T, useLook, type Icon } from './kit';
import { ALBUM, pic, SHAPE } from './sample';
import { useWords } from './words';

const GAP = 4;
/** Photos in rows of about one height, each in its own shape, filling the width exactly. */
export function rowsOf(ids: string[], width: number, wish: number): { h: number; items: { id: string; w: number; at: number }[] }[] {
  const out: { h: number; items: { id: string; w: number; at: number }[] }[] = []; let row: { id: string; at: number }[] = [], sum = 0;
  ids.forEach((id, at) => {
    row.push({ id, at }); sum += SHAPE[id] ?? 1;
    const h = (width - GAP * (row.length - 1)) / sum;
    if (h <= wish || at === ids.length - 1) { const real = Math.min(h, wish * 1.25); out.push({ h: real, items: row.map((x) => ({ ...x, w: real * (SHAPE[x.id] ?? 1) })) }); row = []; sum = 0; }
  });
  return out;
}

export default function Album({ back, viewer, developing }: { back: () => void; /** Opens at a photo, or in the darkroom, for a picture of it. */ viewer?: number; developing?: boolean }) {
  const l = useLook(), all = useWords(), w = all.album, safe = useSafeAreaInsets(), { width: W } = useWindowDimensions(), calm = useReducedMotion(), rows = useMemo(() => rowsOf(ALBUM, W, W * 0.52), [W]);
  const [from, setFrom] = useState<{ at: number; box?: LayoutRectangle } | null>(viewer === undefined ? null : { at: viewer }), red = useSharedValue(calm && !developing ? 0 : 1), refs = useRef<Record<number, View | null>>({});
  useEffect(() => { if (!developing) red.value = withDelay(1100, withTiming(0, { duration: 1500, easing: OUT })); }, [developing, red]);
  const lamp = useAnimatedStyle(() => ({ opacity: red.value * 0.9 })), told = useAnimatedStyle(() => ({ opacity: interpolate(red.value, [0.5, 1], [0, 1], 'clamp') }));
  const look = (at: number) => { feel(); const v = refs.current[at]; if (!v?.measureInWindow) return setFrom({ at }); v.measureInWindow((x, y, width, height) => setFrom({ at, box: { x, y, width, height } })); return undefined; };
  const deed = (icon: Icon, word: string) => <Pressable key={word} accessibilityRole="button" accessibilityLabel={word} onPress={() => feel()} style={{ flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 }}><Ionicons name={icon} size={23} color={l.ink} /><T k="fine" b c={l.ink} numberOfLines={1} maxFontSizeMultiplier={1.2}>{word}</T></Pressable>;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: safe.bottom + 90 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: W * 0.98 }}>
          <Image source={{ uri: pic('2074911') }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition={{ left: '50%', top: '16%' }} />
          <LinearGradient colors={['rgba(5,8,16,0.5)', FIXED.veil, FIXED.veil, FIXED.deep]} locations={[0, 0.24, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: safe.top + 4, paddingHorizontal: 12 }}><Round icon="chevron-back" label={all.back} onPress={back} dark /><Btn title={w.choose} tone="glass" small style={{ marginTop: 3 }} /></View>
          <View style={{ position: 'absolute', left: 20, right: 20, bottom: 16, gap: 4 }}><Pen text={w.title} plain={FIXED.white} /><T b c={FIXED.white}>{w.line}</T><T c={FIXED.onDarkSoft}>{w.count}</T></View>
        </View>
        <View style={{ gap: GAP, paddingTop: GAP }}>
          {rows.map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: GAP, height: r.h }}>{r.items.map((x) => <Pressable key={x.at} ref={(v) => { refs.current[x.at] = v as unknown as View; }} accessibilityRole="imagebutton" accessibilityLabel={w.of(x.at + 1, 412)} onPress={() => look(x.at)} style={{ width: x.w }}><Image source={{ uri: pic(x.id) }} style={{ flex: 1 }} contentFit="cover" transition={160} /></Pressable>)}</View>)}
        </View>
      </ScrollView>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: FIXED.darkroom, mixBlendMode: 'multiply' }, lamp]} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: '47%', alignItems: 'center' }, told]}><View style={{ paddingHorizontal: 22, paddingVertical: 12, borderRadius: 14, backgroundColor: FIXED.shade }}><Pen text={w.develop} k="h2" plain={FIXED.white} center /></View></Animated.View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 6, paddingBottom: safe.bottom + 6, paddingHorizontal: 8, flexDirection: 'row', backgroundColor: l.dial, borderTopWidth: 1, borderColor: l.edge }}>{deed('arrow-down-circle-outline', w.save)}{deed('share-outline', w.share)}{deed('book-outline', w.book)}{deed('images-outline', w.look)}</View>
      {from && <Viewer from={from} onClose={() => setFrom(null)} />}
    </View>
  );
}

/** One photo in the dark. It comes out of its place on the wall; swipe for the next, pull down to put it back. */
function Viewer({ from, onClose }: { from: { at: number; box?: LayoutRectangle }; onClose: () => void }) {
  const all = useWords(), w = all.album, safe = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions(), calm = useReducedMotion(), [at, setAt] = useState(from.at), [kept, setKept] = useState<number[]>([]), grow = useSharedValue(from.box && !calm ? 0 : 1), y = useSharedValue(0), list = useRef<FlatList<string>>(null), strip = useRef<ScrollView>(null);
  useEffect(() => { grow.value = withTiming(1, { duration: 300, easing: OUT }); }, [grow]);
  useEffect(() => { strip.current?.scrollTo({ x: at * 52 - W / 2 + 26 + 20, animated: !calm }); }, [at, W, calm]);
  const box = from.box ?? { x: 0, y: 0, width: W, height: H };
  const pull = useMemo(() => Gesture.Pan().activeOffsetY([-16, 16]).failOffsetX([-14, 14]).onUpdate((e) => { y.value = e.translationY; }).onEnd((e) => { if (Math.abs(e.translationY) > 110 || Math.abs(e.velocityY) > 900) { grow.value = withTiming(0, { duration: 190 }, () => runOnJS(onClose)()); } else y.value = withTiming(0, { duration: 180 }); }), [grow, onClose, y]);
  const dark = useAnimatedStyle(() => ({ opacity: grow.value * interpolate(Math.abs(y.value), [0, 260], [1, 0.35], 'clamp') }));
  const move = useAnimatedStyle(() => ({ opacity: from.box ? interpolate(grow.value, [0, 0.2], [0.4, 1], 'clamp') : grow.value, transform: [{ translateX: interpolate(grow.value, [0, 1], [box.x + box.width / 2 - W / 2, 0]) }, { translateY: interpolate(grow.value, [0, 1], [box.y + box.height / 2 - H / 2, 0]) + y.value }, { scale: interpolate(grow.value, [0, 1], [box.width / W, 1]) * interpolate(Math.abs(y.value), [0, 400], [1, 0.8], 'clamp') }] }));
  const go = (n: number) => { list.current?.scrollToIndex({ index: n, animated: !calm }); setAt(n); };
  const deed = (icon: Icon, word: string, on?: () => void, tint?: string) => <Pressable key={word} accessibilityRole="button" accessibilityLabel={word} onPress={() => { feel(); on?.(); }} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 }}><Ionicons name={icon} size={24} color={tint ?? FIXED.onDark} /><T k="fine" b c={FIXED.onDark} numberOfLines={1} maxFontSizeMultiplier={1.2}>{word}</T></Pressable>;
  const loved = kept.includes(at);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} accessibilityViewIsModal>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: FIXED.black }, dark]} />
      <GestureDetector gesture={pull}>
        <Animated.View style={[{ flex: 1 }, move]}>
          <FlatList ref={list} data={ALBUM} horizontal pagingEnabled initialScrollIndex={from.at} getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })} keyExtractor={(x) => x} showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => { const n = Math.round(e.nativeEvent.contentOffset.x / W); if (n !== at) { feel(); setAt(n); } }}
            renderItem={({ item, index }) => <View style={{ width: W, height: H, paddingTop: safe.top + 50, paddingBottom: safe.bottom + 150 }}><Image accessibilityLabel={w.of(index + 1, 412)} source={{ uri: pic(item) }} style={{ flex: 1 }} contentFit="contain" transition={120} /></View>} />
        </Animated.View>
      </GestureDetector>
      <Animated.View style={[{ position: 'absolute', left: 12, right: 12, top: safe.top + 4, flexDirection: 'row', alignItems: 'center' }, dark]}><Round icon="close" label={all.close} onPress={onClose} dark /><T b c={FIXED.onDark} style={{ flex: 1, textAlign: 'center' }}>{w.of(at + 1, 412)}</T><Round icon="ellipsis-horizontal" label={all.more} dark /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: safe.bottom + 4 }, dark]}>
        <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 8, gap: 6 }}>
          {ALBUM.map((id, i) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={w.of(i + 1, 412)} hitSlop={{ top: 6, bottom: 6 }} onPress={() => { feel(); go(i); }}><Brackets on={i === at} arm={10} inset={-4} thick={2.5}><Image source={{ uri: pic(id) }} style={{ width: 46, height: 58, borderRadius: 3, opacity: i === at ? 1 : 0.55 }} contentFit="cover" contentPosition="top" /></Brackets></Pressable>)}
        </ScrollView>
        <View style={{ flexDirection: 'row', paddingHorizontal: 8 }}>{deed('arrow-down-circle-outline', w.save)}{deed(loved ? 'heart' : 'heart-outline', w.heart, () => setKept(loved ? kept.filter((x) => x !== at) : [...kept, at]), loved ? NIGHT_PINK : undefined)}{deed('share-outline', w.share)}{deed('book-outline', w.book)}</View>
      </Animated.View>
    </View>
  );
}
const NIGHT_PINK = 'rgb(255, 98, 178)';
