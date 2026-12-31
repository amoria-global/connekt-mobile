/**
 * What the messages of guests are called. At a wedding they are wishes, at every other event they are moments (owner decision of
 * 2026-12-30). The server follows the same rule (WishWords.java); the same list of cases stands in the tests of all four repos.
 */
export interface Named { title?: string | null; tags?: string | string[] | null; category?: string | null }

const WEDDING = ['wedding', 'marriage', 'gusaba'], FAREWELL = ['burial', 'funeral', 'memorial', 'condolence', 'vigil', 'farewell to'];

export function isWedding(e: Named): boolean {
  const said = `${e.title ?? ''} ${Array.isArray(e.tags) ? e.tags.join(' ') : e.tags ?? ''}`.toLowerCase(), kind = (e.category ?? '').toLowerCase();
  if (FAREWELL.some((w) => said.includes(w))) return false;
  return WEDDING.some((w) => said.includes(w) || kind.includes(w));
}

/**
 * How the place where guests write looks (owner's word of 2026-12-31: flowers and hearts are for weddings). `love` has them, `light` is clean
 * and stands in the colours of the event's own picture, `calm` is the same without anything that celebrates, for a farewell. Same rule as on
 * the website and in the server's choice of cards.
 */
export type Look = 'love' | 'light' | 'calm';
export function lookOf(e?: Named | null): Look {
  if (!e || isWedding(e) || /anniversary/i.test(e.category ?? '')) return 'love';
  const said = `${e.title ?? ''} ${Array.isArray(e.tags) ? e.tags.join(' ') : e.tags ?? ''}`.toLowerCase();
  return FAREWELL.some((w) => said.includes(w)) ? 'calm' : 'light';
}

/** Reads those three from an event as the server sends it. */
export const nameOf = (e: { title?: string | null; eventTags?: string | string[] | null; eventCategory?: { name?: string | null } | string | null }): Named => ({ title: e.title, tags: e.eventTags, category: typeof e.eventCategory === 'string' ? e.eventCategory : e.eventCategory?.name });

/** Sentences that need more than another word. */
const WHOLE: Record<string, string> = {
  "Some of the people you love can't be here. Invite them to send a wish or memory, and they'll share this moment with you from wherever they are.": "Some of the people you love can't be here. Invite them to share a moment or a memory, and they'll be part of this day from wherever they are.",
  'Certaines personnes que vous aimez ne peuvent pas être là. Invitez-les à envoyer un vœu ou un souvenir : elles partageront ce moment avec vous, où qu’elles soient.': 'Certaines personnes que vous aimez ne peuvent pas être là. Invitez-les à partager un moment ou un souvenir : elles vivront cette journée avec vous, où qu’elles soient.',
  'Algunas personas que quieres no pueden estar aquí. Invítalas a enviar un deseo o un recuerdo y compartirán este momento contigo desde donde estén.': 'Algunas personas que quieres no pueden estar aquí. Invítalas a compartir un momento o un recuerdo y vivirán este día contigo desde donde estén.',
  'Allow viewers to invite friends and family to send message and video wishes?': 'Allow viewers to invite friends and family to share their moments, in words or on video?',
  'Share the link so guests can send you wishes.': 'Share the link so guests can share their moments with you.',
  'Send wish': 'Share it',
  'Send Wish Card': 'Send card',
  'Text wish': 'A few words',
  'Write a wish': 'Write a message',
  'Écrire un vœu': 'Écrire un message',
  'Escribir un deseo': 'Escribir un mensaje',
};

/** A text about wishes, for an event that is no wedding. In all three languages the two words have the same gender, so the sentence stays right. */
export function asMoments(text: string): string {
  if (WHOLE[text]) return WHOLE[text];
  const big = (from: string, to: string) => (from[0] === from[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to);
  return text
    // one sends a wish, but one shares a moment
    .replace(/\b(send)(ing)?(?= (?:(?:a|an|your|their|my|another) )?(?:video |text )?wish(?:es)?\b(?! card))/gi, (_, v: string, ing?: string) => big(v, ing ? 'sharing' : 'share'))
    .replace(/\bwish(es)?\b/gi, (w, many?: string) => big(w, many ? 'moments' : 'moment'))
    .replace(/\b(envo)(yer|yez|ient|ie)(?= (?:un|votre|leur|vos|leurs|des) vœux?)/gi, (_, v: string, end: string) => big(v, 'partag') + ({ yer: 'er', yez: 'ez', ient: 'ent', ie: 'e' } as Record<string, string>)[end.toLowerCase()])
    .replace(/vœux?/gi, (w) => big(w, w.toLowerCase().endsWith('x') ? 'moments' : 'moment'))
    .replace(/\b(env)(iar|ía|ían|íe|íen)(?= (?:un |tu |su |sus |tus )?deseos?(?!\p{L}))/giu, (_, v: string, end: string) => big(v, 'compart') + ({ iar: 'ir', ía: 'e', ían: 'en', íe: 'a', íen: 'an' } as Record<string, string>)[end.toLowerCase()])
    // (written without a look back: iPhones before 16.4 cannot read a page with one)
    .replace(/(^|[^\p{L}])(deseo)(s)?(?!\p{L})/giu, (_, before: string, w: string, many?: string) => before + big(w, many ? 'momentos' : 'momento'));
}

/** For one event, outside of a component: sayFor(event)('Wishes'). */
export const sayFor = (e?: Named | null) => (text: string) => (!e || isWedding(e) ? text : asMoments(text));

/** The same for a whole table of words, the ones made by functions included. */
export function allAsMoments<T>(words: T): T {
  if (typeof words === 'string') return asMoments(words) as T;
  if (typeof words === 'function') return ((...a: unknown[]) => { const said = (words as (...x: unknown[]) => unknown)(...a.map((x) => (typeof x === 'string' ? KEEP(x) : x))); return typeof said === 'string' ? back(asMoments(said)) : said; }) as T;
  if (Array.isArray(words)) return words.map(allAsMoments) as T;
  if (words && typeof words === 'object') return Object.fromEntries(Object.entries(words).map(([k, v]) => [k, allAsMoments(v)])) as T;
  return words;
}
// What people wrote themselves, such as the title "Best wishes, Grandma", is never touched: it goes through as a mark and comes back.
const kept: string[] = [];
const KEEP = (x: string) => { let i = kept.indexOf(x); if (i < 0) { if (kept.length > 60) kept.length = 0; i = kept.push(x) - 1; } return `\u0001${i}\u0001`; };
const back = (x: string) => x.replace(/\u0001(\d+)\u0001/g, (_, i: string) => kept[+i] ?? '');
