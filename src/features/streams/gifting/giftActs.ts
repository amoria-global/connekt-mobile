/**
 * The shows of the gifts, the same as on the website, written for one clock on the UI thread. `planAct` decides once what will fly and
 * where; `poseAt` says at any moment where the picture of the gift stands. Seconds, and places measured from the top left corner.
 */
import { giftBits } from '@/theme/gifts';
import type { GiftKind } from './giftLooks';

export type BitShape = 'petal' | 'heart' | 'star' | 'paper' | 'dot' | 'photo';
/** One thing that flies. It starts at `at`, lives for `life`, and its way is a formula, so nothing is stored while it plays. */
export interface Bit { shape: BitShape; color: string; at: number; life: number; x: number; y: number; vx: number; vy: number; g: number; drag: number; sway: number; size: number; spin: number }
/** Rays that shoot out of a point: one drawing that grows, for fireworks and claps. */
export interface Burst { at: number; life: number; x: number; y: number; r: number; colors: readonly string[]; rays: number }
export interface Ring { at: number; x: number; y: number; r: number; color: string }
export interface Act { len: number; cx: number; cy: number; z: number; w: number; h: number; bits: Bit[]; bursts: Burst[]; rings: Ring[]; flashes: number[]; beams?: string; rainbow?: boolean }

export const ACT_SECONDS: Record<GiftKind, number> = { FLOWER: 2.8, HEART: 2.8, APPLAUSE: 2.6, ROSE: 3.2, CONFETTI: 3.2, RING: 3.2, CAKE: 3.2, CAMERA: 3.4, DIAMOND: 3.6, CROWN: 3.8, ROCKET: 5, LION: 4.6, UNICORN: 5, FIREWORKS: 5.4, GIFT: 2.8 };

function part(t: number, from: number, to: number) { 'worklet'; return Math.min(1, Math.max(0, (t - from) / (to - from))); }
function out(x: number) { 'worklet'; return 1 - (1 - x) ** 3; }
function back(x: number) { 'worklet'; return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; }
function bounce(x: number) { 'worklet'; return x < 0.36 ? 7.6 * x * x : x < 0.73 ? 7.6 * (x - 0.55) ** 2 + 0.75 : x < 0.91 ? 7.6 * (x - 0.82) ** 2 + 0.94 : 1; }
function kick(t: number, a: number, b: number, c: number, fast: number) { 'worklet'; let k = 0; for (const m of [a, b, c]) if (t > m) k += Math.max(0, 1 - (t - m) * fast); return k; }

