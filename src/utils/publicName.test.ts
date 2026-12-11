import { displayName, isCreatorType, usernameProblem } from './publicName';

describe('displayName', () => {
  it('prefers the backend displayName, then the username, then the real name', () => {
    expect(displayName({ displayName: 'Lume Creatives', firstName: 'Ada', lastName: 'Lens' })).toBe('Lume Creatives');
    expect(displayName({ preferredUsername: ' Lume ', firstName: 'Ada', lastName: 'Lens' })).toBe('Lume');
    expect(displayName({ firstName: 'Ada', lastName: 'Lens' })).toBe('Ada Lens');
    expect(displayName(null, 'Photographer')).toBe('Photographer');
  });
});

describe('usernameProblem', () => {
  it('accepts brand names and refuses the rest', () => {
    expect(usernameProblem('Lume Creatives')).toBeNull();
    expect(usernameProblem("Joe's Studio")).toBeNull();
    expect(usernameProblem('')).not.toBeNull();
    expect(usernameProblem('ab')).not.toBeNull();
    expect(usernameProblem('ada@example.com')).not.toBeNull();
    expect(usernameProblem('_ada')).not.toBeNull();
  });
});

describe('isCreatorType', () => {
  it('is true only for photographers and videographers', () => {
    expect(isCreatorType('Photographer')).toBe(true);
    expect(isCreatorType('videographer')).toBe(true);
    expect(isCreatorType('Client')).toBe(false);
    expect(isCreatorType(undefined)).toBe(false);
  });
});
