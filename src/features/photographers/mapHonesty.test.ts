import { readFileSync } from 'fs';
import { PRIVACY_SECTIONS } from '@/content/privacyPolicy';

const map = readFileSync('src/features/photographers/DirectBookingMapView.tsx', 'utf8');

describe('the map shows only what a photographer really set', () => {
  it('no invented price, studio name, verification or picture', () => {
    expect(map).not.toMatch(/100,000|Verified Creative|unsplash/);
    expect(map).toContain("'Ask for a price'");
    expect(map).toContain('p.rating && p.reviewCount > 0');
  });
});

describe('privacy policy', () => {
  it('describes face search as it works: open to everyone, published events only, nothing kept from the selfie', () => {
    const text = JSON.stringify(PRIVACY_SECTIONS);
    expect(text).toContain('without an account and free of charge');
    expect(text).toContain('not stored and not logged');
    expect(text).toContain('When a photo is deleted, its face vectors are deleted too');
    expect(text).not.toContain('Facial Recognition & Biometric Data');
  });
});
