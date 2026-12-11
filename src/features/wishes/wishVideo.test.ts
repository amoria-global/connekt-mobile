import { wishVideoSource } from './wishVideo';

describe('wishVideoSource', () => {
  it('uses the bare address for a public wish video', () => {
    expect(wishVideoSource('https://backend.test/uploads/wish/videos/e1-a.mp4', 'tok')).toEqual({ uri: 'https://backend.test/uploads/wish/videos/e1-a.mp4' });
  });
  it('sends the token for a wish still in the login-only chat folder', () => {
    expect(wishVideoSource('https://backend.test/uploads/chat/attachments/1wish.webm', 'tok')).toEqual({
      uri: 'https://backend.test/uploads/chat/attachments/1wish.webm',
      headers: { Authorization: 'Bearer tok' },
    });
  });
  it('sends nothing when signed out', () => {
    expect(wishVideoSource('https://backend.test/uploads/chat/attachments/1wish.webm', null)).toEqual({ uri: 'https://backend.test/uploads/chat/attachments/1wish.webm' });
  });
});
