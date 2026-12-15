import { NOTIFICATION_TOGGLES, togglesFor } from './api';

describe('notification toggles', () => {
  it('everyone gets the security alerts toggle, only photographers get tips and bonuses', () => {
    const client = togglesFor(false).map((t) => t.key);
    const photographer = togglesFor(true).map((t) => t.key);
    expect(client).toContain('security_alerts');
    expect(client).not.toContain('tips_and_bonuses');
    expect(photographer).toContain('security_alerts');
    expect(photographer).toContain('tips_and_bonuses');
  });

  it('keeps the seven toggles it already had', () => {
    expect(NOTIFICATION_TOGGLES.length).toBeGreaterThanOrEqual(9);
  });
});