export interface Pose { x: number; y: number; s: number; r: number; ry: number; o: number }
/** Where the picture stands, from its resting place in the middle. */
export function poseAt(kind: GiftKind, t: number, w: number, h: number, cy: number, z: number): Pose {
  'worklet';
  const len = kind === 'ROCKET' || kind === 'UNICORN' ? 5 : kind === 'FIREWORKS' ? 5.4 : kind === 'LION' ? 4.6 : kind === 'CROWN' ? 3.8 : kind === 'DIAMOND' ? 3.6 : kind === 'CAMERA' ? 3.4 : kind === 'ROSE' || kind === 'CONFETTI' || kind === 'RING' || kind === 'CAKE' ? 3.2 : kind === 'APPLAUSE' ? 2.6 : 2.8;
  const p: Pose = { x: 0, y: 0, s: back(part(t, 0, 0.5)) * (1 - 0.6 * part(t, len - 0.4, len)), r: 0, ry: 0, o: Math.min(1, t * 6) * (1 - part(t, len - 0.35, len)) };
  if (kind === 'FLOWER') p.r = (1 - out(part(t, 0, 1))) * -240 + Math.sin(t * 2) * 7;
  else if (kind === 'HEART') { const b = (t * 1.35) % 1, k = b < 0.12 ? b / 0.12 : b < 0.24 ? 1 - (b - 0.12) / 0.12 : b < 0.34 ? ((b - 0.24) / 0.1) * 0.6 : Math.max(0, 0.6 - (b - 0.34) * 3); p.s *= 0.92 + k * 0.22; }
  else if (kind === 'APPLAUSE') { p.s *= 0.94 + Math.abs(Math.sin(t * 11)) * 0.13; p.r = Math.sin(t * 11) * 9; }
  else if (kind === 'ROSE') { p.y = (1 - out(part(t, 0, 0.8))) * z * 1.2; p.s = 0.5 + 0.5 * out(part(t, 0, 0.8)); p.r = Math.sin(t * 2.1) * 8; }
  else if (kind === 'CONFETTI') { const k = kick(t, 0.4, 1.1, 1.8, 4); p.r = -8 - k * 22; p.x = -k * 16; p.y = k * 14; }
  else if (kind === 'RING') { p.ry = t * 210; p.y = Math.sin(t * 3) * 7; }
  else if (kind === 'CAKE') { p.y = -(1 - bounce(part(t, 0, 0.85))) * (cy + z); p.s = 1 - Math.max(0, 1 - Math.abs(t - 0.36) * 9) * 0.16; p.o = 1 - part(t, 2.85, 3.2); }
  else if (kind === 'CAMERA') { p.s *= 1 + kick(t, 0.7, 1.5, 2.3, 6) * 0.14; p.r = Math.sin(t * 2.4) * 4; }
  else if (kind === 'DIAMOND') { p.ry = Math.sin(t * 2.4) * 55; p.y = Math.sin(t * 2) * 8; }
  else if (kind === 'CROWN') { p.y = -(1 - bounce(part(t, 0, 1))) * (cy + z); p.s = 1; p.r = (1 - part(t, 0, 1)) * 16 + Math.sin(t * 2) * 2; p.o = 1 - part(t, 3.45, 3.8); }
  else if (kind === 'ROCKET') { const stay = h - z * 0.62 - cy; p.x = t < 1.3 ? Math.sin(t * 70) * 3 * part(t, 0.3, 1.1) : 0; p.y = (1 - out(part(t, 0, 0.6))) * z + stay - part(t, 1.1, 2.3) ** 2.6 * (h + z * 1.4); p.s = 1; p.r = -45; p.o = t > 2.4 ? 0 : 1; }
  else if (kind === 'LION') { const roar = t > 1 && t < 2.6 ? 1 : 0; p.s *= 0.72 + 0.44 * back(part(t, 0.85, 1.15)) + roar * Math.sin(t * 46) * 0.025; p.r = roar * Math.sin(t * 40) * 1.6; }
  else if (kind === 'UNICORN') { p.x = (0.5 - part(t, 0.1, 3.7)) * (w + z * 2.2); p.y = -Math.abs(Math.sin(t * 5.6)) * z * 0.42; p.s = 1; p.r = Math.sin(t * 11.2) * 6; p.o = t < 3.75 ? 1 : 0; }
  else if (kind === 'FIREWORKS') { p.y = (1 - out(part(t, 0, 0.8))) * (h - cy + z); p.s = 1 - 0.5 * part(t, 0.7, 0.95); p.o = 1 - part(t, 0.75, 0.95); }
  else { p.r = t < 0.9 ? Math.sin(t * 38) * 7 * part(t, 0.2, 0.8) : 0; p.s *= 1 + Math.max(0, 1 - Math.abs(t - 0.98) * 7) * 0.24; }
  return p;
}
/** How far the whole picture trembles. */
export function shakeAt(kind: GiftKind, t: number): number {
  'worklet';
  const far = kind === 'LION' ? (t > 1 && t < 2.5 ? 11 * (1 - part(t, 1.7, 2.5)) : 0) : kind === 'ROCKET' ? (t > 0.4 && t < 2 ? 3 + 6 * part(t, 0.6, 1.5) : 0) : kind === 'CROWN' ? (t > 0.37 ? 7 * (1 - part(t, 0.37, 0.75)) : 0) : 0;
  return far * Math.sin(t * 95);
}

