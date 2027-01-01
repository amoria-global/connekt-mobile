/**
 * The new look for every stylesheet of the app at once: the colours of look.ts under the names the screens already use, and the narrow letters of
 * the website in place of Inter and Space Grotesk. It works only behind the switch (src/next/shell/flag.ts). A page that has been drawn anew
 * does not need it; a page whose turn has not come yet is at least in the right colours and letters.
 */
import { compactStyles } from './density';
import { DAY, NIGHT, type Look } from './look';
import type { ColorSchemeName, Gradients, Palette } from './palettes';
import { shadows } from './shadows';

const over = (l: Look, a: number) => (l.dark ? `rgba(156, 194, 255, ${a})` : `rgba(8, 58, 133, ${a})`);
const from = (l: Look): Palette => ({
  primary: l.fill, primaryDark: l.fill, primaryLight: l.navy, accent: l.pink, accentLight: l.pinkInk, link: l.navy,
  background: l.page, surface: l.card, card: l.card, surfaceMuted: l.hollow, elevated: l.card, glassTop: l.card, glassBottom: l.card, glassSolid: l.card, well: l.dark ? l.card : l.pale,
  text: l.ink, textSoft: l.soft, textMuted: l.mute, textOnPrimary: '#FFFFFF', border: l.edge, borderSoft: l.rule, stroke: l.rule,
  tint: over(l, l.dark ? 0.12 : 0.07), tintAccent: l.dark ? 'rgba(255, 138, 201, 0.13)' : 'rgba(224, 11, 132, 0.07)', scrim: 'rgba(5, 8, 16, 0.62)', shadow: '#000000',
  success: l.good, successBg: l.dark ? '#0f2c24' : '#e9f6ef', warning: l.wait, warningBg: l.dark ? '#2d2413' : '#fff6df', error: l.red, errorBg: l.dark ? '#331621' : '#fdecef', info: l.navy, infoBg: l.dark ? '#152a4d' : '#eaf1fc',
  warningSoft: l.dark ? '#3a2e16' : '#ffeec2', warningLine: l.dark ? '#5d4a22' : '#efcf83', errorSoft: l.dark ? '#421b28' : '#fbd9df', errorLine: l.dark ? '#6d2c3e' : '#f0aab6',
  active: l.good, activeBg: l.dark ? '#0f2c24' : '#e9f6ef', live: '#D40029', liveHot: '#E8103A', liveDeep: '#B00022', liveText: l.red, liveSurface: l.dark ? '#331621' : '#fdecef', liveSurfaceEnd: l.card, liveGlow: 'rgba(212, 0, 41, 0.35)',
  pending: l.wait, pendingBg: l.dark ? '#2d2413' : '#fff6df', dangerFill: '#D40029',
});
export const nextPalettes: Record<ColorSchemeName, Palette> = { dark: from(NIGHT), light: from(DAY) };

const flat = (c: string) => [c, c, c] as const;
/** Pink is the one main thing on a page, blue is a deed. No glow and no gradient on either. */
export const nextGradients = (scheme: ColorSchemeName): Gradients => {
  const l = scheme === 'dark' ? NIGHT : DAY;
  return { brand: ['#06306f', '#1a5bb5', '#083A85'], accent: [l.pink, l.pink], wash: [over(l, 0.1), over(l, 0.05)], heroBlue: ['#083A85', '#12509f'], heroViolet: ['#06306f', '#12509f'], raisedPrimary: flat(l.pink), raisedAccent: flat(l.pink), ring: ['#F20C8F', l.navy] } as unknown as Gradients;
};

const BOLD = 'PragatiNarrow_700Bold', TEXT = 'PragatiNarrow_400Regular';
const isBold = (family: unknown, weight: unknown) => /Bold|SpaceGrotesk|Medium/.test(String(family ?? '')) || ['500', '600', '700', '800', '900', 'bold'].includes(String(weight ?? ''));
/** The narrow letters are smaller to the eye, so they stand about a fifth larger. */
export const nextFont = (f: number): number => (f <= 15.5 ? f + 3 : Math.round(f * 1.2));
const QUIET = new Set<unknown>([shadows.glass, shadows.glassLight, shadows.inset, shadows.insetLight, shadows.highlight]);

export function nextStyles(styles: Record<string, unknown>, compact: boolean, c?: Palette): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(compact ? compactStyles(styles) : styles)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { out[key] = raw; continue; }
    const st = { ...(raw as Record<string, unknown>) };
    if (st.fontFamily !== undefined || st.fontSize !== undefined || st.fontWeight !== undefined) {
      if (st.fontFamily === undefined || /Inter|SpaceGrotesk|Pragati/.test(String(st.fontFamily))) st.fontFamily = isBold(st.fontFamily, st.fontWeight) ? BOLD : TEXT;
      delete st.fontWeight; delete st.letterSpacing;
      if (st.textTransform === 'uppercase') delete st.textTransform;
      if (typeof st.fontSize === 'number') { const f = st.fontSize, n = nextFont(f); st.fontSize = n; if (typeof st.lineHeight === 'number') st.lineHeight = Math.max(Math.round(n * 1.16), Math.round((st.lineHeight * n) / f)); }
    }
    // The blue that fills a button is too deep to read as a word at night.
    if (c && st.color === c.primary) st.color = c.link;
    if (QUIET.has(st.boxShadow)) delete st.boxShadow;
    out[key] = st;
  }
  return out;
}
