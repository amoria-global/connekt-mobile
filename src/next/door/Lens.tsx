/** The first thing anybody sees: a lens that finds its focus. It takes less than two seconds and never waits for the network. */
import { useEffect, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Brackets, F, feel, FIXED, OUT } from '../kit';

const FACE = require('../../../assets/next/lens.webp'), SOFT = require('../../../assets/next/lens-soft.webp'), LOGO = require('../../../assets/images/logo.png');

export default function Lens({ ready, onFinish }: { /** The letters are there and it is known who this is. */ ready: boolean; onFinish: () => void }) {
  const { width: W, height: H } = useWindowDimensions(), calm = useReducedMotion(), [locked, setLocked] = useState(!!calm), [held, setHeld] = useState(false), sharp = useSharedValue(calm ? 1 : 0), out = useSharedValue(0), end = useRef(onFinish);
  useEffect(() => { end.current = onFinish; }, [onFinish]);
  useEffect(() => {
    if (!calm) sharp.value = withDelay(260, withTiming(1, { duration: 640, easing: OUT }));
    const a = setTimeout(() => { setLocked(true); feel('done'); }, calm ? 0 : 720), b = setTimeout(() => setHeld(true), calm ? 500 : 1450);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [calm, sharp]);
  const go = held && ready;
  useEffect(() => {
    if (!go) return undefined;
    out.value = withTiming(1, { duration: calm ? 0 : 420, easing: OUT });
    const t = setTimeout(() => end.current(), calm ? 0 : 400);
    return () => clearTimeout(t);
  }, [go, calm, out]);
  const soft = useAnimatedStyle(() => ({ opacity: 1 - sharp.value })), all = useAnimatedStyle(() => ({ opacity: 1 - out.value, transform: [{ scale: interpolate(out.value, [0, 1], [1, 1.12]) }] }));
  const full = { position: 'absolute' as const, left: 0, top: 0, width: W, height: H };
  return (
    <Animated.View accessible accessibilityLabel="Connekyt" style={[full, { backgroundColor: FIXED.black }, all]}>
      <StatusBar style="light" />
      <Image source={FACE} style={full} contentFit="cover" />
      <Animated.View style={[full, soft]}><Image source={SOFT} style={full} contentFit="cover" blurRadius={8} /></Animated.View>
      <LinearGradient colors={[FIXED.veil, FIXED.deep]} locations={[0, 0.8]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.42 }} />
      <View style={{ position: 'absolute', left: W * 0.24, top: H * 0.38, width: W * 0.56, height: W * 0.46 }}><Brackets on={locked} arm={28} thick={3} color={FIXED.white} style={{ flex: 1 }} /></View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 74, alignItems: 'center', gap: 8 }}>
        <Image source={LOGO} style={{ width: 62, height: 62 }} contentFit="contain" />
        <Text maxFontSizeMultiplier={1.6} style={{ fontFamily: ready ? F.bold : undefined, opacity: ready ? 1 : 0, fontSize: 40, color: FIXED.white, textShadowColor: FIXED.deep, textShadowRadius: 14 }}>Connekyt</Text>
      </View>
    </Animated.View>
  );
}
