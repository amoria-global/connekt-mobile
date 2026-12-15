import type { EffectivePrice } from './api';

type Priced = {
  streamFee?: number | null;
  price?: number | null;
  streamFeeCurrencyAbbreviation?: string | null;
};

/**
 * The event as this viewer is priced. The server's resolved price for the viewer's place is the truth whenever the lookup
 * answered, and that includes 0: a region the host set to free is free, and a region with a price on an event whose
 * default is free is paid. The event's own default fee stays only when the lookup did not answer or the place is blocked,
 * so a failed lookup never makes a free region look priced.
 */
export function applyEffectivePrice<T extends Priced>(event: T, eff: Pick<EffectivePrice, 'price' | 'currencyAbbreviation' | 'block'> | null | undefined): T {
  if (!eff || eff.block || eff.price == null) return event;
  return {
    ...event,
    streamFee: eff.price,
    price: eff.price,
    streamFeeCurrencyAbbreviation: eff.currencyAbbreviation ?? event.streamFeeCurrencyAbbreviation,
  };
}
