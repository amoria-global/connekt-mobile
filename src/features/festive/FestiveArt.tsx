import { useId } from 'react';
import { festive } from '@/theme/festive';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Vector festive art, lit like a small 3D render: every body has a gradient from a bright highlight to a deep shade,
 * a soft rim light and a contact shadow. Drawn with react-native-svg so it stays crisp at any density and ships in an
 * OTA update (no image files, no native module).
 */

/** A plush red-and-white Santa hat, tip curling to the right. Mirror it with `scaleX: -1` for the right hand corners. */
export function SantaHat({ size = 64 }: { size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={size} height={size * 0.9} viewBox="0 0 100 90">
      <Defs>
        <LinearGradient id={`${id}r`} x1="0.1" y1="0" x2="0.9" y2="1">
          <Stop offset="0" stopColor={festive.redLight} />
          <Stop offset="0.45" stopColor={festive.red} />
          <Stop offset="1" stopColor={festive.redDeep} />
        </LinearGradient>
        <LinearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={festive.white} />
          <Stop offset="1" stopColor={festive.furShade} />
        </LinearGradient>
        <RadialGradient id={`${id}p`} cx="0.35" cy="0.3" r="0.8">
          <Stop offset="0" stopColor={festive.white} />
          <Stop offset="1" stopColor={festive.pomShade} />
        </RadialGradient>
      </Defs>
      {/* contact shadow */}
      <Ellipse cx="50" cy="82" rx="42" ry="5" fill={festive.black} opacity={0.18} />
      {/* body */}
      <Path d="M12 66 C16 34 40 10 70 16 C86 20 94 34 92 48 C91 56 92 62 94 66 Z" fill={`url(#${id}r)`} />
      {/* rim light along the top edge */}
      <Path d="M20 52 C24 32 42 16 64 18" stroke={festive.redRim} strokeWidth="3" strokeLinecap="round" fill="none" opacity={0.55} />
      {/* fold shade */}
      <Path d="M58 22 C70 30 74 46 70 66 L94 66 C92 58 92 54 92 48 C92 34 84 22 70 16 Z" fill={festive.redShade} opacity={0.28} />
      {/* fur brim */}
      <Rect x="4" y="58" width="94" height="22" rx="11" fill={`url(#${id}f)`} />
      <Path d="M10 64 C30 60 70 60 92 64" stroke={festive.white} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity={0.9} />
      <Rect x="4" y="72" width="94" height="8" rx="4" fill={festive.furDeep} opacity={0.25} />
      {/* pom-pom */}
      <Circle cx="87" cy="50" r="10" fill={`url(#${id}p)`} />
      <Circle cx="83.5" cy="46.5" r="3" fill={festive.white} opacity={0.9} />
    </Svg>
  );
}

/** A pair of shiny gold bells tied with a small red ribbon bow. */
export function GoldBells({ size = 44 }: { size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bell = (cx: number, cy: number, r: number) => (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={`url(#${id}g)`} />
      <Circle cx={cx - r * 0.35} cy={cy - r * 0.38} r={r * 0.28} fill={festive.white} opacity={0.75} />
      {/* the slit and the clapper hole */}
      <Path d={`M${cx - r * 0.7} ${cy + r * 0.38} Q${cx} ${cy + r * 0.62} ${cx + r * 0.7} ${cy + r * 0.38}`} stroke={festive.goldLine} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <Circle cx={cx} cy={cy + r * 0.62} r={r * 0.16} fill={festive.goldHole} />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <RadialGradient id={`${id}g`} cx="0.35" cy="0.3" r="0.85">
          <Stop offset="0" stopColor={festive.goldLight} />
          <Stop offset="0.45" stopColor={festive.gold} />
          <Stop offset="1" stopColor={festive.goldDeep} />
        </RadialGradient>
        <LinearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={festive.ribbonLight} />
          <Stop offset="1" stopColor={festive.ribbonDeep} />
        </LinearGradient>
      </Defs>
      {/* strings */}
      <Path d="M24 12 L13 26 M24 12 L35 28" stroke={festive.goldString} strokeWidth="1.6" strokeLinecap="round" />
      {bell(13, 31, 9)}
      {bell(35, 33, 8)}
      {/* ribbon bow */}
      <Path d="M24 11 C16 3 8 5 10 11 C12 16 20 14 24 11 Z" fill={`url(#${id}b)`} />
      <Path d="M24 11 C32 3 40 5 38 11 C36 16 28 14 24 11 Z" fill={`url(#${id}b)`} />
      <Path d="M24 11 L19 21 M24 11 L29 21" stroke={festive.ribbonTail} strokeWidth="3" strokeLinecap="round" />
      <Circle cx="24" cy="11" r="3.6" fill={festive.red} />
      <Circle cx="23" cy="10" r="1.2" fill={festive.redRim} />
    </Svg>
  );
}

/** A four pointed winter sparkle. */
export function Sparkle({ size = 14, color = festive.white }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M10 0 C10.8 6 14 9.2 20 10 C14 10.8 10.8 14 10 20 C9.2 14 6 10.8 0 10 C6 9.2 9.2 6 10 0 Z" fill={color} />
    </Svg>
  );
}
