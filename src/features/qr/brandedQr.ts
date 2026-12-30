/**
 * Every QR code the app draws is made here: navy modules on white with the Connekyt logo icon in the middle. The same
 * maths runs on the web (lib/qr/brandedQr.ts) and in the backend (QrLogo), so a code looks the same everywhere.
 *
 * It still scans because of three rules, which the tests pin and decode with a real reader:
 *   1. Error correction is always H (a third of the code can be lost).
 *   2. The white badge behind the logo covers about 21% of the code's width, under 6% of its modules. Nothing outside the
 *      badge is touched, so the corner finder patterns and the timing lines stay whole.
 *   3. The code keeps a white margin (the quiet zone) around it.
 */
import QRCode from 'qrcode';

export const NAVY_RGB: [number, number, number] = [8, 58, 133];
/** The badge's share of the code's width; the mark fills most of it. */
export const BADGE_SHARE = 0.21;
export const MARK_FILL = 0.84;

/** How a host's codes look (look.ts asks the server). The same three shapes as on the website. */
export type QrShape = 'SQUARE' | 'SOFT' | 'DOTS';

export type BrandedQr = {
  /** Modules per side (no margin). */
  n: number;
  /** Side of the drawing in module units, margin included. */
  size: number;
  /** Row-major dark modules, the badge area already cleared. */
  dark: boolean[];
  /** SVG path of the dark modules. */
  path: string;
  /** The badge square and the mark inside it, in module units (margin included). */
  badge: { x: number; y: number; side: number };
  mark: { x: number; y: number; side: number };
  /** Modules covered by the badge as a share of all modules. */
  covered: number;
};

const inFinder = (r: number, c: number, n: number) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
const box = (x: number, y: number, side: number, r: number) => `M${x + r} ${y}h${side - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${side - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${side - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${side - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
/** One corner mark, whole and with round corners: a reader looks for these three first. */
const finder = (x: number, y: number) => box(x, y, 7, 2) + box(x + 1, y + 1, 5, 1.3) + box(x + 2, y + 2, 3, 0.9);

/** The small squares a longer code has besides its corners, as [row, column] of their middle. They help a reader find the grid, so they stay whole too: drawn as dots only 64 % of test readings worked, whole all of them. */
export function helpers(n: number): [number, number][] {
  const v = (n - 17) / 4;
  if (v < 2) return [];
  const count = Math.floor(v / 7) + 2, step = n === 145 ? 26 : Math.ceil((n - 13) / (2 * count - 2)) * 2;
  const at = [6, ...Array.from({ length: count - 1 }, (_, i) => n - 7 - step * (count - 2 - i))];
  return at.flatMap((r) => at.map((c): [number, number] => [r, c])).filter(([r, c]) => !inFinder(r, c, n));
}
const helper = (x: number, y: number) => box(x, y, 5, 1.2) + box(x + 1, y + 1, 3, 0.7) + box(x + 2, y + 2, 1, 0.3);

/** The path is filled with the even-odd rule, which makes the rings of the round corner marks. */
export function buildBrandedQr(value: string, margin = 2, shape: QrShape = 'SQUARE'): BrandedQr {
  const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size;
  let side = Math.max(5, Math.round(n * BADGE_SHARE));
  if ((n - side) % 2 !== 0) side += 1; // centred on the module grid
  const start = (n - side) / 2;
  const end = start + side - 1;
  const dark: boolean[] = new Array(n * n);
  let path = '';
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      const on = (cc: number) => qr.modules.data[r * n + cc] === 1 && !(r >= start && r <= end && cc >= start && cc <= end);
      if (on(c)) {
        const from = c;
        while (c < n && on(c)) {
          dark[r * n + c] = true;
          c++;
        }
        path += `M${from + margin} ${r + margin}h${c - from}v1h-${c - from}z`;
      } else {
        dark[r * n + c] = false;
        c++;
      }
    }
  }
  if (shape !== 'SQUARE') {
    path = finder(margin, margin) + finder(n - 7 + margin, margin) + finder(margin, n - 7 + margin);
    const whole = helpers(n).filter(([r, c]) => r + 2 < start || r - 2 > end || c + 2 < start || c - 2 > end); // the badge covers the others
    for (const [r, c] of whole) path += helper(c - 2 + margin, r - 2 + margin);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!dark[r * n + c] || inFinder(r, c, n) || whole.some(([y, x]) => Math.abs(y - r) <= 2 && Math.abs(x - c) <= 2)) continue;
      path += shape === 'DOTS' ? `M${c + margin + 0.04} ${r + margin + 0.5}a.46 .46 0 1 0 .92 0a.46 .46 0 1 0 -.92 0z` : box(c + margin, r + margin, 1, 0.3);
    }
  }
  const markSide = side * MARK_FILL;
  const markOff = start + (side - markSide) / 2;
  return {
    n,
    size: n + margin * 2,
    dark,
    path,
    badge: { x: start + margin, y: start + margin, side },
    mark: { x: markOff + margin, y: markOff + margin, side: markSide },
    covered: (side * side) / (n * n),
  };
}
