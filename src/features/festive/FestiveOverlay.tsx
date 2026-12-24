import { memo, useEffect, useMemo, useState } from 'react';
import { festive, festiveDark, festiveLight, type FestiveScheme } from '@/theme/festive';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useQuietTime } from '@/services/useQuietTime';
import { useTheme } from '@/theme';
import { BulbLayer, GarlandWire, HollySprig, SnowCrystal, SnowDrift, Sparkle } from './FestiveArt';
import { festiveLookActive, makeFlakes, makeGarland, type Flake } from './festiveSeason';

/**
 * The festive look: a string of twinkling lights across the top with holly and a bow in each corner, layered snow
 * (soft dots far away, six armed crystals up close), gold sparkles and a snow drift along the bottom edge. It is drawn
 * in the colours of the active scheme, so the snow and gold stay visible on the light screens too.
 *
 * It is one absolutely positioned layer that never takes a touch (`pointerEvents="none"`) and is hidden from screen
 * readers, so it cannot change how any screen is used. It keeps to the status bar edge, the screen corners and the
 * bottom edge, so it does not sit on the header buttons or the tab bar. Every animation runs on the native driver
 * (transform and opacity only), so it does not load the JS thread. With the phone's Reduce Motion setting on, the
 * decorations stay and the motion stops.
 */

const FLAKES = Platform.OS === 'android' ? 12 : 24;
const SPARKLES = 6;

function Flakey({ flake, height, width, still, scheme }: { flake: Flake; height: number; width: number; still: boolean; scheme: FestiveScheme }) {
  const fall = useState(() => new Animated.Value(0))[0];
  const drift = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (still) return;
    const ms = flake.fall * 1000;
    // One timing per loop: a loop around a sequence is restarted from JavaScript every time, a loop around one timing is not. Each flake
    // starts part way down through the interpolation below.
    fall.setValue(0);
    drift.setValue(0);
    const down = Animated.loop(Animated.timing(fall, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
    const sway = Animated.loop(Animated.timing(drift, { toValue: 1, duration: 5200 + flake.sway * 240, easing: Easing.linear, useNativeDriver: true }));
    down.start();
    sway.start();
    return () => {
      down.stop();
      sway.stop();
    };
  }, [fall, drift, flake, still]);

  const p = Math.min(Math.max(flake.phase, 0.001), 0.998);
  const at = -24 + p * (height + 48);
  const translateY = fall.interpolate({ inputRange: [0, 1 - p, 1 - p + 0.001, 1], outputRange: [at, height + 24, -24, at] });
  const s = flake.sway;
  const translateX = drift.interpolate({ inputRange: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], outputRange: [-s, -0.7 * s, 0, 0.7 * s, s, 0.7 * s, 0, -0.7 * s, -s] });
  const rotate = fall.interpolate({ inputRange: [0, 1 - p, 1 - p + 0.001, 1], outputRange: [`${p * flake.spin}deg`, `${flake.spin}deg`, '0deg', `${p * flake.spin}deg`] });
  const crystal = flake.kind === 'crystal';
  const style: Animated.WithAnimatedObject<ViewStyle> = {
    position: 'absolute',
    left: flake.x * width,
    top: 0,
    opacity: flake.opacity,
    // A crystal draws its own glow; a View shadow around it would be a box on some platforms.
    shadowColor: scheme.snowGlow,
    shadowOpacity: crystal ? 0 : scheme.snowGlowOpacity,
    shadowRadius: flake.size,
    shadowOffset: { width: 0, height: 0 },
    transform: [{ translateY }, { translateX }, { rotate }],
    ...(crystal
      ? {}
      : {
          width: flake.size,
          height: flake.size,
          borderRadius: flake.size / 2,
          backgroundColor: scheme.snow,
          borderWidth: scheme.snowEdge === scheme.snow ? 0 : 0.8,
          borderColor: scheme.snowEdge,
        }),
  };
  return <Animated.View style={style}>{crystal ? <SnowCrystal size={flake.size} scheme={scheme} /> : null}</Animated.View>;
}

