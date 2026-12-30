/**
 * The QR code the app shows: navy modules on white with the Connekyt logo icon in the middle (see brandedQr.ts for why it
 * still scans). One component for the event QR sheet, the live invite card and the wish invite tab.
 */
import { useMemo } from 'react';
import Svg, { Image as SvgImage, Path, Rect } from 'react-native-svg';
import { onFill } from '@/theme';
import { buildBrandedQr } from './brandedQr';
import { useQrLook, type QrLook } from './look';

const MARK = require('../../../assets/images/qr-mark.jpg');

/** With `eventId` it wears the look the host of that event chose; `look` shows one that is still being made. */
export function BrandedQr({ value, size, eventId, look: given, fg, bg = onFill, margin = 2, accessibilityLabel = 'QR code' }: { value: string; size: number | `${number}%`; eventId?: string; look?: QrLook; fg?: string; bg?: string; margin?: number; accessibilityLabel?: string }) {
  const asked = useQrLook(given ? undefined : eventId);
  const look = given ?? asked;
  const q = useMemo(() => buildBrandedQr(value, margin, look.shape), [value, margin, look.shape]);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${q.size} ${q.size}`} accessibilityLabel={accessibilityLabel}>
      <Rect width={q.size} height={q.size} fill={bg} />
      <Path d={q.path} fill={fg ?? look.colour} fillRule="evenodd" />
      <Rect x={q.badge.x} y={q.badge.y} width={q.badge.side} height={q.badge.side} rx={q.badge.side * 0.22} fill={bg} />
      <SvgImage href={look.logo ? { uri: look.logo } : MARK} x={q.mark.x} y={q.mark.y} width={q.mark.side} height={q.mark.side} preserveAspectRatio="xMidYMid meet" />
    </Svg>
  );
}
