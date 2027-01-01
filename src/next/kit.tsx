/** The shared parts of the overhaul: type, the pen, buttons, brackets, prints and the sheet that follows a finger. */
import { createContext, useContext, useEffect, useId, useMemo, useState, type ReactNode, type Ref } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle, Modal } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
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
      <Text accessibilityLabel={word} numberOfLines={1} maxFontSizeMultiplier={BIG} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ fontFamily: F.pen, fontSize: base, lineHeight: base * 1.3, marginVertical: -(h - line) / 2, color: plain ?? FIXED.veil }}>{word}</Text>
      {!plain && w > 0 && <Svg pointerEvents="none" style={{ position: 'absolute', left: -side, top: (line - h) / 2 }} width={w + side * 2} height={h}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="0"><Stop offset="0.1" stopColor={l.pen[0]} /><Stop offset="0.95" stopColor={l.pen[1]} /></LinearGradient></Defs>
        <SvgText fill={`url(#${id})`} fontFamily={F.pen} fontSize={px} x={side} y={h * 0.685}>{word}</SvgText></Svg>}
    </View>
  );
}

/** A heading where {braces} are written by hand. Words wrap as in running text. */
export function Pen({ text, k = 'h1', plain, center }: { text: string; k?: 'h1' | 'h2' | 'h3'; plain?: string; center?: boolean }) {
  const size = SIZE[k][0], parts = text.split(/(\{[^}]+\}(?:\s[?!:;])?\S*)/).flatMap((x) => (x.startsWith('{') ? [x] : x.split(/\s+/))).filter(Boolean);
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text.replace(/[{}]/g, '')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: center ? 'center' : 'flex-start', columnGap: size * 0.24, rowGap: 2 }}>
      {parts.map((x, i) => { const m = /^\{([^}]+)\}(\s?\S*)$/.exec(x); return m ? <View key={i} style={{ flexDirection: 'row' }}><Ink word={m[1]} size={size} plain={plain} />{!!m[2] && <T part k={k} c={plain}>{m[2].replace(/^\s/, '\u00a0')}</T>}</View> : <T part key={i} k={k} c={plain}>{x}</T>; })}
    </View>
  );
}

export function Btn({ title, icon, onPress, tone = 'pink', wide, small, busy, style }: { title: string; icon?: Icon; onPress?: () => void; tone?: 'pink' | 'navy' | 'line' | 'glass' | 'text'; wide?: boolean; small?: boolean; /** The answer is on its way: it cannot be pressed twice. */ busy?: boolean; style?: StyleProp<ViewStyle> }) {
  const l = useLook(), ink = tone === 'pink' || tone === 'navy' ? FIXED.white : tone === 'glass' ? FIXED.onDark : l.navy;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ busy: !!busy, disabled: !!busy }} disabled={busy} onPress={() => { feel(tone === 'pink' ? 'press' : 'tick'); onPress?.(); }} hitSlop={small ? 6 : 2}
      style={({ pressed }) => [{ minHeight: small ? 38 : 48, paddingHorizontal: tone === 'text' ? 4 : small ? 15 : 21, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: wide ? 'stretch' : 'flex-start',
        backgroundColor: tone === 'pink' ? l.pink : tone === 'navy' ? l.fill : tone === 'glass' ? FIXED.glass : undefined, borderWidth: tone === 'line' ? 1.5 : tone === 'glass' ? 1 : 0, borderColor: tone === 'glass' ? FIXED.line : l.navy, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {busy ? <ActivityIndicator color={ink} /> : icon && <Ionicons name={icon} size={small ? 17 : 20} color={ink} />}<Text maxFontSizeMultiplier={BIG} style={{ fontFamily: F.bold, fontSize: small ? 16 : 18, color: ink, textDecorationLine: tone === 'text' ? 'underline' : 'none' }}>{title}</Text>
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
/** How many sheets are open. The dial steps aside for them, so that it never covers a button of theirs. */
export const useSheets = create<{ open: number }>(() => ({ open: 0 }));

export function Sheet({ open, onClose, title, children, high = 0.82, fit, over, closeLabel = 'Close' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; high?: number; /** As high as what is in it. */ fit?: boolean; /** Opened from inside a page that scrolls, so it has to leave that page first. */ over?: boolean; closeLabel?: string }) {
  const l = useLook(), { height } = useWindowDimensions(), safe = useSafeAreaInsets(), H = Math.round(height * high), y = useSharedValue(H + 60), [there, setThere] = useState(open), calm = useReducedMotion();
  useEffect(() => { if (open) { setThere(true); y.value = calm ? 0 : withSpring(0, { damping: 26, stiffness: 240, mass: 0.9 }); } else y.value = withTiming(H + 60, { duration: 220 }, (done) => { if (done) runOnJS(setThere)(false); }); }, [open, H, calm, y]);
  const pull = useMemo(() => Gesture.Pan().activeOffsetY([-12, 12]).onUpdate((e) => { y.value = e.translationY > 0 ? e.translationY : e.translationY * 0.12; }).onEnd((e) => { if (e.translationY > H * 0.28 || e.velocityY > 900) runOnJS(onClose)(); else y.value = withSpring(0, { damping: 26, stiffness: 240 }); }), [H, onClose, y]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] })), dim = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, H], [1, 0]) }));
  useEffect(() => {
    if (!there) return undefined;
    useSheets.setState((s) => ({ open: s.open + 1 }));
    return () => useSheets.setState((s) => ({ open: s.open - 1 }));
  }, [there]);
  // The back button of an Android phone closes the sheet, not the room behind it.
  useEffect(() => {
    if (!open) return undefined;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => back.remove();
  }, [open, onClose]);
  if (!there) return null;
  const body = (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: FIXED.shade }, dim]}><Pressable style={{ flex: 1 }} accessibilityLabel={closeLabel} onPress={onClose} /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, ...(fit ? { maxHeight: H } : { height: H }), paddingBottom: safe.bottom, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: l.dark ? l.card : l.page }, move]}>
        <GestureDetector gesture={pull}><View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 }}><View style={{ alignSelf: 'center', width: 42, height: 5, borderRadius: 3, marginBottom: 8, backgroundColor: l.edge }} /><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}><View style={{ flex: 1 }}><Pen text={title} k="h2" /></View><Round icon="close" label={closeLabel} onPress={onClose} /></View></View></GestureDetector>
        {children}
      </Animated.View>
    </View>
  );
  return over ? <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}><GestureHandlerRootView style={{ flex: 1 }}>{body}</GestureHandlerRootView></Modal> : body;
}

