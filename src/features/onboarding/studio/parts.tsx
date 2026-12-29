import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, View, type TextStyle, type StyleProp } from 'react-native';
import { Image } from 'expo-image';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { fonts } from '@/theme';
import { darkroom } from '@/theme/darkroom';
import type { StudioWords } from './copy';
import type { Studio } from './useStudio';

/** Names begin with capital letters, wherever they are shown. */
export const toCapitals = (s: string) => s.replace(/(^|[\s'-])(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
export const INK = darkroom.ink, ROSE = darkroom.pen;
const PIC = {
  wedding: require('../../../../assets/join/wedding.webp'), portrait: require('../../../../assets/join/portrait.webp'), fashion: require('../../../../assets/join/fashion.webp'), product: require('../../../../assets/join/product.webp'), commercial: require('../../../../assets/join/commercial.webp'),
} as Record<string, number>;
export const picOf = (name: string) => PIC[Object.keys(PIC).find((k) => name.toLowerCase().includes(k)) ?? 'portrait'];
export const useHand = () => { const [ready] = useFonts({ AlexBrush: require('../../../../assets/fonts/AlexBrush-Regular.ttf') }); return ready; };

/** Words with one or two of them by the pen: "What do you *love* to shoot?" */
export function Pen({ text, style, size, tone = ROSE }: { text: string; style?: StyleProp<TextStyle>; size: number; tone?: string }) {
  const hand = useHand();
  return <Text style={style} accessibilityRole="header">{text.split(/(\*[^*]+\*)/).map((x, i) => (x[0] === '*' ? <Text key={i} style={hand ? { fontFamily: 'AlexBrush', fontSize: size * 1.36, color: tone } : { color: tone }}>{x.slice(1, -1)}</Text> : x))}</Text>;
}

/** The dark room: red at first, and the daylight comes in with every answer. */
export function Dark({ light }: { light: number }) {
  const day = useSharedValue(light);
  useEffect(() => { day.value = withTiming(light, { duration: 1300 }); }, [light, day]);
  const s = useAnimatedStyle(() => ({ opacity: day.value }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={[darkroom.lamp, darkroom.lampDeep, darkroom.black]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <Animated.View style={[StyleSheet.absoluteFill, s]}><LinearGradient colors={[darkroom.day, darkroom.dayDeep, darkroom.dayEnd]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} /></Animated.View>
    </View>
  );
}

/** A picture that comes up on the paper: white at first, then there. */
export function Developing({ uri, style }: { uri: string; style?: object }) {
  const veil = useSharedValue(1);
  useEffect(() => { veil.value = 1; veil.value = withDelay(200, withTiming(0, { duration: 2000, easing: Easing.bezier(0.3, 0.1, 0.3, 1) })); }, [uri, veil]);
  const s = useAnimatedStyle(() => ({ opacity: veil.value }));
  return <View style={[{ overflow: 'hidden' }, style]}><Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ top: '26%', left: '50%' }} /><Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: darkroom.paperVeil }, s]} /></View>;
}

