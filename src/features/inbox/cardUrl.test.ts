import { cardOpenUrl } from './cardUrl';

const slugUrl = (s: string) => `https://web/user/browse-photos/${s}`;

describe('cardOpenUrl (ALB-01)', () => {
  it('opens the server chosen link, code included for a code gated album', () => {
    expect(cardOpenUrl({ shareUrl: 'https://connekyt.com/user/find-my-photos?code=ABC', shareSlug: 's' }, slugUrl)).toBe(
      'https://connekyt.com/user/find-my-photos?code=ABC',
    );
  });
  it('falls back to the Explore link from an older server', () => {
    expect(cardOpenUrl({ shareSlug: 'wedding-1' }, slugUrl)).toBe('https://web/user/browse-photos/wedding-1');
  });
  it('opens nothing when the server sent neither, rather than a broken link', () => {
    expect(cardOpenUrl({}, slugUrl)).toBeNull();
  });
});