/** A choice among a few: pills in a row that wrap. The chosen one is filled. */
export function Choice<V extends string>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: [V, string, number?][]; label: string }) {
  const l = useLook();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, word, n]) => { const on = v === value; return (
        <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={n === undefined ? word : `${word}, ${n}`} hitSlop={{ top: 4, bottom: 4 }} onPress={() => { if (!on) { feel(); onChange(v); } }}
          style={{ minHeight: 38, paddingHorizontal: 15, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: on ? l.fill : l.edge, backgroundColor: on ? l.fill : l.card }}>
          <T b c={on ? FIXED.white : l.ink}>{word}</T>{n !== undefined && <T c={on ? FIXED.white : l.soft}>{n}</T>}
        </Pressable>); })}
    </View>
  );
}

/** One line to write on, with its name above it. */
export function Field({ label, value, onChange, hint, wrong, icon, inputRef, eye, end, ...p }: { label: string; value: string; onChange: (v: string) => void; /** Stands in the field while it is empty. */ hint?: string; wrong?: string; icon?: Icon; inputRef?: Ref<TextInput>; /** What the eye of a password says: show, hide. */ eye?: [string, string]; /** Stands at the end of the line. */ end?: ReactNode } & Pick<React.ComponentProps<typeof TextInput>, 'autoFocus' | 'autoComplete' | 'keyboardType' | 'secureTextEntry' | 'returnKeyType' | 'onSubmitEditing' | 'autoCapitalize' | 'autoCorrect' | 'maxLength' | 'multiline' | 'editable' | 'onEndEditing'>) {
  const many = !!p.multiline, l = useLook(), [on, setOn] = useState(false), [seen, setSeen] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {!!label && <T k="label">{label}</T>}
      <View style={{ minHeight: many ? 118 : 50, borderRadius: many ? 18 : 25, paddingHorizontal: 18, flexDirection: 'row', alignItems: many ? 'flex-start' : 'center', gap: 10, backgroundColor: l.card, opacity: p.editable === false ? 0.6 : 1, borderWidth: on || wrong ? 2 : 1.5, borderColor: wrong ? l.red : on ? l.navy : l.edge }}>
        {icon && <Ionicons name={icon} size={20} color={l.soft} />}
        <TextInput {...p} ref={inputRef} secureTextEntry={p.secureTextEntry && !seen} value={value} onChangeText={onChange} onFocus={() => setOn(true)} onBlur={() => setOn(false)} accessibilityLabel={label || hint} placeholder={hint} placeholderTextColor={l.mute} maxFontSizeMultiplier={BIG} style={{ flex: 1, minWidth: 0, paddingVertical: 11, fontFamily: F.text, fontSize: 18, color: l.ink, ...(many ? { minHeight: 114, textAlignVertical: 'top' as const } : {}), ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) }} />
        {eye ? <Pressable accessibilityRole="button" accessibilityLabel={eye[seen ? 1 : 0]} hitSlop={12} onPress={() => setSeen(!seen)}><Ionicons name={seen ? 'eye-outline' : 'eye-off-outline'} size={22} color={l.mute} /></Pressable> : end ? end : !!value && !many && p.editable !== false && <Pressable accessibilityRole="button" accessibilityLabel="×" hitSlop={10} onPress={() => onChange('')}><Ionicons name="close-circle" size={20} color={l.mute} /></Pressable>}
      </View>
      {!!wrong && <T k="fine" c={l.red} accessibilityRole="alert">{wrong}</T>}
    </View>
  );
}