/** The card clients will meet, on photo paper. Small above the questions; large, and hung on the line, when it is sent. */
export function Print({ s, c, name, hung = false }: { s: Studio; c: StudioWords; name: string; hung?: boolean }) {
  const hand = useHand(), red = useSharedValue(0.56 * (1 - s.light)), sway = useSharedValue(hung ? -16 : 0), drop = useSharedValue(hung ? -260 : 0);
  useEffect(() => { red.value = withTiming(0.56 * (1 - s.light), { duration: 1300 }); }, [s.light, red]);
  useEffect(() => {
    if (hung) { drop.value = withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) }); sway.value = withDelay(500, withSequence(...[10, -7, 4, -2, 0].map((d) => withTiming(d, { duration: 560, easing: Easing.inOut(Easing.sin) })))); }
    else sway.value = withRepeat(withTiming(0.7, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [hung, drop, sway]);
  const lamp = useAnimatedStyle(() => ({ opacity: red.value })), move = useAnimatedStyle(() => ({ transform: [{ translateY: drop.value }, { rotate: `${sway.value - (hung ? 0 : 0.9)}deg` }] }));
  const kinds = s.names.slice(0, 3).map(c.kind).join(', '), one = [kinds, s.where].filter(Boolean).join(' · '), two = [s.a.langs.map((l) => c.langNames[l] ?? l).join(', '), s.a.since && c.since(s.a.since)].filter(Boolean).join(' · ');
  const line = (t: string, w: `${number}%`) => (t ? <Animated.Text key={t} entering={FadeIn.duration(700)} style={st.small} numberOfLines={1}>{t}</Animated.Text> : <View style={[st.empty, { width: w }]} />);
  return (
    <Animated.View style={[hung ? st.big : st.print, move]} accessible accessibilityLabel={[name, one, two].filter(Boolean).join(', ')}>
      <View style={hung ? st.bigPhoto : st.photo}>
        {s.faceUrl ? <Developing uri={s.faceUrl} style={StyleSheet.absoluteFill} /> : s.names[0] ? <Image source={picOf(s.names[0])} style={[StyleSheet.absoluteFill, { opacity: 0.22 }]} contentFit="cover" blurRadius={4} transition={900} /> : null}
        {s.workUrl ? <Animated.View key={s.workUrl} entering={ZoomIn.duration(500)} style={hung ? st.bigSecond : st.second}><Image source={{ uri: s.workUrl }} style={StyleSheet.absoluteFill} contentFit="cover" /></Animated.View> : null}
      </View>
      <View style={hung ? { paddingTop: 8 } : { flex: 1, minWidth: 0 }}>
        <Text style={[st.name, hand ? { fontFamily: 'AlexBrush' } : { fontFamily: fonts.bold, fontSize: 21 }]} numberOfLines={1}>{toCapitals(name)}</Text>
        {line(one, '62%')}{line(two, '42%')}
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: darkroom.lampOnPaper, borderRadius: 4 }, lamp]} pointerEvents="none" />
      {hung ? <LinearGradient colors={[darkroom.peg, darkroom.pegDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.peg} /> : null}
    </Animated.View>
  );
}

/** An answer to tap. */
export const Line = ({ children }: { children: ReactNode }) => <View style={st.chips}>{children}</View>;

const st = StyleSheet.create({
  print: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 8, backgroundColor: darkroom.paper, borderRadius: 4, shadowColor: darkroom.shadow, shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 14 }, elevation: 10 },
  photo: { width: 84, height: 84, overflow: 'hidden', backgroundColor: darkroom.paperBare }, second: { position: 'absolute', right: 3, bottom: 3, width: 36, height: 36, borderWidth: 2.5, borderColor: darkroom.white, transform: [{ rotate: '5deg' }], overflow: 'hidden' },
  big: { alignSelf: 'center', width: 226, padding: 10, paddingBottom: 14, backgroundColor: darkroom.paper, borderRadius: 4, transformOrigin: 'top', shadowColor: darkroom.shadow, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 20 }, elevation: 12 },
  bigPhoto: { width: 206, height: 206, overflow: 'hidden', backgroundColor: darkroom.paperBare }, bigSecond: { position: 'absolute', right: 8, bottom: 8, width: 80, height: 80, borderWidth: 4, borderColor: darkroom.white, transform: [{ rotate: '5deg' }], overflow: 'hidden' },
  peg: { position: 'absolute', left: 106, top: -18, width: 14, height: 38, borderRadius: 3 }, name: { fontSize: 31, lineHeight: 38, color: INK }, small: { fontSize: 14, lineHeight: 19, color: darkroom.inkSoft, fontFamily: fonts.medium }, empty: { height: 9, marginTop: 8, borderRadius: 5, backgroundColor: darkroom.paperLine },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 18 },
});
