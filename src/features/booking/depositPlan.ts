/** One deposit default across the product: 50% now, 50% before the event (web, dashboard and the server agree). BKG-15. */
export type DepositOption = 'full' | 'half' | 'seventy';

export const DEFAULT_DEPOSIT_OPTION: DepositOption = 'half';

export function depositPercent(option: DepositOption): number {
  return option === 'full' ? 100 : option === 'seventy' ? 70 : 50;
}
