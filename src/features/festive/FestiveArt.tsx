import { useId } from 'react';
import { festive, type FestiveScheme } from '@/theme/festive';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { GarlandBulb } from './festiveSeason';

/**
 * Vector festive art, drawn with react-native-svg so it stays crisp at any density and ships in an OTA update (no image
 * files, no native module). Every piece takes the festive colour set for the active scheme, so it reads on both the
 * dark and the light screens.
 */

const clean = (raw: string) => raw.replace(/[^a-zA-Z0-9]/g, '');

/** The wire of the string lights, drawn once. The bulbs are separate layers so they can twinkle. */
export function GarlandWire({ width, height, path, scheme }: { width: number; height: number; path: string; scheme: FestiveScheme }) {
  return (
    <Svg width={width} height={height}>
      <Path d={path} stroke={scheme.wire} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** One group of bulbs: a soft glow, a glass body lit from the upper left, and a dark socket. */
export function BulbLayer({ width, height, bulbs }: { width: number; height: number; bulbs: GarlandBulb[] }) {
  const id = clean(useId());
  return (
    <Svg width={width} height={height}>
      <Defs>
        {festive.bulbs.map((b, i) => (
          <G key={i}>
            <RadialGradient id={`${id}b${i}`} cx="0.35" cy="0.3" r="0.8">
              <Stop offset="0" stopColor={b.light} />
              <Stop offset="0.5" stopColor={b.core} />
              <Stop offset="1" stopColor={b.glow} />
            </RadialGradient>
            <RadialGradient id={`${id}g${i}`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={b.glow} stopOpacity={0.55} />
              <Stop offset="1" stopColor={b.glow} stopOpacity={0} />
            </RadialGradient>
          </G>
        ))}
      </Defs>
      {bulbs.map((b, i) => (
        <G key={i}>
          <Circle cx={b.x} cy={b.y + 9.5} r={17} fill={`url(#${id}g${b.color})`} />
          <Rect x={b.x - 2.7} y={b.y - 0.5} width={5.4} height={4.6} rx={1.2} fill={festive.socket} />
          <Rect x={b.x - 1.7} y={b.y} width={1.3} height={3.6} rx={0.6} fill={festive.socketHighlight} />
          <Ellipse cx={b.x} cy={b.y + 9.5} rx={4.6} ry={6.5} fill={`url(#${id}b${b.color})`} />
          <Ellipse cx={b.x - 1.5} cy={b.y + 7.2} rx={1.1} ry={2} fill={festive.white} opacity={0.85} />
        </G>
      ))}
    </Svg>
  );
}

/** A sprig of holly with three berries and a small red bow. Mirror it with `scaleX: -1` for the right corner. */
export function HollySprig({ size = 40 }: { size?: number }) {
  const id = clean(useId());
  const leaf = (d: string, rot: number, ox: number, oy: number) => (
    <G transform={`rotate(${rot} ${ox} ${oy})`}>
      <Path d={d} fill={`url(#${id}l)`} stroke={festive.leafDeep} strokeWidth={0.8} strokeLinejoin="round" />
      <Path d="M2 0 L26 0" stroke={festive.leafVein} strokeWidth={0.9} strokeLinecap="round" opacity={0.7} transform={`translate(${ox} ${oy})`} />
    </G>
  );
  // A leaf with the pointed, wavy edge of real holly, drawn pointing right from its base at 0,0.
  const leafPath = 'M0 0 C4 -7 7 -5 10 -8 C12 -5 15 -7 18 -6 C20 -3 24 -4 28 0 C24 4 20 3 18 6 C15 7 12 5 10 8 C7 5 4 7 0 0 Z';
  return (
    <Svg width={size} height={size * 0.9} viewBox="0 0 44 40">
      <Defs>
        <LinearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={festive.leafLight} />
          <Stop offset="0.55" stopColor={festive.leaf} />
          <Stop offset="1" stopColor={festive.leafDeep} />
        </LinearGradient>
        <RadialGradient id={`${id}r`} cx="0.35" cy="0.3" r="0.85">
          <Stop offset="0" stopColor={festive.berryLight} />
          <Stop offset="0.5" stopColor={festive.berry} />
          <Stop offset="1" stopColor={festive.berryDeep} />
        </RadialGradient>
        <LinearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={festive.ribbonLight} />
          <Stop offset="1" stopColor={festive.ribbonDeep} />
        </LinearGradient>
      </Defs>
      <G transform="translate(8 22)">
        {leaf(leafPath, -38, 0, 0)}
        {leaf(leafPath, 22, 0, 0)}
      </G>
      {/* berries */}
      {[
        [10, 22, 4.6],
        [16.5, 18.5, 4.2],
        [16, 26.5, 4.2],
      ].map(([cx, cy, r], i) => (
        <G key={i}>
          <Circle cx={cx} cy={cy} r={r} fill={`url(#${id}r)`} />
          <Circle cx={cx - r * 0.35} cy={cy - r * 0.4} r={r * 0.28} fill={festive.white} opacity={0.85} />
        </G>
      ))}
      {/* bow */}
      <Path d="M28 9 C20 1 12 3 14 9 C16 14 24 12 28 9 Z" fill={`url(#${id}b)`} />
      <Path d="M28 9 C36 1 44 3 42 9 C40 14 32 12 28 9 Z" fill={`url(#${id}b)`} />
      <Path d="M28 9 L24 18 M28 9 L33 18" stroke={festive.ribbonKnot} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={28} cy={9} r={3.4} fill={festive.ribbonKnot} />
      <Circle cx={27} cy={8} r={1.1} fill={festive.berryLight} />
    </Svg>
  );
}

/** A six armed snow crystal with a small branch on each arm. */
export function SnowCrystal({ size = 14, scheme }: { size?: number; scheme: FestiveScheme }) {
  const arm = (deg: number) => (
    <G key={deg} transform={`rotate(${deg} 12 12)`}>
      <Line x1={12} y1={12} x2={12} y2={2} />
      <Path d="M12 5.2 L9.4 3 M12 5.2 L14.6 3" fill="none" />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={11.5} fill={scheme.snowGlow} opacity={scheme.snowGlowOpacity * 0.18} />
      {/* edge first, wider, then the fill on top: a crystal that keeps its outline on a light screen */}
      <G stroke={scheme.snowEdge} strokeWidth={4.4} strokeLinecap="round" opacity={scheme.snowEdge === scheme.snow ? 0 : 1}>
        {[0, 60, 120, 180, 240, 300].map(arm)}
      </G>
      <G stroke={scheme.snow} strokeWidth={2.4} strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map(arm)}
      </G>
      <Circle cx={12} cy={12} r={2} fill={scheme.snow} />
    </Svg>
  );
}

/** A four pointed winter sparkle, with a thin darker edge so it also shows on light screens. */
export function Sparkle({ size = 14, scheme }: { size?: number; scheme: FestiveScheme }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path
        d="M10 0 C10.8 6 14 9.2 20 10 C14 10.8 10.8 14 10 20 C9.2 14 6 10.8 0 10 C6 9.2 9.2 6 10 0 Z"
        fill={scheme.sparkle}
        stroke={scheme.sparkleEdge}
        strokeWidth={0.9}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A soft snow drift for the very bottom edge, under the tab bar. */
export function SnowDrift({ width, height, scheme }: { width: number; height: number; scheme: FestiveScheme }) {
  const id = clean(useId());
  const top = height * 0.28;
  const step = width / 6;
  let d = `M0 ${height} L0 ${top + 4}`;
  for (let i = 0; i < 6; i++) {
    const x0 = i * step;
    const up = i % 2 === 0;
    d += ` Q${(x0 + step / 2).toFixed(1)} ${(up ? top - 6 : top + 8).toFixed(1)} ${(x0 + step).toFixed(1)} ${(top + 4).toFixed(1)}`;
  }
  d += ` L${width} ${height} Z`;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={scheme.driftTop} />
          <Stop offset="1" stopColor={scheme.driftBottom} />
        </LinearGradient>
      </Defs>
      <Path d={d} fill={`url(#${id}d)`} stroke={scheme.driftEdge} strokeWidth={scheme.driftEdgeWidth} strokeLinejoin="round" />
    </Svg>
  );
}
