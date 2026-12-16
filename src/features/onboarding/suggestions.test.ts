import { parseSuggestions, setFor, workingAreaOptions, recentYears, type SuggestionsPayload } from './suggestions';

const mk = (n: string): SuggestionSet0 => ({
  about: [`${n} about`], projectTitles: [`${n} title`], projectDescriptions: [`${n} project`],
  experienceRoles: [`${n} role`], experienceDescriptions: [`${n} experience`],
});
type SuggestionSet0 = SuggestionsPayload['categories'][string];
const payload: SuggestionsPayload = {
  defaultKey: 'Default',
  categories: { Default: mk('Default'), Wedding: mk('Wedding'), Portrait: mk('Portrait') },
  experienceCompanies: ['My own studio'],
};

describe('parseSuggestions', () => {
  it('reads the inner data and the whole envelope', () => {
    expect(parseSuggestions(payload)?.categories.Wedding).toBeTruthy();
    expect(parseSuggestions({ action: 1, data: payload })?.categories.Wedding).toBeTruthy();
  });
  it('is null for anything else, so the fields fall back to typing', () => {
    expect(parseSuggestions(null)).toBeNull();
    expect(parseSuggestions({ data: [] })).toBeNull();
  });
});

describe('setFor', () => {
  it('uses the chosen specialty first and merges the others without repeats', () => {
    const s = setFor(payload, ['Wedding', 'Portrait', 'wedding']);
    expect(s.about).toEqual(['Wedding about', 'Portrait about']);
  });
  it('falls back to the default set for nothing chosen or an unknown name', () => {
    expect(setFor(payload, []).about).toEqual(['Default about']);
    expect(setFor(payload, ['Drone']).about).toEqual(['Default about']);
  });
  it('is empty when the server gave nothing', () => {
    expect(setFor(null, ['Wedding']).about).toEqual([]);
  });
});

describe('options', () => {
  it('builds working areas from the chosen city', () => {
    expect(workingAreaOptions('Kigali')[0]).toBe('Kigali and nearby areas');
    expect(workingAreaOptions('')).not.toContain('Only in ');
  });
  it('lists recent years, newest first', () => {
    expect(recentYears(2026, 3)).toEqual(['2026', '2025', '2024']);
  });
});
