/**
 * One gift, played once, in whatever box it is put in. Everything follows a single clock on the UI thread, so the stream and the chat are
 * never held up. It cannot be touched. Whoever asked for less movement sees the picture for a moment.
 */
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { G, Line, Path } from 'react-native-svg';
import { giftBits } from '@/theme/gifts';
import { GIFT_ART, type GiftKind } from './giftLooks';
import { planAct, poseAt, shakeAt, type Act, type Bit, type Burst, type Ring } from './giftActs';

type Clock = SharedValue<number>;
const HEART = 'M50 88 C10 58 4 36 14 22 C24 8 42 12 50 28 C58 12 76 8 86 22 C96 36 90 58 50 88 Z', STAR = 'M50 0 L57 43 L100 50 L57 57 L50 100 L43 57 L0 50 L43 43 Z';

const Flying = memo(function Flying({ b, t }: { b: Bit; t: Clock }) {
  const move = useAnimatedStyle(() => {
    const a = t.value - b.at;
    if (a < 0 || a > b.life) return { opacity: 0, transform: [{ translateX: b.x }, { translateY: b.y }, { rotate: '0deg' }, { scaleX: 1 }, { scaleY: 1 }] };
    const q = a / b.life, far = (1 - Math.exp(-b.drag * a)) / b.drag, twinkle = b.shape === 'star' ? Math.sin(q * Math.PI) : b.shape === 'dot' ? 1 - 0.65 * q : 1;
    return {
      opacity: Math.min(1, (1 - q) * 2.2),
      transform: [
        { translateX: b.x + b.vx * far + (b.sway ? Math.sin(a * 2.6 + b.sway) * b.sway : 0) - b.size / 2 }, { translateY: b.y + b.vy * far + 0.5 * b.g * a * a * (1 - 0.18 * b.drag) - b.size / 2 },
        { rotate: `${b.spin * a}deg` }, { scaleX: twinkle * (b.shape === 'petal' ? 0.55 + 0.35 * Math.abs(Math.sin(a * 3 + b.sway)) : 1) }, { scaleY: twinkle * (b.shape === 'paper' ? Math.cos(a * 9 + b.size) : 1) },
      ],
    };
  });
  const size = b.size;
  return (
    <Animated.View style={[s.at, move, b.shape === 'paper' ? { width: size, height: size * 0.7, backgroundColor: b.color } : b.shape === 'dot' ? { width: size, height: size, borderRadius: size / 2, backgroundColor: b.color } : b.shape === 'petal' ? { width: size, height: size * 1.5, borderTopLeftRadius: size, borderTopRightRadius: size / 3, borderBottomLeftRadius: size / 3, borderBottomRightRadius: size, backgroundColor: b.color } : b.shape === 'photo' ? { width: size, height: size * 1.2, padding: size * 0.08, backgroundColor: giftBits.white } : { width: size, height: size }]}>
      {b.shape === 'photo' ? <View style={{ height: size * 0.84, backgroundColor: b.color }} /> : b.shape === 'heart' || b.shape === 'star' ? <Svg width={size} height={size} viewBox="0 0 100 100"><Path d={b.shape === 'heart' ? HEART : STAR} fill={b.color} /></Svg> : null}
    </Animated.View>
  );
});

const Rays = memo(function Rays({ b, t }: { b: Burst; t: Clock }) {
  const size = b.r * 2;
  const grow = useAnimatedStyle(() => {
    const q = (t.value - b.at) / b.life;
    if (q < 0 || q > 1) return { opacity: 0, transform: [{ scale: 0.05 }, { translateY: 0 }] };
    return { opacity: Math.min(1, (1 - q) * 1.9), transform: [{ translateY: q * q * b.r * 0.16 }, { scale: 0.06 + 0.94 * (1 - (1 - q) ** 3) }] };
  });
  return (
    <Animated.View style={[s.at, { left: b.x - b.r, top: b.y - b.r, width: size, height: size }, grow]}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        {Array.from({ length: b.rays }, (_, i) => { const a = (i / b.rays) * Math.PI * 2, r = i % 3 ? 98 : 62, from = r - (i % 3 ? 20 : 13); return <Line key={i} x1={Math.cos(a) * from} y1={Math.sin(a) * from} x2={Math.cos(a) * r} y2={Math.sin(a) * r} stroke={b.colors[i % b.colors.length]} strokeWidth={(i % 3 ? 1 : 0.8) * Math.min(3, 420 / b.r)} strokeLinecap="round" />; })}
      </Svg>
    </Animated.View>
  );
});

const Wave = memo(function Wave({ r, t }: { r: Ring; t: Clock }) {
  const grow = useAnimatedStyle(() => { const q = (t.value - r.at) / 0.85; return q < 0 || q > 1 ? { opacity: 0, transform: [{ scale: 0.01 }] } : { opacity: (1 - q) * 0.8, transform: [{ scale: 1 - (1 - q) ** 3 + 0.01 }] }; });
  return <Animated.View style={[s.at, { left: r.x - r.r, top: r.y - r.r, width: r.r * 2, height: r.r * 2, borderRadius: r.r, borderWidth: Math.max(3, r.r * 0.018), borderColor: r.color }, grow]} />;
});

