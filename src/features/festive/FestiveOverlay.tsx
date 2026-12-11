import { memo, useEffect, useMemo, useState } from 'react';
import { festive } from '@/theme/festive';
import { Animated, Easing, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { GoldBells, SantaHat, Sparkle } from './FestiveArt';
import { festiveLookActive, makeFlakes, type Flake } from './festiveSeason';

/**
 * The festive look: Santa hats on the corners, gold bells with a ribbon, slow falling snow and twinkling sparkles.
 *
 * It is one absolutely positioned layer that never takes a touch (`pointerEvents="none"`) and is hidden from screen
 * readers, so it cannot change how any screen is used. Every animation runs on the native driver (transform and
 * opacity only), so it does not load the JS thread. With the phone's Reduce Motion setting on, the decorations stay
 * and the motion stops.
 */

const FLAKES = 24;
const SPARKLES = 7;

function Flakey({ flake, height, width, still }: { flake: Flake; height: number; width: number; still: boolean }) {
  const fall = useState(() => new Animated.Value(flake.phase))[0];
  const drift = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (still) return;
    const ms = flake.fall * 1000;
    const down = Animated.sequence([
      Animated.timing(fall, { toValue: 1, duration: ms * (1 - flake.phase), easing: Easing.linear, useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(fall, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.timing(fall, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }),
        ]),
      ),
    ]);
    const sway = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 2600 + flake.sway * 120, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(drift, { toValue: 0, duration: 2600 + flake.sway * 120, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    down.start();
    sway.start();
    return () => {
      down.stop();
      sway.stop();
    };
  }, [fall, drift, flake, still]);

  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-12, height + 12] });
  const translateX = drift.interpolate({ inputRange: [0, 1], outputRange: [-flake.sway, flake.sway] });
  const style: Animated.WithAnimatedObject<ViewStyle> = {
    position: 'absolute',
    left: flake.x * width,
    top: 0,
    width: flake.size,
    height: flake.size,
    borderRadius: flake.size / 2,
    backgroundColor: festive.white,
    opacity: flake.opacity,
    shadowColor: festive.snowGlow,
    shadowOpacity: 0.9,
    shadowRadius: flake.size,
    shadowOffset: { width: 0, height: 0 },
    transform: [{ translateY }, { translateX }],
  };
  return <Animated.View style={style} />;
}

function Twinkle({ x, y, size, delay, still }: { x: number; y: number; size: number; delay: number; still: boolean }) {
  const t = useState(() => new Animated.Value(still ? 0.7 : 0))[0];
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(900),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [t, delay, still]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: t,
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }, { rotate: '12deg' }],
      }}
    >
      <Sparkle size={size} color={festive.sparkle} />
    </Animated.View>
  );
}

const Decorations = memo(function Decorations({ width, height, top, bottom, still }: { width: number; height: number; top: number; bottom: number; still: boolean }) {
  const flakes = useMemo(() => makeFlakes(FLAKES), []);
  const sparkles = useMemo(
    () =>
      Array.from({ length: SPARKLES }, (_, i) => ({
        x: ((i * 0.137 + 0.09) % 0.9) * width + 8,
        y: ((i * 0.211 + 0.12) % 0.8) * height + 40,
        size: 9 + (i % 3) * 3,
        delay: i * 520,
      })),
    [width, height],
  );
  const corner = (extra: ViewStyle, rotate: string, flip = false): ViewStyle => ({
    position: 'absolute',
    transform: [{ rotate }, ...(flip ? [{ scaleX: -1 }] : [])],
    ...extra,
  });
  return (
    <>
      {flakes.map((f, i) => (
        <Flakey key={i} flake={f} height={height} width={width} still={still} />
      ))}
      {sparkles.map((s, i) => (
        <Twinkle key={i} {...s} still={still} />
      ))}
      {/* Hats on the four corners, tilted slightly, inside a safe margin. The bottom pair sit on the screen edge. */}
      <View style={corner({ left: -6, top: top - 20 }, '-14deg')}>
        <SantaHat size={58} />
      </View>
      <View style={corner({ right: -6, top: top - 20 }, '14deg', true)}>
        <SantaHat size={58} />
      </View>
      <View style={corner({ left: -8, bottom: bottom - 14 }, '10deg')}>
        <SantaHat size={50} />
      </View>
      <View style={corner({ right: -8, bottom: bottom - 14 }, '-10deg', true)}>
        <SantaHat size={50} />
      </View>
      {/* Bells with a ribbon, one pair under each of two opposite hats. */}
      <View style={corner({ right: 34, top: top + 8 }, '8deg')}>
        <GoldBells size={38} />
      </View>
      <View style={corner({ left: 38, bottom: bottom + 4 }, '-8deg')}>
        <GoldBells size={36} />
      </View>
    </>
  );
});

export function FestiveOverlay({ now }: { now?: Date }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [active] = useState(() => festiveLookActive(now));
  if (!active) return null;
  return (
    <View
      testID="festive-overlay"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Decorations width={width} height={height} top={insets.top} bottom={insets.bottom} still={reduced} />
    </View>
  );
}
