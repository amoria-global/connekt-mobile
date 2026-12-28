/** The gifts as they look and are called here: the same pictures (Microsoft Fluent 3D, MIT) and rules as on the website. */
import { useLanguage } from '@/store/language';
import { giftLight } from '@/theme/gifts';

export type GiftKind = keyof typeof giftLight;
export const GIFT_ART: Record<GiftKind, number> = {
  FLOWER: require('../../../../assets/images/gifts/flower.webp'),
  HEART: require('../../../../assets/images/gifts/heart.webp'),
  APPLAUSE: require('../../../../assets/images/gifts/applause.webp'),
  ROSE: require('../../../../assets/images/gifts/rose.webp'),
  CONFETTI: require('../../../../assets/images/gifts/confetti.webp'),
  RING: require('../../../../assets/images/gifts/ring.webp'),
  CAKE: require('../../../../assets/images/gifts/cake.webp'),
  CAMERA: require('../../../../assets/images/gifts/camera.webp'),
  DIAMOND: require('../../../../assets/images/gifts/diamond.webp'),
  CROWN: require('../../../../assets/images/gifts/crown.webp'),
  ROCKET: require('../../../../assets/images/gifts/rocket.webp'),
  LION: require('../../../../assets/images/gifts/lion.webp'),
  UNICORN: require('../../../../assets/images/gifts/unicorn.webp'),
  FIREWORKS: require('../../../../assets/images/gifts/fireworks.webp'),
  GIFT: require('../../../../assets/images/gifts/gift.webp'),
};

/** A gift the catalogue may learn later has no picture here yet: it is shown as the wrapped one. */
export const kindOf = (code?: string | null): GiftKind => {
  const c = (code ?? '').toUpperCase();
  return c in giftLight ? (c as GiftKind) : 'GIFT';
};

type Lang = 'en' | 'fr' | 'es' | 'rw' | 'sw';
const NAMES: Record<GiftKind, Record<Lang, string>> = {
  FLOWER: { en: 'Flower', fr: 'Fleur', es: 'Flor', rw: 'Indabo', sw: 'Ua' },
  HEART: { en: 'Heart', fr: 'Cœur', es: 'Corazón', rw: 'Umutima', sw: 'Moyo' },
  APPLAUSE: { en: 'Applause', fr: 'Bravo', es: 'Aplauso', rw: 'Amashyi', sw: 'Makofi' },
  ROSE: { en: 'Rose', fr: 'Rose', es: 'Rosa', rw: 'Roza', sw: 'Waridi' },
  CONFETTI: { en: 'Confetti', fr: 'Confettis', es: 'Confeti', rw: 'Confetti', sw: 'Confetti' },
  RING: { en: 'Ring', fr: 'Bague', es: 'Anillo', rw: 'Impeta', sw: 'Pete' },
  CAKE: { en: 'Cake', fr: 'Gâteau', es: 'Tarta', rw: 'Keke', sw: 'Keki' },
  CAMERA: { en: 'Camera', fr: 'Appareil photo', es: 'Cámara', rw: 'Kamera', sw: 'Kamera' },
  DIAMOND: { en: 'Diamond', fr: 'Diamant', es: 'Diamante', rw: 'Diyama', sw: 'Almasi' },
  CROWN: { en: 'Crown', fr: 'Couronne', es: 'Corona', rw: 'Ikamba', sw: 'Taji' },
  ROCKET: { en: 'Rocket', fr: 'Fusée', es: 'Cohete', rw: 'Roketi', sw: 'Roketi' },
  LION: { en: 'Lion', fr: 'Lion', es: 'León', rw: 'Intare', sw: 'Simba' },
  UNICORN: { en: 'Unicorn', fr: 'Licorne', es: 'Unicornio', rw: 'Unicorn', sw: 'Unicorn' },
  FIREWORKS: { en: 'Fireworks', fr: 'Feu d’artifice', es: 'Fuegos artificiales', rw: 'Ibishashi', sw: 'Fataki' },
  GIFT: { en: 'Gift', fr: 'Cadeau', es: 'Regalo', rw: 'Impano', sw: 'Zawadi' },
};
const WORDS = {
  en: { sent: (g: string) => `sent ${g}`, you: 'You', top: 'Top givers', count: (n: number) => (n === 1 ? '1 gift' : `${n} gifts`), send: (g: string, p: string) => `Send ${g}, ${p}`, tap: 'Tap a gift to see its show', title: 'Send a gift' },
  fr: { sent: (g: string) => `a offert : ${g}`, you: 'Vous', top: 'Les plus généreux', count: (n: number) => (n === 1 ? '1 cadeau' : `${n} cadeaux`), send: (g: string, p: string) => `Offrir : ${g}, ${p}`, tap: 'Touchez un cadeau pour le voir jouer', title: 'Offrir un cadeau' },
  es: { sent: (g: string) => `envió: ${g}`, you: 'Tú', top: 'Los más generosos', count: (n: number) => (n === 1 ? '1 regalo' : `${n} regalos`), send: (g: string, p: string) => `Enviar: ${g}, ${p}`, tap: 'Toca un regalo para verlo en acción', title: 'Enviar un regalo' },
  rw: { sent: (g: string) => `yohereje: ${g}`, you: 'Wowe', top: 'Abatanze cyane', count: (n: number) => (n === 1 ? 'Impano 1' : `Impano ${n}`), send: (g: string, p: string) => `Ohereza: ${g}, ${p}`, tap: 'Kanda ku mpano urebe uko ikina', title: 'Ohereza impano' },
  sw: { sent: (g: string) => `ametuma: ${g}`, you: 'Wewe', top: 'Waliotoa zaidi', count: (n: number) => (n === 1 ? 'Zawadi 1' : `Zawadi ${n}`), send: (g: string, p: string) => `Tuma: ${g}, ${p}`, tap: 'Gusa zawadi uone onyesho lake', title: 'Tuma zawadi' },
};

/** The name in this language; a gift without a picture of its own keeps the name the server gave it. */
export function giftName(code: string | null | undefined, given: string | undefined, language: string): string {
  const kind = kindOf(code);
  if (kind === 'GIFT' && code && code !== 'GIFT') return given || NAMES.GIFT.en;
  return NAMES[kind][(language in WORDS ? language : 'en') as Lang];
}
export function useGiftWords() {
  const language = useLanguage((s) => s.language) as string;
  return { w: WORDS[(language in WORDS ? language : 'en') as Lang], language };
}

/** How much room a gift takes: small and middle ones play in the picture, big ones over the whole screen. */
export const giftSize = (g: { amountUsd: number; bigAnimation: boolean }): 'small' | 'middle' | 'big' => (g.bigAnimation || g.amountUsd >= 75 ? 'big' : g.amountUsd >= 10 ? 'middle' : 'small');

export interface Giver { name: string; gifts: number; total: number }
/** Who gave most. A sum is never shown, only the order. Whoever gave no name is left out. */
export function topGivers(all: { senderName: string; amountUsd: number }[], n = 3): Giver[] {
  const by = new Map<string, Giver>();
  for (const g of all) {
    const it = by.get(g.senderName) ?? { name: g.senderName, gifts: 0, total: 0 };
    it.gifts += 1;
    it.total += g.amountUsd;
    by.set(g.senderName, it);
  }
  return [...by.values()].filter((x) => !/^(a )?viewer$|^someone$/i.test(x.name)).sort((a, b) => b.total - a.total || b.gifts - a.gifts).slice(0, n);
}
