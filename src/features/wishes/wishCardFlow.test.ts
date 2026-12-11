jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('@/api/client', () => ({ api: { get: jest.fn() } }));
jest.mock('@/features/streams/api', () => ({ sendEventWish: jest.fn(), uploadWishCardPhoto: jest.fn() }));
jest.mock('@/services/imagePicker', () => ({ pickFromLibrary: jest.fn() }));
jest.mock('@/store/auth', () => ({ isApiError: () => false }));
jest.mock('@/components/ui/Sheet', () => ({ Sheet: () => null }));
jest.mock('@/components/ui/Button', () => ({ GhostButton: () => null, PrimaryButton: () => null }));

import { cardErrorText, cardPreviewUrl, cardSampleUrl } from './WishCardFlow';

describe('wish card pictures and errors', () => {
  it('builds the picture addresses the server draws', () => {
    expect(cardSampleUrl('e1', 'wedding.navy-gold')).toMatch(/\/public\/events\/e1\/wish-cards\/sample\?template=wedding\.navy-gold&w=420$/);
    const p = cardPreviewUrl('e1', 'wedding.ribbon-gold', 'Joel Ma', 'Hi & bye');
    expect(p).toContain('/wish-cards/preview?template=wedding.ribbon-gold&name=Joel%20Ma&message=Hi%20%26%20bye&w=900');
    expect(p).not.toContain('photo=');
    expect(cardPreviewUrl('e1', 'wedding.ribbon-gold', 'A', 'Hi', 900, 'ph-1')).toMatch(/&w=900&photo=ph-1$/);
  });

  it('words the reasons a card was not sent', () => {
    expect(cardErrorText('Wishes are closed for this event')).toBe('Wishes are closed for this event.');
    expect(cardErrorText('too many, rate limit')).toContain('too quickly');
    expect(cardErrorText('The host has turned off wish invites for this event')).toContain('turned off wish invites');
    expect(cardErrorText('')).toContain('Could not send');
  });
});
