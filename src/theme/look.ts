/**
 * The colours of the overhaul, by day and by night. The same values as the website (landing repo, app/styles/base.css) and the dashboards
 * (app/look/base.css): change them there first, then here.
 */
export const NIGHT = {
  dark: true,
  page: '#0b111d', pale: '#0f1829', card: '#162136', hollow: '#1c2942', float: 'rgba(18, 28, 46, 0.9)',
  ink: '#eef3fb', soft: '#b4c0d4', mute: '#97a5bc', rule: '#24324c', edge: '#435576',
  navy: '#9cc2ff', fill: '#2a63c4', pink: '#E00B84', pinkInk: '#ff8ac9', red: '#ff6079', good: '#5fd39a', wait: '#f3c46b',
  pen: ['#ff62b2', '#8fbcff'] as [string, string], dial: '#131d30', tick: '#5b6f93',
};
export type Look = typeof NIGHT;
export const DAY: Look = {
  dark: false,
  page: '#ffffff', pale: '#f7f9fc', card: '#ffffff', hollow: '#e8ecf2', float: 'rgba(255, 255, 255, 0.94)',
  ink: '#14181f', soft: '#414b5a', mute: '#5a6677', rule: '#d9e0ea', edge: '#bcc8d8',
  navy: '#083A85', fill: '#083A85', pink: '#E00B84', pinkInk: '#B8046A', red: '#D40029', good: '#0b6b43', wait: '#8a5300',
  pen: ['#F20C8F', '#083A85'], dial: '#eef2f8', tick: '#8fa0ba',
};
/** The same by day and by night: paper, light and things that lie in the dark. */
export const FIXED = {
  white: '#ffffff', black: '#05070c', paper: '#fdfcf8', paperInk: '#1b2230', paperSoft: '#5b6271', stamp: '#c40a74', onDark: '#eef3fb', onDarkSoft: '#c3cddd', live: '#D40029', owed: '#ffe39a', owedLine: '#c9a13a', ring: '#38c172',
  film: '#0a0c11', hole: '#e9ecf2', shade: 'rgba(5, 8, 16, 0.62)', veil: 'rgba(5, 8, 16, 0)', deep: 'rgba(5, 8, 16, 0.9)', glass: 'rgba(18, 26, 42, 0.62)', line: 'rgba(255, 255, 255, 0.24)', darkroom: '#7c1010',
  silver: ['#aab4c0', '#e9edf2', '#c3cbd5', '#f7f9fb', '#b4bdc9'] as const, gold: ['#c9942e', '#f6dc8f', '#dcae4c', '#fff1c2', '#d1a03c'] as const, diamond: ['#9fd4f2', '#e8e2ff', '#ffd9ee', '#d9f6ff', '#bcb4f5'] as const, metalInk: '#14181f',
  /** The card of the wallet, the brown edge of a film, and its picture that was never taken. */
  steel: ['#06306f', '#1a5bb5', '#083A85', '#12509f'] as const, celluloid: '#1a130d', frame: '#2b211a', scratch: '#6b5a4c', amber: '#f3b562', wood: ['#8a5f3c', '#5a3820', '#3a2414'] as const,
  /** Frames of oak and black wood, the card behind a photo, a leather album, and the rooms they hang in. */
  oak: ['#dcb98a', '#bf9159', '#cda470', '#a97b45'] as const, ebony: ['#3b3b40', '#1d1d1f', '#2a2a2e', '#101011'] as const, mat: '#faf7ef', corner: '#37312a', cornerEdge: '#6b6052', penInk: '#26334f', plaster: '#cfc8ba', leaf: '#1c1916', linen: '#b9aa90', leather: ['#6a3f22', '#4a2a14', '#35190a'] as const, foil: '#ecd08a',
  ribbon: ['#8e0f4e', '#e0287f'] as const,
};
/** The cloth of a photobook and the ink of its name, the same as on the website. */
export const CLOTHS: [cloth: string, ink: string][] = [['#1f3d6b', '#f3dca4'], ['#7a1f3d', '#f7d9c0'], ['#2f5446', '#eadfb8'], ['#b4552d', '#fff0dc'], ['#3a3350', '#e6c9f0'], ['#c9a25a', '#3a2408'], ['#8c2f6b', '#ffe3f2'], ['#27606b', '#e2f4ee']];
/** The sisal of an agaseke, one set of threads for each purpose of a gift, the same as on the website. */
export const SISAL: string[][] = [['#e9d8b2', '#d6166f', '#14306e'], ['#e9d8b2', '#0f8b94', '#5a22a8', '#f0b419'], ['#e9d8b2', '#2f8f3e', '#f0a41c', '#a8401f'], ['#e9d8b2', '#c8342b', '#1c4fa8', '#14181f']];
