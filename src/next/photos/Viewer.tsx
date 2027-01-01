/** One photo in the dark. It comes out of its place on the wall. Swipe for the next, press twice to look closer, pull down to put it back. */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, useWindowDimensions, View, type LayoutRectangle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FallbackImage } from '@/features/gallery/FallbackImage';
import { Brackets, feel, FIXED, OUT, Round, T, type Icon } from '../kit';
import { useAlbumWords } from '../words/album';
import type { Design } from '../words/designs';
import { usePhotoWords } from '../words/photos';
import { Framed, ROOM, type Photo } from './Wall';

type Props = { photos: Photo[]; index: number; onIndexChange: (i: number) => void; onClose: () => void; onSave?: (p: Photo) => void; onShare?: (p: Photo) => void; onReport?: (p: Photo) => void; saving?: boolean; /** Where the photo lies on the page. */ box?: LayoutRectangle; design?: Design; /** More deeds, in front of the others. */ more?: { icon: Icon; word: string; go: (p: Photo) => void }[] };

const One = memo(function One({ photo, w, h, zoomed, onZoom, top, bottom, design }: { photo: Photo; w: number; h: number; zoomed: boolean; onZoom: (on: boolean) => void; top: number; bottom: number; design: Design }) {
  const scale = useSharedValue(1), from = useSharedValue(1), x = useSharedValue(0), y = useSharedValue(0), x0 = useSharedValue(0), y0 = useSharedValue(0), calm = useReducedMotion(), full = photo.fullUrl || photo.url;
  const gesture = useMemo(() => {
    const ms = calm ? 0 : 220, back = () => { 'worklet'; scale.value = withTiming(1, { duration: ms }); x.value = withTiming(0, { duration: ms }); y.value = withTiming(0, { duration: ms }); runOnJS(onZoom)(false); };
    const twice = Gesture.Tap().numberOfTaps(2).onEnd((e) => { if (scale.value > 1.05) back(); else { scale.value = withTiming(2.6, { duration: ms }); x.value = withTiming((w / 2 - e.x) * 1.6, { duration: ms }); y.value = withTiming((h / 2 - e.y) * 1.6, { duration: ms }); runOnJS(onZoom)(true); } });
    const pinch = Gesture.Pinch().onStart(() => { from.value = scale.value; }).onUpdate((e) => { scale.value = Math.min(5, Math.max(0.9, from.value * e.scale)); }).onEnd(() => { if (scale.value < 1.08) back(); else runOnJS(onZoom)(true); });
    const move = Gesture.Pan().enabled(zoomed).onStart(() => { x0.value = x.value; y0.value = y.value; }).onUpdate((e) => { const mx = (w * (scale.value - 1)) / 2, my = (h * (scale.value - 1)) / 2; x.value = Math.min(mx, Math.max(-mx, x0.value + e.translationX)); y.value = Math.min(my, Math.max(-my, y0.value + e.translationY)); });
    return Gesture.Simultaneous(twice, pinch, move);
  }, [calm, from, h, onZoom, scale, w, x, x0, y, y0, zoomed]);
  const near = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }] }));
  const image = (fit: 'contain' | 'cover') => full ? <FallbackImage signed uri={full} placeholder={photo.url && photo.url !== full ? { uri: photo.url } : undefined} placeholderContentFit={fit} style={{ width: '100%', height: '100%' }} contentFit={fit} transition={160} recyclingKey={photo.id} accessibilityIgnoresInvertColors /> : null;
  const room = h - top - bottom - 40, fw = design === 'instant' ? Math.min(w - 48, room / 1.22) : Math.min(w - 110, (room - 70) * 0.75);
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width: w, height: h, paddingTop: top, paddingBottom: bottom, overflow: 'hidden' }}>
        <Animated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, near]}>
          {design === 'own' || design === 'magazine' ? <View style={{ width: w, flex: 1 }}>{image('contain')}</View> : <Framed design={design} big w={fw} h={design === 'instant' ? fw * 1.22 : fw / 0.75} caption={photo.caption}>{image('cover')}</Framed>}
        </Animated.View>
      </View>
    </GestureDetector>
  );
});

