import type { LanguageCode } from '@/i18n/translations';

/** The languages the app offers today; Kinyarwanda and Swahili are paused, so a saved rw or sw is not applied. */
const OFFERED: readonly string[] = ['en', 'fr', 'es'];

/** The language saved on the server, if it is one the app offers. The web saves it under the key "language". */
export function serverLanguage(prefs: Record<string, string> | undefined): LanguageCode | undefined {
  const v = prefs?.language;
  return typeof v === 'string' && OFFERED.includes(v) ? (v as LanguageCode) : undefined;
}

/**
 * What to do once the server's language is known. The server wins on sign-in, so a language chosen on the web follows the
 * person to the app. With nothing saved yet, the app's own choice is saved so the web and any localised email match it.
 */
export function reconcileLanguage(
  local: LanguageCode,
  server: LanguageCode | undefined,
): { apply?: LanguageCode; push?: LanguageCode } {
  if (!server) return { push: local };
  if (server !== local) return { apply: server };
  return {};
}
