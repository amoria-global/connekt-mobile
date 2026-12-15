import { isSettledStatus, statementText } from './statementText';

describe('statementText (MNY-39)', () => {
  it('is a statement until the payment is settled, then a receipt', () => {
    expect(statementText({ status: 'Pending' })).toMatch(/^Payment statement/);
    expect(statementText({ status: 'COMPLETED' })).toMatch(/^Payment receipt/);
    expect(isSettledStatus('paid')).toBe(true);
    expect(isSettledStatus('partial')).toBe(false);
  });
  it('rounds money and skips what is missing', () => {
    const t = statementText({ amount: 0.1 + 0.2, currency: 'USD', status: 'paid' });
    expect(t).toContain('Amount: USD 0.3');
    expect(t).not.toContain('Photographer');
  });
});