/** The place of something that is still on its way. It breathes, and holds still for people who ask for less motion. */
export function Shape({ h, w = '100%', r = 12 }: { h: number; w?: number | `${number}%`; r?: number }) {
  const l = useLook(), calm = useReducedMotion(), v = useSharedValue(1);
  useEffect(() => { if (!calm) v.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true); }, [calm, v]);
  const breathe = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ height: h, width: w, borderRadius: r, backgroundColor: l.hollow }, breathe]} />;
}

/** Nothing here yet, and what to do about it. An empty frame waits for its photo. */
export function Nothing({ title, line, children }: { title: string; line?: string; children?: ReactNode }) {
  const l = useLook();
  return (
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 30, paddingHorizontal: 12 }}>
      <View style={{ width: 108, height: 122, padding: 8, paddingBottom: 24, borderRadius: 3, backgroundColor: FIXED.paper, transform: [{ rotate: '-4deg' }], boxShadow: '0 14px 26px -10px rgba(0,0,0,0.5)' }}><View style={{ flex: 1, backgroundColor: l.dark ? l.hollow : l.rule }} /></View>
      <Pen text={title} k="h2" center />{!!line && <T c={l.soft} style={{ textAlign: 'center', maxWidth: 320 }}>{line}</T>}{children && <View style={{ alignItems: 'center' }}>{children}</View>}
    </View>
  );
}

/** Something could not be loaded. It says so, and can be tried again. */
export function Missing({ say, again, onAgain }: { say: string; again: string; onAgain: () => void }) {
  const l = useLook();
  return <View accessibilityRole="alert" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, paddingVertical: 12 }}><Ionicons name="cloud-offline-outline" size={22} color={l.wait} /><T style={{ flexShrink: 1 }}>{say}</T><Btn title={again} tone="text" small onPress={onAgain} /></View>;
}

/** A question before something that cannot be taken back. The safe answer is the nearer one. */
export function Ask({ open, title, line, yes, no, busy, red = true, onYes, onClose }: { open: boolean; title: string; line: string; yes: string; no: string; busy?: boolean; red?: boolean; onYes: () => void; onClose: () => void }) {
  const l = useLook();
  return (
    <Sheet open={open} onClose={onClose} title={title} closeLabel={no} fit>
      <View style={{ paddingHorizontal: 20, paddingBottom: 18, gap: 16 }}><T c={l.soft}>{line}</T>
        <View style={{ gap: 10 }}><Btn title={no} tone="line" wide onPress={onClose} /><Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy} onPress={() => { feel('press'); onYes(); }} style={{ minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: red ? FIXED.live : l.pink }}>{busy ? <ActivityIndicator color={FIXED.white} /> : <T k="label" c={FIXED.white}>{yes}</T>}</Pressable></View></View>
    </Sheet>
  );
}

/** A ticket with a perforation and a stub. */
export function Ticket({ children, stub, tone = 'card', onPress, label }: { children: ReactNode; stub?: ReactNode; /** Yellow is money that is still owed. */ tone?: 'card' | 'owed'; onPress?: () => void; label?: string }) {
  const l = useLook(), paper = tone === 'owed' ? FIXED.owed : l.dark ? l.card : l.pale, hole = (side: 'top' | 'bottom') => <View style={{ position: 'absolute', right: 90, [side]: -11, width: 20, height: 20, borderRadius: 10, backgroundColor: l.page }} />;
  return <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label} onPress={() => { feel(); onPress?.(); }} style={{ flexDirection: 'row', borderRadius: 12, overflow: 'hidden', backgroundColor: paper }}><View style={{ flex: 1, flexDirection: 'row' }}>{children}</View>{stub && <View style={{ width: 100, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: tone === 'owed' ? FIXED.owedLine : l.edge, alignItems: 'center', justifyContent: 'center', padding: 8 }}>{stub}</View>}{stub && hole('top')}{stub && hole('bottom')}</Pressable>;
}
