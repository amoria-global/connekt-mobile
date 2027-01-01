/** A photobook as a thing: bound in cloth with one photo let into the cover, in its box of walnut, and read page by page. */
import { memo, useMemo, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { interpolate, runOnJS, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FallbackImage } from '@/features/gallery/FallbackImage';
import type { Photobook, PhotobookPhoto } from '@/features/photobooks/api';
import { named } from '../home/parts';
import { F, feel, FIXED, Round, T } from '../kit';
import { Framed } from '../photos/Wall';
import { useBookWords } from '../words/books';
import { isDesign, type Design } from '../words/designs';
import { clothOf, pagesOf, type Leaf } from './pages';

const fill = { position: 'absolute' as const, left: 0, right: 0, top: 0, bottom: 0 };

/** The front of the book. The name is written in foil; a long one gets smaller. */
export function Cover({ book, w, design = 'own' }: { book: Pick<Photobook, 'id' | 'name' | 'coverImage' | 'previews'>; w: number; design?: Design }) {
  const { cloth, ink } = clothOf(book), h = w * 1.3, name = named(book.name), src = book.previews?.[0] ?? book.coverImage, pen = Math.min(w * 0.19, (w * 1.75) / Math.max(10, name.length)), photo = (s: object) => (src ? <FallbackImage uri={src} fallbackUri={book.coverImage} style={s} contentFit="cover" contentPosition="top" transition={160} /> : null);
  const title = (c: string) => <T numberOfLines={2} maxFontSizeMultiplier={1.6} c={c} style={{ fontFamily: F.pen, fontSize: pen, lineHeight: pen * 1.35, textAlign: 'center', paddingHorizontal: 6 }}>{name}</T>;
  if (design === 'oak' || design === 'black' || design === 'instant') { const e = design === 'instant' ? 0 : 17, iw = w - e * 2; return <Framed design={design} w={iw} h={design === 'instant' ? iw * 1.22 : h - e * 2} caption={name}>{photo({ width: '100%', height: '100%' })}</Framed>; }
  const body = design === 'magazine' ? <>{photo(fill)}<LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.shade]} style={fill} /><View style={{ flex: 1, padding: w * 0.07 }}><T k="h2" c={FIXED.white} numberOfLines={3} style={{ fontSize: w * 0.13, lineHeight: w * 0.15 }}>{name}</T></View></>
    : design === 'leather' ? <LinearGradient colors={FIXED.leather} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><View style={{ position: 'absolute', left: w * 0.055, right: w * 0.055, top: w * 0.055, bottom: w * 0.055, borderWidth: 1.5, borderColor: FIXED.foil, opacity: 0.8 }} />{title(FIXED.foil)}</LinearGradient>
      : <View style={{ flex: 1, backgroundColor: cloth, alignItems: 'center', paddingTop: h * 0.13, gap: h * 0.05 }}>{src ? <View style={{ width: w * 0.66, height: h * 0.5, padding: 3, backgroundColor: FIXED.shade, boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.6)' }}>{photo({ flex: 1 })}</View> : <View style={{ height: h * 0.18 }} />}{title(ink)}</View>;
  return (
    <View style={{ width: w, height: h, borderTopLeftRadius: 3, borderBottomLeftRadius: 3, borderTopRightRadius: 5, borderBottomRightRadius: 5, overflow: 'hidden', boxShadow: '4px 9px 14px -4px rgba(0,0,0,0.65)' }}>
      {body}
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.42)', 'rgba(255,255,255,0.16)', 'rgba(0,0,0,0.16)', 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.14)']} locations={[0, 0.045, 0.08, 0.3, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.15 }} style={fill} />
    </View>
  );
}

/** Two books on a plank of oak. */
export function Plank({ children }: { children: ReactNode }) {
  return <View><View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 24, paddingHorizontal: 26, zIndex: 1 }}>{children}</View><LinearGradient colors={[FIXED.oak[2], FIXED.oak[3], FIXED.wood[0]]} locations={[0, 0.35, 1]} style={{ height: 17, marginTop: -2, borderRadius: 2, boxShadow: '0 12px 16px -6px rgba(0,0,0,0.5)' }}><View style={{ height: 1.5, backgroundColor: 'rgba(255,255,255,0.35)' }} /></LinearGradient></View>;
}

