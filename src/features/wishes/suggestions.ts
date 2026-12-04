/**
 * Ready-made lines for the card message. A tapped line fills the box when it is empty, or replaces another suggested
 * line; if the guest has typed their own words it is added after them, so nothing they wrote is thrown away. Same rule
 * as the web (lib/wishes/suggestions.ts).
 */
export const MAX_CARD_MESSAGE = 500;

export function applySuggestion(current: string, line: string, suggestions: string[]): string {
  const text = current.trim();
  if (!text || suggestions.includes(text)) return line;
  const joined = `${text} ${line}`;
  return joined.length <= MAX_CARD_MESSAGE ? joined : line;
}