function Twinkle({ x, y, size, delay, still, scheme }: { x: number; y: number; size: number; delay: number; still: boolean; scheme: FestiveScheme }) {
  const t = useState(() => new Animated.Value(0))[0];
  const cycle = 2900 + delay;
  const glow = still ? 0.85 : t.interpolate({ inputRange: [0, delay / cycle + 0.0001, (delay + 900) / cycle, (delay + 2000) / cycle, 1], outputRange: [0, 0, 1, 0, 0] });
  const scale = still ? 0.91 : t.interpolate({ inputRange: [0, delay / cycle + 0.0001, (delay + 900) / cycle, (delay + 2000) / cycle, 1], outputRange: [0.4, 0.4, 1, 0.4, 0.4] });
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 2900 + delay, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t, delay, still]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: glow,
        transform: [{ scale }, { rotate: '12deg' }],
      }}
    >
      <Sparkle size={size} scheme={scheme} />
    </Animated.View>
  );
}

/** One group of bulbs, dimming and brightening together. Groups start at different times so the string shimmers. */
function BulbGroup({ index, still, children }: { index: number; still: boolean; children: React.ReactNode }) {
  const t = useState(() => new Animated.Value(0))[0];
  const glow = still ? 1 : t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, 0.72, 0.45, 0.72, 1] });
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 2200 + index * 450, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t, index, still]);
  return <Animated.View style={[StyleSheet.absoluteFill, { opacity: glow }]}>{children}</Animated.View>;
}

const SWAG_SAG = 9;
const BULB_DROP = 26;

const Decorations = memo(function Decorations({
  width,
  height,
  top,
  bottom,
  still,
  scheme,
}: {
  width: number;
  height: number;
  top: number;
  bottom: number;
  still: boolean;
  scheme: FestiveScheme;
}) {
  const flakes = useMemo(() => makeFlakes(FLAKES), []);
  const sparkles = useMemo(
    () =>
      Array.from({ length: SPARKLES }, (_, i) => ({
        x: ((i * 0.171 + 0.11) % 0.86) * width + 10,
        y: ((i * 0.233 + 0.18) % 0.62) * height + 90,
        size: 13 + (i % 3) * 4,
        delay: i * 520,
      })),
    [width, height],
  );
  // The wire is pinned just above the header and dips into the gap under the status bar.
  const base = Math.max(top - 6, 6);
  const garland = useMemo(() => makeGarland(width, base, SWAG_SAG, festive.bulbs.length), [width, base]);
  const garlandHeight = base + SWAG_SAG * 1.0 + BULB_DROP;
  const drift = Math.min(Math.max(bottom, 8) - 2, 24);
  return (
    <>
      {flakes.map((f, i) => (
        <Flakey key={i} flake={f} height={height} width={width} still={still} scheme={scheme} />
      ))}
      {sparkles.map((s, i) => (
        <Twinkle key={i} {...s} still={still} scheme={scheme} />
      ))}
      <View style={{ position: 'absolute', left: 0, top: 0, width, height: garlandHeight }}>
        <GarlandWire width={width} height={garlandHeight} path={garland.path} scheme={scheme} />
        {[0, 1, 2].map((g) => (
          <BulbGroup key={g} index={g} still={still}>
            <BulbLayer width={width} height={garlandHeight} bulbs={garland.bulbs.filter((b) => b.group === g)} />
          </BulbGroup>
        ))}
      </View>
      {/* Holly and a bow pin each end of the string, tucked into the screen corners above the header buttons. */}
      <View style={{ position: 'absolute', left: -4, top: Math.max(top - 24, 0), transform: [{ rotate: '-10deg' }] }}>
        <HollySprig size={52} />
      </View>
      <View style={{ position: 'absolute', right: -4, top: Math.max(top - 24, 0), transform: [{ rotate: '10deg' }, { scaleX: -1 }] }}>
        <HollySprig size={52} />
      </View>
      {drift >= 6 ? (
        <View style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <SnowDrift width={width} height={drift} scheme={scheme} />
        </View>
      ) : null}
    </>
  );
});

export function FestiveOverlay({ now }: { now?: Date }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { isDark } = useTheme();
  const [active] = useState(() => festiveLookActive(now));
  const quiet = useQuietTime();
  if (!active || quiet) return null;
  return (
    <View
      testID="festive-overlay"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Decorations
        width={width}
        height={height}
        top={insets.top}
        bottom={insets.bottom}
        still={reduced}
        scheme={isDark ? festiveDark : festiveLight}
      />
    </View>
  );
}
