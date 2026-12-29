import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { toCapitals, useHand } from '@/features/onboarding/studio/parts';
import { useLanguage } from '@/store/language';
import { fonts, useTheme } from '@/theme';
import { things, walls, type WallKind } from '@/theme/walls';
import { stageWords } from './words';

const BOOTH = [require('../../../../assets/sign/booth-1.webp'), require('../../../../assets/sign/booth-2.webp'), require('../../../../assets/sign/booth-3.webp'), require('../../../../assets/sign/booth-4.webp')] as number[];
const PASS = require('../../../../assets/sign/pass.webp') as number, PRINT = require('../../../../assets/sign/photographer.webp') as number, FACE = require('../../../../assets/sign/login.webp') as number, KEY = require('../../../../assets/sign/wire-1.webp') as number;

export type Making = {
  kind: WallKind;
  /** How many answers are given: 0 to 4, and the fourth is the code. */
  done?: number;
  /** The name as it is being typed. */
  name?: string;
  /** How sharp the picture that is being made is: 0 to 1. */
  sharp?: number;
  /** A push without an answer: what was typed is not right. */
  shake?: number;
};

/** Something that hangs on the wire: it swings when it arrives, when an answer is given, and as far as a finger pulls it. */
export function Hang({ children, nudge, at = -1.4, style }: { children: ReactNode; nudge?: number; at?: number; style?: StyleProp<ViewStyle> }) {
  const calm = useReducedMotion(), a = useSharedValue(at), from = useSharedValue(0);
  useEffect(() => { if (!calm) a.value = withSequence(withTiming(at + 7, { duration: 130, easing: Easing.out(Easing.quad) }), withSpring(at, { stiffness: 46, damping: 3.2, mass: 1 })); }, [nudge, at, calm, a]);
  const pull = Gesture.Pan().activeOffsetX([-12, 12]).failOffsetY([-14, 14]).onStart(() => { from.value = a.value; }).onUpdate((e) => { a.value = Math.max(-34, Math.min(34, from.value - e.translationX / 4)); }).onEnd(() => { a.value = withSpring(at, { stiffness: 46, damping: 3.2, mass: 1 }); });
  const move = useAnimatedStyle(() => ({ transform: [{ rotate: `${a.value}deg` }] }));
  return <GestureDetector gesture={pull}><Animated.View style={[{ transformOrigin: 'top' }, style, move]}>{children}</Animated.View></GestureDetector>;
}
export const Peg = ({ left = '50%' }: { left?: `${number}%` }) => <LinearGradient colors={[things.pegDeep, things.peg, things.pegDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[st.peg, { left }]}><View style={st.spring} /></LinearGradient>;

/** A part of something that was bare and comes up when it is earned. */
function Comes({ on, children, ms = 1300, bare = things.bare, style }: { on: number; children: ReactNode; ms?: number; bare?: string; style?: StyleProp<ViewStyle> }) {
  const calm = useReducedMotion(), v = useSharedValue(1 - on);
  useEffect(() => { v.value = calm ? 1 - on : withDelay(on === 1 ? 120 : 0, withTiming(1 - on, { duration: ms, easing: Easing.bezier(0.4, 0, 0.3, 1) })); }, [on, ms, calm, v]);
  const veil = useAnimatedStyle(() => ({ opacity: v.value }));
  return <View style={[{ overflow: 'hidden' }, style]}>{children}<Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: bare }, veil]} /></View>;
}
const bars = (of: string) => { let h = 7; const out: string[] = []; for (let i = 0, x = 0; x < 100; i++) { h = (h * 31 + (of.charCodeAt(i % Math.max(1, of.length)) || 9)) % 997; const w = 1 + h % 4, g = 1 + (h >> 3) % 3; out.push(`M${x} 0h${w}v20h-${w}z`); x += w + g; } return out.join(''); };
const fill = StyleSheet.absoluteFill;

