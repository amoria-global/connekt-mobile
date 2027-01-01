/**
 * The mode dial of a camera, under the thumb. Two rooms on each side, and the shutter in the middle, which does the one thing this person came
 * for. Press a word, or push the dial to the left or right; the marks run past and the brackets close on the next room.
 */
import { useEffect, useMemo } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brackets, F, feel, FIXED, OUT, useLook, type Icon } from './kit';

export type Room = { key: string; word: string; badge?: number };
type Props = { rooms: [Room, Room, Room, Room]; at: string; onGo: (key: string) => void; shutter: { word: string; icon: Icon; /** Going on air is red, everywhere. */ red?: boolean; onPress: () => void }; label?: string };
const R = 620, RISE = 8;
const AnimatedPath = Animated.createAnimatedComponent(Path);
export const DIAL = 92;

export default function Dial({ rooms, at, onGo, shutter, label }: Props) {
  const l = useLook(), { width: W } = useWindowDimensions(), safe = useSafeAreaInsets(), i = Math.max(0, rooms.findIndex((r) => r.key === at)), run = useSharedValue(i * 46), down = useSharedValue(1);
  useEffect(() => { run.value = withTiming(i * 46, { duration: 420, easing: OUT }); }, [i, run]);
  const edge = (r: number) => RISE + R - Math.sqrt(r * r - (W / 2) ** 2), arc = (r: number) => `M0 ${edge(r)} A${r} ${r} 0 0 1 ${W} ${edge(r)}`;
  const marks = useAnimatedProps(() => ({ strokeDashoffset: -run.value })), press = useAnimatedStyle(() => ({ transform: [{ scale: down.value }] }));
  const push = useMemo(() => Gesture.Pan().activeOffsetX([-16, 16]).onUpdate((e) => { run.value = i * 46 - e.translationX * 0.6; }).onEnd((e) => {
    const next = e.translationX < -34 || e.velocityX < -500 ? i + 1 : e.translationX > 34 || e.velocityX > 500 ? i - 1 : i;
    if (next !== i && next >= 0 && next < 4) { runOnJS(feel)('tick'); runOnJS(onGo)(rooms[next].key); } else run.value = withSpring(i * 46, { damping: 18 });
  }), [i, onGo, rooms, run]);
  const word = (r: Room) => {
    const on = r.key === at;
    return (
      <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={r.badge ? `${r.word}, ${r.badge}` : r.word} onPress={() => { if (!on) feel(); onGo(r.key); }} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Brackets on={on} arm={8} thick={2.2}><Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ paddingHorizontal: 9, paddingVertical: 4, fontFamily: F.bold, fontSize: 17, color: on ? l.ink : l.soft }}>{r.word}</Text></Brackets>
        {!!r.badge && <View style={{ position: 'absolute', top: 6, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: l.pink }} />}
      </Pressable>
    );
  };
  return (
    <GestureDetector gesture={push}>
      <View accessibilityRole="tablist" accessibilityLabel={label} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: DIAL + safe.bottom }}>
        {/* What scrolls by goes dim before it reaches the button, so no word is read behind it. */}
        <LinearGradient pointerEvents="none" colors={[l.dark ? 'rgba(11, 17, 29, 0)' : 'rgba(255, 255, 255, 0)', l.page]} style={{ position: 'absolute', left: 0, right: 0, top: -46, height: 74 }} />
        <Svg width={W} height={DIAL + safe.bottom} style={{ position: 'absolute' }}>
          <Path d={`${arc(R)} V${DIAL + safe.bottom} H0 Z`} fill={l.dial} /><Path d={arc(R)} stroke={l.dark ? l.edge : l.edge} strokeWidth={1} fill="none" />
          <AnimatedPath d={arc(R - 8)} stroke={l.tick} strokeWidth={7} strokeDasharray="1.6 7.6" fill="none" animatedProps={marks} />
        </Svg>
        <View style={{ position: 'absolute', left: 6, right: 6, top: 38, flexDirection: 'row', alignItems: 'center' }}>{word(rooms[0])}{word(rooms[1])}<View style={{ width: 88 }} />{word(rooms[2])}{word(rooms[3])}</View>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: -14, alignItems: 'center' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={shutter.word} onPressIn={() => { down.value = withTiming(0.92, { duration: 90 }); }} onPressOut={() => { down.value = withSpring(1, { damping: 12 }); }} onPress={() => { feel('press'); shutter.onPress(); }}>
            <Animated.View style={[{ width: 72, height: 72, borderRadius: 36, padding: 4, backgroundColor: l.dark ? FIXED.white : l.ink, boxShadow: '0 8px 18px -4px rgba(0,0,0,0.5)' }, press]}><View style={{ flex: 1, borderRadius: 32, borderWidth: 3, borderColor: l.dial, alignItems: 'center', justifyContent: 'center', backgroundColor: shutter.red ? FIXED.live : l.pink }}><Ionicons name={shutter.icon} size={27} color={FIXED.white} /></View></Animated.View>
          </Pressable>
          <Text maxFontSizeMultiplier={1.15} importantForAccessibility="no" style={{ marginTop: 3, fontFamily: F.bold, fontSize: 16, color: shutter.red ? l.red : l.pinkInk }}>{shutter.word}</Text>
        </View>
      </View>
    </GestureDetector>
  );
}
