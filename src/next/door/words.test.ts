import { DOOR_WORDS, penned } from './words';

describe('the words of the door', () => {
  it('writes one word of a title by hand', () => {
    expect(penned('What is your *name*?')).toBe('What is your {name}?');
    expect(penned('Forgot password?')).toBe('Forgot {password}?');
    expect(penned('Mot de passe oublié ?')).toBe('Mot de passe {oublié} ?');
    expect(penned('All of it')).toBe('All of it');
  });
  it('says everything in the three languages', () => {
    for (const words of Object.values(DOOR_WORDS)) {
      expect(Object.keys(words)).toEqual(Object.keys(DOOR_WORDS.en));
      for (const v of Object.values(words)) { expect(v).not.toBe(''); expect(v).not.toMatch(/[\u2013\u2014]/); }
    }
  });
});
