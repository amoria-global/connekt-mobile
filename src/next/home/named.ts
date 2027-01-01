/** Small words keep their size inside a name: "Gusaba of Diane and Yves", "Fête de la Musique". */
const SMALL = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with', 'au', 'aux', 'de', 'des', 'du', 'en', 'et', 'la', 'le', 'les', 'à', 'ya', 'y', 'e', 'el', 'del', 'los', 'las', 'con', 'na']);

/** Names, places and titles begin with a capital, however they were typed. What somebody wrote in capitals stays. */
export const named = (s?: string | null): string =>
  (s ?? '').trim().replace(/\p{L}[\p{L}\p{M}'’]*/gu, (word, at: number, all: string) => (at > 0 && !/[.:,(-]\s*$/.test(all.slice(0, at)) && SMALL.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)));