/** What somebody gets for joining, made in front of them, one piece for each answer. `size` is how high it may be. */
export function Thing({ kind, done = 0, name = '', sharp = 0, size }: Making & { size: number }) {
  const { width } = useWindowDimensions();
  const { language } = useLanguage(), w = stageWords(language).on, hand = useHand(), who = toCapitals(name.trim()), script = { fontFamily: hand ? 'AlexBrush' : fonts.bold };
  if (kind === 'Client') {
    const h = size * 0.66;
    return (
      <View style={st.strip}>
        <View style={{ flexDirection: 'row', gap: 5 }}>{BOOTH.map((pic, i) => <Comes key={i} on={done > i ? 1 : i === 2 && done === 2 && sharp > 0 ? 0.82 : 0} ms={i === 2 && done === 2 ? 300 : 1300} style={{ width: h * 1.06, height: h }}><Image source={pic} style={fill} contentFit="cover" blurRadius={i === 2 && done === 2 ? Math.round((1 - sharp) * 14) : 0} /></Comes>)}</View>
        <Text style={who ? [st.under, script, { fontSize: Math.min(h * 0.4, h * 9 / Math.max(9, who.length)), color: things.script, height: size * 0.3, lineHeight: size * 0.3 }] : [st.bareName, { height: size * 0.22, lineHeight: size * 0.22 }]} numberOfLines={1}>{who || w.booth}</Text>
      </View>
    );
  }
  if (kind === 'Coordinator') return (
    <View style={{ paddingTop: 18 }}>
      <View style={st.band}><View style={[st.bandPart, { backgroundColor: things.navy }]} /><View style={st.clip} /></View>
      <View style={[st.pass, { width: Math.min(size * 2.1, width - 92) }]}>
        <View style={{ flexDirection: 'row', gap: 12, padding: 10 }}>
          <Comes on={done >= 1 ? 1 : 0} bare={things.cardBare} style={{ width: size * 0.62, height: size * 0.66, borderRadius: 8 }}><Image source={PASS} style={fill} contentFit="cover" contentPosition="top" /></Comes>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={st.crew}>{w.crew}</Text><Text style={[st.passName, !who && { color: things.inkMute }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{who || w.you}</Text><Text style={st.passRole}>{w.role}</Text>
            <Svg viewBox="0 0 100 20" preserveAspectRatio="none" width="100%" height={size * 0.14} opacity={done >= 2 ? 1 : 0.14} style={{ marginTop: 5 }}><Path d={bars(who || 'connekyt')} fill={things.ink} /></Svg>
          </View>
        </View>
        {done >= 4 ? <LinearGradient colors={[things.pink, things.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Text style={[st.all, { color: things.card }]}>{w.all}</Text></LinearGradient> : <Text style={[st.all, { backgroundColor: things.cardLine }]}>{w.all}</Text>}
        {(done >= 3 || (done === 2 && sharp > 0)) && <LinearGradient colors={things.shine} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.7 }} style={[fill, { opacity: done >= 3 ? 1 : sharp }]} pointerEvents="none" />}
      </View>
    </View>
  );
  const pic = kind === 'Photographer' ? PRINT : kind === 'face' ? FACE : KEY, shown = kind === 'Photographer' ? [0.02, 0.18, 0.5, 0.8, 1][Math.min(4, done)] : 1;
  const soft = kind === 'face' ? 1 - sharp : kind === 'Photographer' && done === 2 ? 0.55 * (1 - sharp) : 0;
  return (
    <Turn turned={kind === 'key' && done < 4} back={<Back size={size} />}>
      <View style={[st.print, { width: size * 0.84, height: size }]}><Comes on={shown} style={{ flex: 1 }}><Image source={pic} style={fill} contentFit="cover" contentPosition={{ top: '24%', left: '50%' }} blurRadius={Math.round(soft * 18)} /></Comes>
        <Text style={[st.under, script, { fontSize: Math.min(size * 0.15, size * 1.9 / Math.max(9, who.length)), color: things.scriptPrint, height: size * 0.17, lineHeight: size * 0.18 }]} numberOfLines={1}>{who}</Text></View>
    </Turn>
  );
}
/** A print that hangs with its back to the room until there is a new password. */
function Turn({ turned, back, children }: { turned: boolean; back: ReactNode; children: ReactNode }) {
  const calm = useReducedMotion(), t = useSharedValue(turned ? 180 : 0);
  useEffect(() => { t.value = calm ? (turned ? 180 : 0) : withTiming(turned ? 180 : 0, { duration: 900, easing: Easing.bezier(0.3, 1.2, 0.4, 1) }); }, [turned, calm, t]);
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${t.value}deg` }], opacity: t.value > 90 ? 0 : 1 })), behind = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${t.value - 180}deg` }], opacity: t.value > 90 ? 1 : 0 }));
  return <View><Animated.View style={front}>{children}</Animated.View><Animated.View style={[fill, behind]}>{back}</Animated.View></View>;
}
const Back = ({ size }: { size: number }) => (
  <View style={[st.print, fill, { backgroundColor: things.back }]}>
    <Svg viewBox="0 0 120 120" width={size * 0.42} height={size * 0.42} style={{ alignSelf: 'flex-end', transform: [{ rotate: '14deg' }] }}><Defs><Path id="round" d="M17 60a43 43 0 1 1 86 0a43 43 0 1 1 -86 0" /></Defs><Circle cx={60} cy={60} r={55} stroke={things.pinkInk} strokeWidth={2} fill="none" /><Circle cx={60} cy={60} r={36} stroke={things.pinkInk} strokeWidth={2} fill="none" /><SvgText fill={things.pinkInk} fontSize={11} fontWeight="700"><TextPath href="#round">CONNEKYT · KIGALI · CONNEKYT · KIGALI ·</TextPath></SvgText></Svg>
    <View style={{ gap: size * 0.11, marginTop: size * 0.12, marginLeft: 6, width: '62%' }}>{[0, 1, 2].map((n) => <View key={n} style={{ height: 2, backgroundColor: things.backLine }} />)}</View>
  </View>
);