/** The box it came in: walnut outside, dark velvet inside. A ribbon holds it shut until something is paid. */
export function Box({ w, tied, children }: { w: number; tied?: boolean; children: ReactNode }) {
  return (
    <LinearGradient colors={FIXED.wood} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: w, padding: 15, borderRadius: 6, boxShadow: '0 24px 34px -14px rgba(0,0,0,0.75)' }}>
      <View style={{ paddingVertical: 24, borderRadius: 2, alignItems: 'center', backgroundColor: FIXED.leaf, boxShadow: 'inset 0 8px 20px rgba(0,0,0,0.9)' }}>{children}</View>
      {tied && <View pointerEvents="none" style={[fill, { borderRadius: 6, overflow: 'hidden' }]}><LinearGradient colors={[FIXED.ribbon[0], FIXED.ribbon[1], FIXED.ribbon[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, bottom: 0, left: '46%', width: 26 }} /><LinearGradient colors={[FIXED.ribbon[0], FIXED.ribbon[1], FIXED.ribbon[0]]} style={{ position: 'absolute', left: 0, right: 0, top: '45%', height: 26 }} /><View style={{ position: 'absolute', left: '46%', top: '45%', marginLeft: -5, marginTop: -5, width: 36, height: 36, borderRadius: 18, backgroundColor: FIXED.ribbon[1], alignItems: 'center', justifyContent: 'center' }}><Ionicons name="lock-closed" size={17} color={FIXED.white} /></View></View>}
    </LinearGradient>
  );
}

const Shot = ({ p, style, fit = 'cover' }: { p: PhotobookPhoto; style?: object; fit?: 'cover' | 'contain' }) => { const w = useBookWords(), src = p.url ?? p.thumb; return <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: FIXED.hole }, style]}>{src ? <FallbackImage signed uri={src} fallbackUri={p.thumb} recyclingKey={p.id} style={{ flex: 1 }} contentFit={fit} contentPosition={{ left: '50%', top: '28%' }} transition={140} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}><Ionicons name="lock-closed-outline" size={24} color={FIXED.paperSoft} /><T k="fine" c={FIXED.paperSoft}>{w.locked}</T></View>}</View>; };

const Side = memo(function Side({ leaf, name, line, w, h, dark }: { leaf: Leaf; name: string; line: string; w: number; h: number; dark: boolean }) {
  const words = useBookWords(), ink = dark ? FIXED.foil : FIXED.paperInk, gap = dark ? 14 : 8, pad = leaf.kind === 'full' && !dark ? 0 : w * 0.08;
  if (leaf.kind === 'title') return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 }}><T c={ink} maxFontSizeMultiplier={1.6} style={{ fontFamily: F.pen, fontSize: 52, lineHeight: 68, textAlign: 'center' }}>{name}</T><T c={dark ? FIXED.onDarkSoft : FIXED.paperSoft} style={{ textAlign: 'center' }}>{line}</T></View>;
  if (leaf.kind === 'end') return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}><T c={ink} maxFontSizeMultiplier={1.6} style={{ fontFamily: F.pen, fontSize: 40, lineHeight: 54 }}>{words.end}</T></View>;
  if (!('photos' in leaf)) return null;
  const [a, b, c, d] = leaf.photos, held = (p: PhotobookPhoto, pw: number, ph: number) => (dark ? <Framed key={p.id} design="leather" w={pw} h={ph}><Shot p={p} /></Framed> : null);
  if (dark) { const big = w - pad * 2 - 12; return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 }}>{leaf.photos.length === 1 ? held(a, big, Math.min(h * 0.62, big * 1.3)) : leaf.photos.length === 2 ? [a, b].map((p) => held(p, big * 0.86, h * 0.36)) : [leaf.photos.slice(0, 2), leaf.photos.slice(2)].map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: 20 }}>{r.map((p) => held(p, r.length === 1 ? big * 0.8 : (big - 32) / 2, h * 0.34))}</View>)}</View>; }
  return (
    <View style={{ flex: 1, padding: pad, gap, justifyContent: 'center' }}>
      {leaf.kind === 'full' ? <Shot p={a} /> : leaf.kind === 'one' ? <View style={{ height: h * 0.7 }}><Shot p={a} fit="contain" style={{ backgroundColor: 'transparent' }} /></View>
        : leaf.kind === 'pair' ? <><Shot p={a} /><Shot p={b} /></> : leaf.kind === 'trio' ? <><Shot p={a} style={{ flex: 1.4 }} /><View style={{ flex: 1, flexDirection: 'row', gap }}><Shot p={b} /><Shot p={c} /></View></>
          : <><View style={{ flex: 1, flexDirection: 'row', gap }}><Shot p={a} /><Shot p={b} /></View><View style={{ flex: 1, flexDirection: 'row', gap }}><Shot p={c} /><Shot p={d} /></View></>}
    </View>
  );
});

