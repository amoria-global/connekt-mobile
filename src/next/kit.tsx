/** The shared parts of the overhaul: type, the pen, buttons, brackets, prints and the sheet that follows a finger. */
import { createContext, useContext, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DAY, FIXED, NIGHT, type Look } from '@/theme/look';

export { FIXED };
export const F = { bold: 'PragatiNarrow_700Bold', text: 'PragatiNarrow_400Regular', pen: 'AlexBrush' };
const LookContext = createContext<Look>(NIGHT);
export const LookProvider = ({ day, children }: { day: boolean; children: ReactNode }) => <LookContext.Provider value={day ? DAY : NIGHT}>{children}</LookContext.Provider>;
export const useLook = () => useContext(LookContext);
export const OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
export type Icon = keyof typeof Ionicons.glyphMap;

/** A light touch in the hand. Silent where the phone cannot, and on the web. */
export function feel(kind: 'tick' | 'press' | 'done' = 'tick') {
  if (Platform.OS === 'web') return;
  try {
    const h = require('expo-haptics') as typeof import('expo-haptics');
    void (kind === 'tick' ? h.selectionAsync() : kind === 'press' ? h.impactAsync(h.ImpactFeedbackStyle.Medium) : h.notificationAsync(h.NotificationFeedbackType.Success)).catch(() => undefined);
  } catch { /* an app built before the module was added */ }
}

const SIZE = { h1: [36, 38], h2: [27, 30], h3: [21, 24], body: [17, 23], fine: [15.5, 20], label: [16.5, 20] } as const;
export type Kind = keyof typeof SIZE;
/** How far letters grow with the phone's own setting (src/test/largeText.rule.test.ts). */
const BIG = 1.6;
export function T({ k = 'body', c, b, part, style, ...p }: TextProps & { k?: Kind; c?: string; /** Bold in running text. */ b?: boolean; /** One word of a heading that is announced as a whole. */ part?: boolean }) {
  const l = useLook(), [size, line] = SIZE[k], heading = k[0] === 'h';
  return <Text maxFontSizeMultiplier={BIG} accessibilityRole={heading && !part ? 'header' : undefined} {...p} style={[{ fontFamily: heading || b || k === 'label' ? F.bold : F.text, fontSize: size, lineHeight: line, color: c ?? (k === 'fine' ? l.soft : l.ink) }, style]} />;
}

/** One handwritten word, in the two colours of the brand. */
export function Ink({ word, size, plain }: { word: string; size: number; /** One colour, over a photo. */ plain?: string }) {
  const l = useLook(), id = useId().replace(/\W/g, ''), [w, setW] = useState(0), grown = Math.min(useWindowDimensions().fontScale || 1, BIG), base = size * 1.5, px = base * grown, h = px * 1.3, line = size * 1.06 * grown, side = px * 0.24;
  return (
    <View style={{ height: line, justifyContent: 'center' }}>
      <Text accessibilityLabel={word} maxFontSizeMultiplier={BIG} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ fontFamily: F.pen, fontSize: base, lineHeight: base * 1.3, marginVertical: -(h - line) / 2, color: plain ?? FIXED.veil }}>{word}</Text>
      {!plain && w > 0 && <Svg pointerEvents="none" style={{ position: 'absolute', left: -side, top: (line - h) / 2 }} width={w + side * 2} height={h}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="0"><Stop offset="0.1" stopColor={l.pen[0]} /><Stop offset="0.95" stopColor={l.pen[1]} /></LinearGradient></Defs>
        <SvgText fill={`url(#${id})`} fontFamily={F.pen} fontSize={px} x={side} y={h * 0.685}>{word}</SvgText></Svg>}
    </View>
  );
}

/** A heading where {braces} are written by hand. Words wrap as in running text. */
export function Pen({ text, k = 'h1', plain, center }: { text: string; k?: 'h1' | 'h2' | 'h3'; plain?: string; center?: boolean }) {
  const size = SIZE[k][0], parts = text.split(/(\{[^}]+\}\S*)/).flatMap((x) => (x.startsWith('{') ? [x] : x.split(/\s+/))).filter(Boolean);
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text.replace(/[{}]/g, '')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: center ? 'center' : 'flex-start', columnGap: size * 0.24, rowGap: 2 }}>
      {parts.map((x, i) => { const m = /^\{([^}]+)\}(\S*)$/.exec(x); return m ? <View key={i} style={{ flexDirection: 'row' }}><Ink word={m[1]} size={size} plain={plain} />{!!m[2] && <T part k={k} c={plain}>{m[2]}</T>}</View> : <T part key={i} k={k} c={plain}>{x}</T>; })}
    </View>
  );
}

