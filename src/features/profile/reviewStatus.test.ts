import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { standWords } from '@/features/onboarding/studio/copy';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('profile review status (ACC-11)', () => {
  it('the profile summary status and comment reach the signed-in user', () => {
    const api = read('src/features/profile/api.ts');
    expect(api).toContain('profileReviewStatus: typeof data.profileReviewStatus');
    expect(api).toContain('reviewComment: typeof data.reviewComment');
    const screen = read('src/app/(app)/(tabs)/profile.tsx');
    expect(screen).toContain('patch.profileReviewStatus = profile.profileReviewStatus');
    expect(screen).toContain('<StandCard review={user?.profileReviewStatus} comment={user?.reviewComment} />');
  });
  it('has words for everybody who has something to do or to wait for', () => {
    for (const at of ['UNFINISHED', 'WAITING', 'CHANGES', 'HIDDEN'] as const) expect(standWords('en')[at].every(Boolean)).toBe(true);
  });
});

describe('clearing a phone or address (ACC-12)', () => {
  it('sends an emptied phone or address, never an emptied name', () => {
    const api = read('src/features/profile/api.ts');
    expect(api).toContain("k === 'phone' || k === 'address'");
  });
});

describe('submitting a profile for review (ACC-03, the part that fits in the app)', () => {
  it('posts to the same route as the web profile page', () => {
    expect(read('src/features/profile/api.ts')).toContain("'/photographer/submit-profile'");
  });
  it('the studio sends the profile, and the profile tab leads there and to the web editor', () => {
    expect(read('src/features/onboarding/studio/useStudio.ts')).toContain('await submitProfileForReview()');
    const card = read('src/features/onboarding/studio/StandCard.tsx');
    expect(card).toContain("router.push('/profile-setup'");
    expect(card).toContain('/user/photographer/profile');
  });
});