/** A leaf turns around its back, like paper; the next one lies under it. */
function Turning({ at, x, w, calm, children }: { at: number; x: SharedValue<number>; w: number; calm: boolean; children: ReactNode }) {
  const turn = useAnimatedStyle(() => { const k = x.value / w - at; return calm ? {} : { transform: [{ perspective: 1400 }, { translateX: k > 0 ? k * w : 0 }, { rotateY: `${interpolate(k, [0, 1], [0, -96], 'clamp')}deg` }], transformOrigin: 'left', zIndex: k > 0 ? 2 : 1, opacity: k > 0.96 ? 0 : 1 }; }, [at, w, calm]);
  const shade = useAnimatedStyle(() => ({ opacity: interpolate(Math.abs(x.value / w - at), [0, 1], [0, 0.5], 'clamp') }), [at, w]);
  return <Animated.View style={[{ width: w, flex: 1 }, turn]}>{children}<Animated.View pointerEvents="none" style={[fill, { backgroundColor: FIXED.black }, shade]} /></Animated.View>;
}

export function Reader({ open, onClose, name, line, layout, photos }: { open: boolean; onClose: () => void; name: string; line: string; layout?: string; photos: PhotobookPhoto[] }) {
  return <Modal visible={open} animationType="fade" onRequestClose={onClose} statusBarTranslucent>{open && <Inside {...{ onClose, name, line, layout, photos }} />}</Modal>;
}
function Inside({ onClose, name, line, layout, photos }: { onClose: () => void; name: string; line: string; layout?: string; photos: PhotobookPhoto[] }) {
  const w = useBookWords(), safe = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions(), calm = useReducedMotion(), leaves = useMemo(() => pagesOf({ photos, layout }), [photos, layout]), x = useSharedValue(0), [at, setAt] = useState(0), list = useRef<Animated.FlatList<Leaf>>(null);
  const side = W - 28, high = Math.min(H - safe.top - safe.bottom - 150, side * 1.52), dark = layout === 'leather', paper = dark ? FIXED.leaf : layout === 'magazine' ? FIXED.white : FIXED.paper;
  const moved = useAnimatedScrollHandler({ onScroll: (e) => { x.value = e.contentOffset.x; }, onMomentumEnd: (e) => { runOnJS(setAt)(Math.round(e.contentOffset.x / side)); } });
  const go = (n: number) => { if (n < 0 || n >= leaves.length) return; feel(); list.current?.scrollToIndex({ index: n, animated: !calm }); setAt(n); };
  return (
    <LinearGradient colors={dark ? FIXED.leather : FIXED.wood} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, paddingTop: safe.top + 6, paddingBottom: safe.bottom + 10 }} accessibilityViewIsModal>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 }}><Round icon="close" label={w.close} onPress={onClose} dark /><T b c={FIXED.onDark} numberOfLines={1} style={{ flex: 1, textAlign: 'center', paddingRight: 44 }}>{name}</T></View>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ width: side, height: high, backgroundColor: paper, borderRadius: 3, boxShadow: `7px 9px 0 -3px ${FIXED.linen}, 10px 20px 30px rgba(0,0,0,0.6)` }}>
          <Animated.FlatList ref={list} data={leaves} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(_, i) => String(i)} onScroll={moved} scrollEventThrottle={16} getItemLayout={(_, i) => ({ length: side, offset: side * i, index: i })} initialNumToRender={2} windowSize={5}
            renderItem={({ item, index }) => <Turning at={index} x={x} w={side} calm={calm}><View accessible accessibilityLabel={w.page(index + 1, leaves.length)} style={{ width: side, height: high, backgroundColor: paper }}><Side leaf={item} name={name} line={line} w={side} h={high} dark={dark} /><LinearGradient pointerEvents="none" colors={['rgba(20,12,4,0.32)', 'rgba(20,12,4,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 26 }} /></View></Turning>} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }}>
        <Pressable disabled={!at} style={{ opacity: at ? 1 : 0.35 }} onPress={() => go(at - 1)} accessibilityRole="button" accessibilityLabel={w.before}><View pointerEvents="none"><Round icon="chevron-back" label={w.before} dark /></View></Pressable>
        <View accessibilityLiveRegion="polite"><T b c={FIXED.onDark}>{at ? w.page(at + 1, leaves.length) : w.cover}</T></View>
        <Pressable disabled={at === leaves.length - 1} style={{ opacity: at < leaves.length - 1 ? 1 : 0.35 }} onPress={() => go(at + 1)} accessibilityRole="button" accessibilityLabel={w.after}><View pointerEvents="none"><Round icon="chevron-forward" label={w.after} dark /></View></Pressable>
      </View>
    </LinearGradient>
  );
}
export const lookOf = (layout?: string): Design => (isDesign(layout) ? layout : 'own');