/** Beams of light that turn slowly behind the gift. */
function Beams({ act, t }: { act: Act; t: Clock }) {
  const r = act.z * 1.9, { len } = act;
  const turn = useAnimatedStyle(() => ({ opacity: 0.3 * Math.min(1, t.value * 2) * Math.min(1, Math.max(0, (len - t.value) / 0.6)), transform: [{ rotate: `${t.value * 28}deg` }] }));
  return (
    <Animated.View style={[s.at, { left: act.cx - r, top: act.cy - r, width: r * 2, height: r * 2 }, turn]}>
      <Svg width={r * 2} height={r * 2} viewBox="-100 -100 200 200">
        {[[100, 0.35], [72, 0.6], [46, 1]].map(([far, o]) => <G key={far} opacity={o}>{Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, b = a + 0.24; return <Path key={i} d={`M0 0 L${Math.cos(a) * far} ${Math.sin(a) * far} L${Math.cos(b) * far} ${Math.sin(b) * far} Z`} fill={act.beams} />; })}</G>)}
      </Svg>
    </Animated.View>
  );
}

/** The way the unicorn has run. The whole rainbow is drawn once and uncovered from the right as it passes. */
function Rainbow({ act, t }: { act: Act; t: Clock }) {
  const { w, h, cx, cy, z, len } = act, band = z * 0.075;
  const paths = useMemo(() => giftBits.rainbow.map((color, i) => { let d = ''; for (let k = 0; k <= 90; k++) { const at = 0.1 + (k / 90) * 3.6, p = poseAt('UNICORN', at, w, h, cy, z); d += `${k ? 'L' : 'M'}${(cx + p.x + z * 0.2).toFixed(1)} ${(cy + p.y + z * 0.12 + (i - 2.5) * band).toFixed(1)} `; } return { color, d }; }), [w, h, cx, cy, z, band]);
  const open = useAnimatedStyle(() => ({ opacity: 0.88 * Math.min(1, Math.max(0, (len - t.value) / 1.2)), transform: [{ translateX: Math.max(0, cx + poseAt('UNICORN', t.value, w, h, cy, z).x + z * 0.2) }] }));
  const stay = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.max(0, cx + poseAt('UNICORN', t.value, w, h, cy, z).x + z * 0.2) }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, s.cut, open]}><Animated.View style={[StyleSheet.absoluteFill, stay]}><Svg width={w} height={h}>{paths.map((p) => <Path key={p.color} d={p.d} stroke={p.color} strokeWidth={band + 0.7} fill="none" strokeLinejoin="round" />)}</Svg></Animated.View></Animated.View>;
}

function Flash({ at, t }: { at: number; t: Clock }) {
  const light = useAnimatedStyle(() => { const q = t.value - at; return { opacity: q < 0 || q > 0.4 ? 0 : 0.75 * (1 - q / 0.4) ** 2 }; });
  return <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: giftBits.white }, light]} />;
}

function Show({ kind, w, h, size, onEnd }: { kind: GiftKind; w: number; h: number; size: number; onEnd: () => void }) {
  const calm = useReducedMotion(), t = useSharedValue(0), end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  const act = useMemo(() => planAct(kind, w, h, size, Platform.OS === 'android' && Number(Platform.Version) < 31), [kind, w, h, size]);
  useEffect(() => {
    const done = () => end.current();
    if (calm) { const id = setTimeout(done, 2200); return () => clearTimeout(id); }
    // A little longer than the act, so that what still flies can land.
    const all = act.len + 0.9;
    t.value = 0;
    t.value = withTiming(all, { duration: all * 1000, easing: Easing.linear }, (ok) => { if (ok) runOnJS(done)(); });
    return undefined;
  }, [act, calm, t]);
  const { cx, cy, z, len } = act;
  const hero = useAnimatedStyle(() => {
    if (calm) return { opacity: 1 };
    const p = poseAt(kind, Math.min(t.value, len), w, h, cy, z);
    return { opacity: t.value > len ? 0 : p.o, transform: [{ perspective: 900 }, { translateX: p.x }, { translateY: p.y }, { rotate: `${p.r}deg` }, { rotateY: `${p.ry}deg` }, { scale: Math.max(0.001, p.s) }] };
  });
  const room = useAnimatedStyle(() => { const far = calm ? 0 : shakeAt(kind, t.value); return { transform: [{ translateX: far }, { translateY: far * 0.6 }] }; });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, room]}>
      {calm ? null : <>{act.beams ? <Beams act={act} t={t} /> : null}{act.rainbow ? <Rainbow act={act} t={t} /> : null}{act.rings.map((r, i) => <Wave key={i} r={r} t={t} />)}{act.bursts.map((b, i) => <Rays key={i} b={b} t={t} />)}{act.bits.map((b, i) => <Flying key={i} b={b} t={t} />)}</>}
      <Animated.Image source={GIFT_ART[kind]} resizeMode="contain" style={[s.at, { left: cx - z / 2, top: cy - z / 2, width: z, height: z }, hero]} />
      {calm ? null : act.flashes.map((m) => <Flash key={m} at={m} t={t} />)}
    </Animated.View>
  );
}

export function GiftAct({ kind, share = 0.5, most = 280, low = 0, onEnd }: { kind: GiftKind; /** Its size, as a part of the free height. */ share?: number; most?: number; /** Height from below that something covers. */ low?: number; onEnd?: () => void }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.cut, { bottom: low }]} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setBox((b) => b ?? { w: width, h: height }); }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {box && box.w > 0 && box.h > 0 ? <Show kind={kind} w={box.w} h={box.h} size={Math.max(60, Math.min(most, box.w * 0.62, box.h * share))} onEnd={onEnd ?? noop} /> : null}
    </View>
  );
}
const noop = () => {};
const s = StyleSheet.create({ at: { position: 'absolute', left: 0, top: 0 }, cut: { overflow: 'hidden' } });