function Inside({ photos, index, onIndexChange, onClose, onSave, onShare, onReport, saving, box, design = 'own', more = [] }: Props) {
  const w = usePhotoWords(), a = useAlbumWords(), safe = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions(), calm = useReducedMotion(), [zoomed, setZoomed] = useState(false), [told, setTold] = useState(true);
  const grow = useSharedValue(box && !calm ? 0 : 1), down = useSharedValue(0), list = useRef<FlatList<Photo>>(null), strip = useRef<FlatList<Photo>>(null), now = photos[index], at0 = useRef(index), hang = design === 'own' || design === 'magazine' || design === 'leather' ? undefined : ROOM[design];
  useEffect(() => { grow.value = withTiming(1, { duration: calm ? 0 : 280, easing: OUT }); const t = setTimeout(() => setTold(false), 2600); return () => clearTimeout(t); }, [calm, grow]);
  useEffect(() => { strip.current?.scrollToOffset({ offset: Math.max(0, index * 52 - W / 2 + 46), animated: !calm }); }, [index, W, calm]);
  const from = box ?? { x: 0, y: 0, width: W, height: H };
  const pull = useMemo(() => Gesture.Pan().enabled(!zoomed).activeOffsetY([-18, 18]).failOffsetX([-14, 14]).onUpdate((e) => { down.value = e.translationY; }).onEnd((e) => { if (Math.abs(e.translationY) > 110 || Math.abs(e.velocityY) > 900) { grow.value = withTiming(0, { duration: 190 }, () => runOnJS(onClose)()); } else down.value = withTiming(0, { duration: 180 }); }), [down, grow, onClose, zoomed]);
  const dark = useAnimatedStyle(() => ({ opacity: grow.value * interpolate(Math.abs(down.value), [0, 260], [1, 0.35], 'clamp') }));
  const move = useAnimatedStyle(() => ({ opacity: box ? interpolate(grow.value, [0, 0.2], [0.4, 1], 'clamp') : grow.value, transform: [{ translateX: interpolate(grow.value, [0, 1], [from.x + from.width / 2 - W / 2, 0]) }, { translateY: interpolate(grow.value, [0, 1], [from.y + from.height / 2 - H / 2, 0]) + down.value }, { scale: interpolate(grow.value, [0, 1], [Math.max(0.1, from.width / W), 1]) * interpolate(Math.abs(down.value), [0, 300], [1, 0.82], 'clamp') }] }));
  const go = useCallback((n: number) => { if (n < 0 || n >= photos.length) return; feel(); setZoomed(false); list.current?.scrollToIndex({ index: n, animated: !calm }); onIndexChange(n); }, [calm, onIndexChange, photos.length]);
  const deed = (icon: Icon, word: string, on: () => void, busy?: boolean) => <Pressable key={word} accessibilityRole="button" accessibilityLabel={word} accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={() => { feel(); on(); }} style={({ pressed }) => ({ flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed ? 0.6 : 1 })}>{busy ? <ActivityIndicator color={FIXED.onDark} /> : <Ionicons name={icon} size={24} color={FIXED.onDark} />}<T k="fine" b c={FIXED.onDark} numberOfLines={1} maxFontSizeMultiplier={1.6}>{word}</T></Pressable>;
  if (!now) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={{ flex: 1 }} accessibilityViewIsModal>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: hang ?? FIXED.black }, dark]} />
        {!!hang && <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: safe.top + 62, backgroundColor: FIXED.shade }, dark]} />}
        <GestureDetector gesture={pull}>
          <Animated.View style={[{ flex: 1 }, move]}>
            <FlatList ref={list} data={photos} horizontal pagingEnabled scrollEnabled={!zoomed} initialScrollIndex={at0.current} getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })} keyExtractor={(p) => p.id} showsHorizontalScrollIndicator={false} initialNumToRender={1} windowSize={3} maxToRenderPerBatch={2}
              onMomentumScrollEnd={(e) => { const n = Math.round(e.nativeEvent.contentOffset.x / W); if (n !== index && n >= 0 && n < photos.length) { feel(); onIndexChange(n); } }}
              renderItem={({ item, index: i }) => <View accessible accessibilityRole="image" accessibilityLabel={`${w.viewer} ${w.of2(i + 1, photos.length)}`}><One photo={item} w={W} h={H} top={safe.top + 60} bottom={safe.bottom + 156} zoomed={zoomed && i === index} onZoom={setZoomed} design={design} /></View>} />
          </Animated.View>
        </GestureDetector>
        <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 12, right: 12, top: safe.top + 6, flexDirection: 'row', alignItems: 'center' }, dark]}>
          <Round icon="close" label={w.close} onPress={onClose} dark />
          <View style={{ flex: 1 }} accessibilityLiveRegion="polite"><T b c={FIXED.onDark} style={{ textAlign: 'center' }}>{w.of2(index + 1, photos.length)}</T></View>
          {onReport ? <Round icon="flag-outline" label={a.report} onPress={() => onReport(now)} dark /> : <View style={{ width: 44 }} />}
        </Animated.View>
        {!zoomed && (
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: safe.bottom + 4, backgroundColor: hang ? FIXED.shade : undefined }, dark]}>
            {told && <View style={{ alignItems: 'center', paddingBottom: 6 }}><T k="fine" c={FIXED.onDarkSoft}>{a.zoom}</T></View>}
            {photos.length > 1 && <FlatList ref={strip} data={photos} horizontal showsHorizontalScrollIndicator={false} keyExtractor={(p) => p.id} initialNumToRender={10} windowSize={3} getItemLayout={(_, i) => ({ length: 52, offset: 20 + 52 * i, index: i })} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 8 }}
              renderItem={({ item, index: i }) => <Pressable accessibilityRole="button" accessibilityLabel={w.look(i + 1)} accessibilityState={{ selected: i === index }} onPress={() => go(i)} style={{ width: 52 }}><Brackets on={i === index} arm={10} inset={-4} thick={2.5} style={{ width: 46 }}><FallbackImage uri={item.url} fallbackUri={item.fullUrl} recyclingKey={item.id} style={{ width: 46, height: 58, borderRadius: 3, opacity: i === index ? 1 : 0.55 }} contentFit="cover" contentPosition="top" /></Brackets></Pressable>} />}
            <View style={{ flexDirection: 'row', paddingHorizontal: 8 }}>{onSave && deed('arrow-down-circle-outline', a.save, () => onSave(now), saving)}{onShare && deed('share-outline', a.sent, () => onShare(now))}{more.map((m) => deed(m.icon, m.word, () => m.go(now)))}</View>
          </Animated.View>
        )}
      </View>
    </GestureHandlerRootView>
  );
}

export function Viewer(props: Props) {
  const open = props.index >= 0 && props.index < props.photos.length;
  return <Modal visible={open} transparent animationType={props.box ? 'none' : 'fade'} onRequestClose={props.onClose} statusBarTranslucent>{open ? <Inside {...props} /> : null}</Modal>;
}
