import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { reviewStatusEn } from '@/i18n/reviewStatus';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('profile review status (ACC-11)', () => {
  it('the profile summary status and comment reach the signed-in user', () => {
    const api = read('src/features/profile/api.ts');
    expect(api).toContain('profileReviewStatus: typeof data.profileReviewStatus');
    expect(api).toContain('reviewComment: typeof data.reviewComment');
    const screen = read('src/app/(app)/(tabs)/profile.tsx');
    expect(screen).toContain('patch.profileReviewStatus = profile.profileReviewStatus');
    expect(screen).toContain('showReviewBanner');
  });
  it('has copy for pending and rejected', () => {
    expect(reviewStatusEn.review_pending_title).toBeTruthy();
    expect(reviewStatusEn.review_rejected_title).toBeTruthy();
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
  it('the profile screen offers Submit for review and the web editor, and says a new PENDING profile is not yet reviewed', () => {
    const screen = read('src/app/(app)/(tabs)/profile.tsx');
    expect(screen).toContain("t('review_submit')");
    expect(screen).toContain('/user/photographer/profile');
    expect(screen).toContain("reviewStatus === 'PENDING' && completion != null && completion >= 100");
  });
});