/** The most that fly at once: enough to feel full, few enough for a small phone. */
const MOST = 64;
export function planAct(kind: GiftKind, w: number, h: number, z: number, few = false): Act {
  const cx = w / 2, cy = h * 0.47, any = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], span = (a: number, b: number) => a + Math.random() * (b - a), k = few ? 0.6 : 1;
  const act: Act = { len: ACT_SECONDS[kind], cx, cy, z, w, h, bits: [], bursts: [], rings: [], flashes: [] };
  const add = (shape: BitShape, at: number, x: number, y: number, vx: number, vy: number, color: string, more: Partial<Bit> = {}) => { act.bits.push({ shape, color, at, x, y, vx, vy, g: 0, drag: 0.01, sway: 0, life: 1.6, size: 10, spin: span(-180, 180), ...more }); };
  const many = (n: number, fn: (i: number, share: number) => void) => { const m = Math.round(n * k); for (let i = 0; i < m; i++) fn(i, i / m); };
  const rain = (n: number, from: number, to: number, shape: BitShape, colors: readonly string[], size: number) => many(n, (_, q) => add(shape, from + q * (to - from), Math.random() * w, -20, span(-14, 14), Math.max(90, h / 3.2) * span(0.8, 1.3), any(colors), { size: size * span(0.7, 1.3), life: 3.4, sway: span(12, 34) }));
  const spray = (n: number, at: number, shape: BitShape, x: number, y: number, speed: number, colors: readonly string[], more: Partial<Bit> = {}) => many(n, () => { const a = Math.random() * Math.PI * 2, v = speed * span(0.35, 1); add(shape, at, x, y, Math.cos(a) * v, Math.sin(a) * v, any(colors), more); });
  const glints = (n: number, from: number, to: number, colors: readonly string[]) => many(n, (_, q) => { const a = Math.random() * Math.PI * 2, d = z * span(0.38, 0.95); add('star', from + q * (to - from), cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, 0, -14, any(colors), { size: span(9, 22), life: 0.75, spin: 60 }); });
  const burst = (at: number, x: number, y: number, r: number, colors: readonly string[] = any(giftBits.bursts), rays = 20, life = 1.2) => act.bursts.push({ at, x, y, r, colors, rays, life });
  const ring = (at: number, r: number, color: string, y = cy) => act.rings.push({ at, x: cx, y, r, color });
  const pop = Math.min(1.2, h / 420 + 0.35);

  if (kind === 'FLOWER') { rain(26, 0.1, 2, 'petal', giftBits.pink, 13); spray(12, 0.35, 'petal', cx, cy, 190, giftBits.pink, { drag: 1.6, g: 60, size: 12 }); }
  else if (kind === 'HEART') [0.2, 0.94, 1.68].forEach((m) => { ring(m, z * 1.2, giftBits.hearts[1]); many(9, () => add('heart', m, cx + span(-z, z) * 0.4, cy, span(-90, 90), span(-230, -90) * pop, any(giftBits.hearts), { size: span(14, 30), life: 1.6, drag: 0.7, sway: 14, spin: span(-20, 20) })); });
  else if (kind === 'APPLAUSE') { [0.28, 0.85, 1.42, 1.99].forEach((m) => burst(m, cx, cy - z * 0.25, z * 0.95, giftBits.gold, 14, 0.5)); spray(14, 0.3, 'star', cx, cy, 200, giftBits.gold, { drag: 1.5, size: 14 }); }
  else if (kind === 'ROSE') { rain(30, 0.5, 2.4, 'petal', giftBits.red, 15); spray(12, 0.75, 'star', cx, cy, 170, giftBits.pink, { drag: 1.5, size: 12, life: 1 }); }
  else if (kind === 'CONFETTI') [0.4, 1.1, 1.8].forEach((m, i) => many(21, () => { const a = span(-1.35, -0.35), v = span(260, 720) * pop; add('paper', m, cx + z * 0.28, cy - z * 0.28, Math.cos(a) * v * (i === 1 ? -0.8 : 1), Math.sin(a) * v, any(giftBits.party), { g: 520, drag: 1.1, life: 2.3, size: span(9, 15), spin: span(-600, 600) }); }));
  else if (kind === 'RING') { act.beams = giftBits.ice[1]; glints(34, 0.4, 2.6, giftBits.ice); [0.6, 1.7].forEach((m) => add('star', m, cx, cy - z * 0.34, 0, 0, giftBits.white, { size: z * 0.8, life: 0.6, spin: 80 })); }
  else if (kind === 'CAKE') { spray(30, 0.34, 'paper', cx, cy + z * 0.4, 420 * pop, giftBits.party, { g: 460, drag: 1.2, life: 2, size: 12, spin: 500 }); many(28, (_, q) => add('dot', 0.8 + q * 1.9, cx + any([-0.28, 0, 0.24]) * z, cy - z * 0.5, span(-24, 24), span(-150, -70), any(giftBits.gold), { size: span(5, 10), life: 0.9, g: 40 })); }
  else if (kind === 'CAMERA') { act.flashes = [0.7, 1.5, 2.3]; act.flashes.forEach((m) => { add('star', m, cx, cy, 0, 0, giftBits.white, { size: z * 1.7, life: 0.35, spin: 0 }); for (let i = 0; i < 3; i++) add('photo', m, cx, cy, span(-260, 260), span(-330, -150) * pop, any(giftBits.photo), { g: 420, drag: 0.6, size: z * 0.26, life: 2, spin: span(-140, 140) }); }); }
  else if (kind === 'DIAMOND') { act.beams = giftBits.ice[1]; ring(0.45, z * 1.9, giftBits.ice[1]); burst(0.45, cx, cy, z * 1.5, giftBits.ice, 22, 0.8); glints(42, 0.3, 2.9, giftBits.ice); }
  else if (kind === 'CROWN') { act.beams = giftBits.gold[0]; ring(0.37, z * 1.8, giftBits.gold[0], cy + z * 0.3); spray(20, 0.37, 'dot', cx, cy + z * 0.35, 420 * pop, giftBits.gold, { g: 300, drag: 1.2, size: 8, life: 1.4 }); rain(34, 0.7, 2.6, 'star', giftBits.gold, 15); }
  else if (kind === 'ROCKET') {
    many(40, (_, q) => { const at = 0.35 + q * 1.9, p = poseAt('ROCKET', at, w, h, cy, z), smoke = Math.random() < 0.35; add('dot', at, cx + span(-10, 10), cy + p.y + z * 0.5, span(-60, 60) * (smoke ? 2 : 1), span(90, 260), any(smoke ? giftBits.smoke : giftBits.fire), { size: smoke ? span(24, 44) : span(12, 26), life: smoke ? 1.1 : span(0.35, 0.7), drag: 1 }); });
    act.flashes = [2.45]; ring(2.45, Math.max(w, h) * 0.6, giftBits.white, h * 0.24); burst(2.45, cx, h * 0.24, Math.max(w, h) * 0.36, giftBits.party, 30, 1.6); spray(24, 2.45, 'star', cx, h * 0.24, 480 * pop, giftBits.party, { drag: 1.3, g: 130, life: 2.2, size: 22 }); [2.85, 3.25, 3.65].forEach((m) => burst(m, w * span(0.2, 0.8), h * span(0.14, 0.42), w * 0.32));
  } else if (kind === 'LION') { act.beams = giftBits.gold[1]; for (let i = 0; i < 6; i++) ring(1 + i * 0.24, Math.max(w, h) * 0.6, giftBits.gold[i % 2 ? 2 : 1], cy + z * 0.15); burst(1, cx, cy, Math.max(w, h) * 0.42, giftBits.fire, 32, 1.1); burst(1.45, cx, cy, Math.max(w, h) * 0.36, giftBits.gold, 26, 1.1); rain(36, 1.2, 3, 'dot', giftBits.gold, 8); }
  else if (kind === 'UNICORN') { act.rainbow = true; many(44, (_, q) => { const at = 0.1 + q * 3.5, p = poseAt('UNICORN', at, w, h, cy, z); add('star', at, cx + p.x + z * 0.35, cy + p.y + span(-z, z) * 0.4, span(20, 110), span(-50, 50), any([...giftBits.ice, giftBits.pink[0], giftBits.gold[2]]), { size: span(12, 28), life: 1.3, drag: 1, spin: 60 }); }); }
  else if (kind === 'FIREWORKS') { act.flashes = [0.85]; burst(0.85, cx, cy, w * 0.5, undefined, 32, 1.5); for (let i = 0, m = 1.2; m < 4.3; m += 0.34, i++) burst(m, w * (i % 3 === 0 ? span(0.14, 0.36) : i % 3 === 1 ? span(0.64, 0.86) : span(0.36, 0.64)), h * span(0.12, 0.52), w * span(0.24, 0.38), undefined, 24, 1.4); rain(18, 1.4, 3, 'star', giftBits.gold, 12); }
  else { ring(0.95, z * 1.5, giftBits.gold[0]); spray(34, 0.95, 'paper', cx, cy - z * 0.2, 480 * pop, giftBits.party, { g: 460, drag: 1.2, life: 1.8, size: 13, spin: 500 }); spray(12, 0.95, 'star', cx, cy, 300 * pop, giftBits.gold, { drag: 1.5, life: 1.1, size: 18 }); }
  act.bits = act.bits.slice(0, MOST);
  return act;
}
