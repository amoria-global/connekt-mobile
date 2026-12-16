/**
 * Suggested wording for the photographer profile wizard.
 *
 * The lines come from GET /api/remote/photographer-categories/suggestions, one
 * source for web and mobile. The wizard picks the set for the specialties the
 * photographer selected, so they tap a line instead of writing one.
 * The web carries an identical copy (lib/photographer/suggestions.ts); keep them in step.
 */

export interface SuggestionSet {
  about: string[];
  projectTitles: string[];
  projectDescriptions: string[];
  experienceRoles: string[];
  experienceDescriptions: string[];
}

export interface SuggestionsPayload {
  defaultKey: string;
  categories: Record<string, SuggestionSet>;
  experienceCompanies: string[];
}

export const EMPTY_SET: SuggestionSet = {
  about: [], projectTitles: [], projectDescriptions: [], experienceRoles: [], experienceDescriptions: [],
};

/** Reads the envelope whether the client hands over `data` or the whole body. */
export function parseSuggestions(raw: unknown): SuggestionsPayload | null {
  const r = raw as { categories?: unknown; data?: unknown } | null | undefined;
  const body = (r && r.categories ? r : (r?.data as typeof r)) as Partial<SuggestionsPayload> | undefined;
  if (!body || typeof body.categories !== 'object' || body.categories === null) return null;
  return {
    defaultKey: typeof body.defaultKey === 'string' ? body.defaultKey : 'Default',
    categories: body.categories as Record<string, SuggestionSet>,
    experienceCompanies: Array.isArray(body.experienceCompanies) ? body.experienceCompanies : [],
  };
}

const FIELDS: (keyof SuggestionSet)[] = [
  'about', 'projectTitles', 'projectDescriptions', 'experienceRoles', 'experienceDescriptions',
];

/**
 * The lines for the chosen specialties: the first chosen one leads, the others
 * follow, repeats removed. With nothing chosen, or a name the server does not
 * know, the default set is used.
 */
export function setFor(payload: SuggestionsPayload | null, chosenNames: string[]): SuggestionSet {
  if (!payload) return EMPTY_SET;
  const lookup = new Map(Object.entries(payload.categories).map(([k, v]) => [k.toLowerCase(), v]));
  const sets = chosenNames.map(n => lookup.get(n.toLowerCase())).filter((s): s is SuggestionSet => !!s);
  if (sets.length === 0) sets.push(lookup.get(payload.defaultKey.toLowerCase()) ?? EMPTY_SET);
  const out: SuggestionSet = { about: [], projectTitles: [], projectDescriptions: [], experienceRoles: [], experienceDescriptions: [] };
  for (const f of FIELDS) {
    const seen = new Set<string>();
    for (const s of sets) for (const line of s[f] ?? []) if (!seen.has(line)) { seen.add(line); out[f].push(line); }
  }
  return out;
}

/** Where a photographer works, built from the city they chose. */
export function workingAreaOptions(city: string): string[] {
  const c = city.trim();
  return [
    ...(c ? [`${c} and nearby areas`, `Only in ${c}`] : []),
    'Across Rwanda',
    'Across East Africa',
    'I travel anywhere',
  ];
}

/** The latest years first, for the sample project. */
export function recentYears(now = new Date().getFullYear(), count = 12): string[] {
  return Array.from({ length: count }, (_, i) => String(now - i));
}
