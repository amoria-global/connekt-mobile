/**
 * The text a user shares from a payment: a receipt once the payment is settled, a statement until then, so an unpaid
 * payment is never handed out as a receipt. Amounts are rounded to cents.
 */
export type StatementFields = {
  title?: string;
  paymentType?: string;
  method?: string;
  photographerName?: string;
  dateText?: string;
  reference?: string;
  status?: string;
  amount?: number | null;
  currency?: string;
};

export function isSettledStatus(status?: string): boolean {
  return /^(paid|completed|success|successful)$/i.test((status ?? '').trim());
}

function money(n: number, currency?: string): string {
  const rounded = Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
  const text = rounded.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return currency ? `${currency} ${text}` : text;
}

export function statementText(p: StatementFields): string {
  const settled = isSettledStatus(p.status);
  const lines: (string | null)[] = [
    settled ? 'Payment receipt' : 'Payment statement',
    p.title ? `For: ${p.title}` : null,
    p.paymentType ? `Type: ${p.paymentType}` : null,
    p.photographerName ? `Photographer: ${p.photographerName}` : null,
    p.method ? `Method: ${p.method}` : null,
    p.dateText ? `Date: ${p.dateText}` : null,
    p.amount != null ? `Amount: ${money(p.amount, p.currency)}` : null,
    p.status ? `Status: ${p.status}` : null,
    p.reference ? `Reference: ${p.reference}` : null,
    'Connekyt',
  ];
  return lines.filter((l): l is string => !!l).join('\n');
}
