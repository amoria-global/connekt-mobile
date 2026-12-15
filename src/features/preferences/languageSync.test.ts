import { reconcileLanguage, serverLanguage } from './languageSync';

describe('language shared between web and app', () => {
  it('reads only a language the app offers', () => {
    expect(serverLanguage({ language: 'fr' })).toBe('fr');
    expect(serverLanguage({ language: 'rw' })).toBeUndefined();
    expect(serverLanguage({})).toBeUndefined();
    expect(serverLanguage(undefined)).toBeUndefined();
  });

  it('applies the server language when it differs, so the web choice follows the person', () => {
    expect(reconcileLanguage('en', 'fr')).toEqual({ apply: 'fr' });
  });

  it('saves the app language when the server has none', () => {
    expect(reconcileLanguage('es', undefined)).toEqual({ push: 'es' });
  });

  it('does nothing when they already agree', () => {
    expect(reconcileLanguage('en', 'en')).toEqual({});
  });
});