export function Btn({ title, icon, onPress, tone = 'pink', wide, small, style }: { title: string; icon?: Icon; onPress?: () => void; tone?: 'pink' | 'navy' | 'line' | 'glass' | 'text'; wide?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const l = useLook(), ink = tone === 'pink' || tone === 'navy' ? FIXED.white : tone === 'glass' ? FIXED.onDark : l.navy;
  return (
    <Pressable accessibilityRole="button" onPress={() => { feel(tone === 'pink' ? 'press' : 'tick'); onPress?.(); }} hitSlop={small ? 6 : 2}
      style={({ pressed }) => [{ minHeight: small ? 38 : 48, paddingHorizontal: tone === 'text' ? 4 : small ? 15 : 21, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: wide ? 'stretch' : 'flex-start',
        backgroundColor: tone === 'pink' ? l.pink : tone === 'navy' ? l.fill : tone === 'glass' ? FIXED.glass : undefined, borderWidth: tone === 'line' ? 1.5 : tone === 'glass' ? 1 : 0, borderColor: tone === 'glass' ? FIXED.line : l.navy, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {icon && <Ionicons name={icon} size={small ? 17 : 20} color={ink} />}<Text maxFontSizeMultiplier={BIG} style={{ fontFamily: F.bold, fontSize: small ? 16 : 18, color: ink, textDecorationLine: tone === 'text' ? 'underline' : 'none' }}>{title}</Text>
    </Pressable>
  );
}
export function Round({ icon, label, onPress, dark, badge }: { icon: Icon; label: string; onPress?: () => void; /** Over a photo. */ dark?: boolean; badge?: number }) {
  const l = useLook();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge}` : label} onPress={() => { feel(); onPress?.(); }} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? FIXED.glass : pressed ? l.hollow : undefined })}>
      <Ionicons name={icon} size={23} color={dark ? FIXED.onDark : l.ink} />
      {!!badge && <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 19, minHeight: 19, borderRadius: 10, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: l.pink }}><Text maxFontSizeMultiplier={BIG} style={{ fontFamily: F.bold, fontSize: 13, color: FIXED.white }}>{badge}</Text></View>}
    </Pressable>
  );
}

/** The focus of the camera: four corners that close in on what matters. */
export function Brackets({ on = true, color, arm = 13, thick = 2.5, inset = 0, children, style }: { on?: boolean; color?: string; arm?: number; thick?: number; inset?: number; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const l = useLook(), calm = useReducedMotion(), v = useSharedValue(on ? 1 : 0), ink = color ?? l.pink;
  useEffect(() => { v.value = calm ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 260, easing: OUT }); }, [on, calm, v]);
  const move = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: interpolate(v.value, [0, 1], [1.25, 1]) }] }));
  const corner = (y: 'top' | 'bottom', x: 'left' | 'right'): ViewStyle => ({ position: 'absolute', [y]: inset, [x]: inset, width: arm, height: arm, borderColor: ink, [y === 'top' ? 'borderTopWidth' : 'borderBottomWidth']: thick, [x === 'left' ? 'borderLeftWidth' : 'borderRightWidth']: thick });
  return <View style={style}>{children}<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, move]}><View style={corner('top', 'left')} /><View style={corner('top', 'right')} /><View style={corner('bottom', 'left')} /><View style={corner('bottom', 'right')} /></Animated.View></View>;
}

/** A photo on paper. It has a white edge, a shadow, and lies a little askew. */
export function Print({ src, w, h, turn = 0, words, edge = 7, style }: { src: string | number; w: number; h: number; turn?: number; words?: string; edge?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: w, padding: edge, paddingBottom: words ? 6 : edge, borderRadius: 3, backgroundColor: FIXED.paper, transform: [{ rotate: `${turn}deg` }], boxShadow: '0 1px 1px rgba(0,0,0,0.3), 0 14px 26px -8px rgba(0,0,0,0.55)' }, style]}>
      <Image source={typeof src === 'string' ? { uri: src } : src} style={{ width: '100%', height: h, borderRadius: 1.5 }} contentFit="cover" contentPosition={{ left: '50%', top: '22%' }} transition={180} />
      {!!words && <Text numberOfLines={1} maxFontSizeMultiplier={BIG} style={{ fontFamily: F.pen, fontSize: 27, lineHeight: 36, textAlign: 'center', color: FIXED.paperInk }}>{words}</Text>}
    </View>
  );
}

/** Rises from below and follows the finger. Pull it down, press beside it, or use its cross. */
export function Sheet({ open, onClose, title, children, high = 0.82 }: { open: boolean; onClose: () => void; title: string; children: ReactNode; high?: number }) {
  const l = useLook(), { height } = useWindowDimensions(), safe = useSafeAreaInsets(), H = Math.round(height * high), y = useSharedValue(H + 60), [there, setThere] = useState(open), calm = useReducedMotion();
  useEffect(() => { if (open) { setThere(true); y.value = calm ? 0 : withSpring(0, { damping: 26, stiffness: 240, mass: 0.9 }); } else y.value = withTiming(H + 60, { duration: 220 }, (done) => { if (done) runOnJS(setThere)(false); }); }, [open, H, calm, y]);
  const pull = useMemo(() => Gesture.Pan().activeOffsetY([-12, 12]).onUpdate((e) => { y.value = e.translationY > 0 ? e.translationY : e.translationY * 0.12; }).onEnd((e) => { if (e.translationY > H * 0.28 || e.velocityY > 900) runOnJS(onClose)(); else y.value = withSpring(0, { damping: 26, stiffness: 240 }); }), [H, onClose, y]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] })), dim = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, H], [1, 0]) }));
  if (!there) return null;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: FIXED.shade }, dim]}><Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={onClose} /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H, paddingBottom: safe.bottom, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: l.dark ? l.card : l.page }, move]}>
        <GestureDetector gesture={pull}><View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 }}><View style={{ alignSelf: 'center', width: 42, height: 5, borderRadius: 3, marginBottom: 8, backgroundColor: l.edge }} /><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Pen text={title} k="h2" /><Round icon="close" label="Close" onPress={onClose} /></View></View></GestureDetector>
        {children}
      </Animated.View>
    </View>
  );
}