/** The ground of a wall: by day the sun through a window, at night a lamp over the wire. */
export function Wall({ kind }: { kind: WallKind }) {
  const { isDark } = useTheme(), w = walls[isDark ? 'dark' : 'light'][kind];
  return (
    <View style={[fill, { overflow: 'hidden' }]} pointerEvents="none">
      <LinearGradient colors={[w.from, w.to]} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={fill} />
      {isDark ? <LinearGradient colors={[things.lamp, things.lampEnd]} style={[fill, { bottom: '35%' }]} /> : [0, 1, 2].map((n) => <View key={n} style={[st.sun, { left: `${34 + n * 23}%` }]} />)}
    </View>
  );
}

/** The wall over a sign-in screen: the wire, the thing on it, and a line by hand that changes with every answer. `top` is what the bar needs. */
export default function Stage({ top, height, say, ...make }: Making & { top: number; height: number; say: string }) {
  const { isDark } = useTheme(), hand = useHand(), pen = walls[isDark ? 'dark' : 'light'][make.kind].pen, done = make.done ?? 0, calm = useReducedMotion(), flash = useSharedValue(0);
  useEffect(() => { if (done > 0 && make.kind !== 'key' && !calm) flash.value = withSequence(withTiming(0.85, { duration: 30 }), withTiming(0, { duration: 520 })); }, [done, make.kind, calm, flash]);
  const lit = useAnimatedStyle(() => ({ opacity: flash.value })), wide = make.kind === 'Client' || make.kind === 'Coordinator', size = Math.max(66, Math.min(make.kind === 'Client' ? 118 : make.kind === 'Coordinator' ? 128 : 400, height - top - (wide ? 86 : 54)));
  return (
    <View style={fill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Wall kind={make.kind} />
      <View style={[st.wire, { top: top - 14, borderColor: pen }]} />
      <View style={[fill, { top: top + 4, alignItems: wide ? 'center' : 'flex-end', paddingRight: wide ? 0 : 30 }]} pointerEvents="box-none">
        <Hang key={make.kind} nudge={done * 100 + (make.shake ?? 0)}>{make.kind !== 'Coordinator' && <Peg left={make.kind === 'Client' ? '14%' : '50%'} />}<Thing {...make} size={size} /></Hang>
      </View>
      <Animated.Text key={say} entering={calm ? undefined : FadeIn.duration(500)} style={[st.say, { color: pen, fontFamily: hand ? 'AlexBrush' : fonts.bold, right: wide ? 0 : size * 0.84 + 34 }]}>{say}</Animated.Text>
      <Animated.View style={[fill, { backgroundColor: things.flash }, lit]} pointerEvents="none" />
    </View>
  );
}

const lift = { shadowColor: things.shadow, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 10 }, elevation: 8 };
const st = StyleSheet.create({
  peg: { position: 'absolute', zIndex: 5, top: -9, width: 11, height: 30, marginLeft: -5, borderRadius: 3 }, spring: { position: 'absolute', left: -1, right: -1, top: 9, height: 3, borderRadius: 2, backgroundColor: things.spring },
  strip: { padding: 7, paddingBottom: 0, backgroundColor: things.paper, borderRadius: 3, ...lift }, under: { textAlign: 'center', overflow: 'hidden' }, bareName: { textAlign: 'center', fontSize: 12, fontFamily: fonts.bold, color: things.inkMute },
  band: { position: 'absolute', alignSelf: 'center', top: -60, height: 80, width: 22, backgroundColor: things.pink }, bandPart: { position: 'absolute', left: 0, right: 0, top: 26, height: 26 }, clip: { position: 'absolute', bottom: -6, left: 3, right: 3, height: 13, borderRadius: 5, borderWidth: 3, borderColor: things.spring },
  pass: { overflow: 'hidden', backgroundColor: things.card, borderRadius: 14, ...lift }, crew: { fontSize: 12, fontFamily: fonts.bold, color: things.pinkInk }, passName: { fontSize: 20, lineHeight: 25, fontFamily: fonts.bold, color: things.ink }, passRole: { fontSize: 13, color: things.inkSoft }, all: { paddingVertical: 3, textAlign: 'center', fontSize: 12, fontFamily: fonts.bold, color: things.inkMute },
  print: { padding: 7, paddingBottom: 0, backgroundColor: things.paper, borderRadius: 3, ...lift },
  sun: { position: 'absolute', top: '-30%', height: '170%', width: '18%', backgroundColor: things.sun, transform: [{ rotate: '-22deg' }] }, wire: { position: 'absolute', left: -20, right: -20, height: 20, borderBottomWidth: 2, borderRadius: 200, opacity: 0.55 },
  say: { position: 'absolute', left: 18, bottom: 34, paddingRight: 12, fontSize: 40, lineHeight: 48 },
});
