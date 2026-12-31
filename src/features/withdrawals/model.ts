/**
 * Withdrawals: the pure half, free of the RN api client so jest can pin it.
 *
 * Mirrors the web dashboard's WithdrawModal (connekt-dashboard
 * app/components/WithdrawModal.tsx) on the same backend contract,
 * WithdrawalController:
 *
 *   GET  /{ns}/withdrawable-sources      balances per source, in USD
 *   POST /{ns}/withdraw/initiate         { amount, withdrawalMethodId, donationAmount,
 *                                          isGiftWithdrawal, source } -> verification
 *   POST /{ns}/withdraw/verify           { verificationId, otp?, selfie? } -> request
 *   POST /{ns}/withdraw/resend-otp       { verificationId }
 *
 * Every amount on the wire is USD. The user types in a display currency and
 * the client divides by that currency's rateToUsd, as the web does.
 *
 * Deliberately NOT mirrored: after verify the web also calls
 * POST /withdrawals/xentripay/process. A verified withdrawal is created as
 * PENDING_APPROVAL (WithdrawalVerificationService.processVerifiedWithdrawal),
 * the funds are held and finance is emailed; an admin's approval fires the
 * payout. processWithdrawal() refuses anything not PENDING, so that call can
 * only fail, and the web then shows "Withdrawal failed" for a request that
 * went through. Here a successful verify is the end of the client's part.
 */
import type { Role } from '@/features/auth/role';
import { withCurrencyPrefix } from '@/utils/currencyPrefix';

/** Namespace for the withdraw routes. The web uses the role's own. */
export function withdrawNamespace(role: Role | undefined): 'photographer' | 'coordinator' | 'customer' {
  return role === 'Photographer' ? 'photographer' : role === 'Coordinator' ? 'coordinator' : 'customer';
}

export type WithdrawSource = {
  source: string;
  label: string;
  /** USD. */
  availableBalance: number;
  isGiftWithdrawal: boolean;
  /** The same money in the francs it came in as. Paid out exactly so (backend docs/MONEY-RULES.md). */
  availableRwf?: number;
};

/** Ticket money that waits for its event. No date: the event was cancelled and the buyers come first. */
export type WaitingTicket = { id: string; event: string; usd: number; from?: string; cancelled: boolean };
export function mapWaiting(rows: unknown): WaitingTicket[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((r: Raw) => ({ id: String(r.eventId ?? ''), event: String(r.event ?? ''), usd: num(r.amount), from: typeof r.from === 'string' ? r.from : undefined, cancelled: r.cancelled === true })).filter((t) => t.id && t.usd > 0);
}
/** Francs have a rate of their own in each part of the wallet: what came in, not what the dollar is worth today. */
export function inItsFrancs<T extends { code: string; rate: number }>(currency: T, source: WithdrawSource | null): T {
  return currency.code === 'RWF' && source?.availableRwf && source.availableBalance > 0 ? { ...currency, rate: source.availableRwf / source.availableBalance } : currency;
}

type Raw = Record<string, unknown>;

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}

/**
 * The BALANCE source is only the booking earnings. The wallet's "Available to withdraw" is the sum of every source, so a
 * source called "Available balance" read $0.00 next to a stream revenue of $6.62 and looked like a contradiction.
 */
export const BOOKING_SOURCE_LABEL = 'Booking earnings';

export function mapSource(r: Raw): WithdrawSource {
  const source = String(r.source ?? 'BALANCE');
  return {
    source,
    label: source === 'BALANCE' ? BOOKING_SOURCE_LABEL : typeof r.label === 'string' && r.label ? r.label : 'Available balance',
    availableBalance: num(r.availableBalance),
    isGiftWithdrawal: r.isGiftWithdrawal === true,
    ...(num(r.availableRwf) > 0 ? { availableRwf: num(r.availableRwf) } : {}),
  };
}

/** Sources with money first. An empty source is dropped when another has money; if none has, the list is kept as is. */
export function orderSources(list: readonly WithdrawSource[]): WithdrawSource[] {
  const funded = list.filter((s) => s.availableBalance > 0);
  return funded.length > 0 ? funded : [...list];
}

/** Everything withdrawable across sources, in USD: the figure the wallet calls "Available to withdraw". */
export function totalWithdrawable(list: readonly WithdrawSource[]): number {
  return list.reduce((sum, s) => sum + (s.availableBalance > 0 ? s.availableBalance : 0), 0);
}

/** A display currency: `rate` is units per USD (the backend's rateToUsd). */
export type DisplayCurrency = { code: string; symbol: string; rate: number; decimals: number };

/**
 * Currencies we can show, with no rate except USD's. A rate of 0 means "not
 * supplied by the backend"; such a currency is dropped by applyRates and never
 * offered, because converting with an invented rate changes the amount that is
 * submitted for a withdrawal or donation.
 */
export const KNOWN_CURRENCIES: DisplayCurrency[] = [
  { code: 'RWF', symbol: 'RF', rate: 0, decimals: 0 },
  { code: 'USD', symbol: '$', rate: 1, decimals: 2 },
  // The same six currencies the web offers. Each is shown only while the backend supplies its rate (applyRates).
  { code: 'EUR', symbol: '€', rate: 0, decimals: 2 },
  { code: 'KES', symbol: 'KSh', rate: 0, decimals: 0 },
  { code: 'UGX', symbol: 'USh', rate: 0, decimals: 0 },
  { code: 'TZS', symbol: 'TSh', rate: 0, decimals: 0 },
];

/** Used until /public/currencies/rates answers: USD only. */
export const FALLBACK_CURRENCIES: DisplayCurrency[] = KNOWN_CURRENCIES.filter((c) => c.rate > 0);

/** The base currencies that have a usable backend rate; the rest are left out, not defaulted. */
export function applyRates(
  base: DisplayCurrency[],
  rates: Record<string, { rateToUsd?: unknown; symbol?: unknown }> | null | undefined,
): DisplayCurrency[] {
  return base
    .map((c) => {
      const r = rates?.[c.code];
      const rate = num(r?.rateToUsd);
      return rate > 0
        ? { ...c, rate, symbol: typeof r?.symbol === 'string' && r.symbol ? r.symbol : c.symbol }
        : c;
    })
    .filter((c) => c.rate > 0);
}

/**
 * Donation presets are fixed RWF amounts shown in the display currency, so they
 * need a live RWF rate. Without one there are no presets (the donor can still
 * type an amount), rather than presets converted at a guess.
 */
export function donationPresets(rwfRate: number, c: DisplayCurrency): number[] {
  return rwfRate > 0 ? DONATION_PRESETS_RWF.map((rwf) => rwfPresetToDisplay(rwf, rwfRate, c)) : [];
}

export function usdToDisplay(usd: number, c: DisplayCurrency): number {
  return usd * c.rate;
}

export function displayToUsd(amount: number, c: DisplayCurrency): number {
  return c.rate > 0 ? amount / c.rate : 0;
}

export function formatDisplay(amount: number, c: DisplayCurrency): string {
  const fixed = amount.toLocaleString('en-US', {
    minimumFractionDigits: c.decimals,
    maximumFractionDigits: c.decimals,
  });
  // The ISO code, spaced ("RWF 5,000"); USD and EUR keep their signs, tight ("$25.00").
  return withCurrencyPrefix(c.code, fixed);
}

/** Parse what the user typed; commas and spaces are ignored. */
export function parseAmount(text: string): number {
  const n = Number(text.replace(/[\s,]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Check a typed amount against the selected source. Compared in USD, the
 * currency the balance is kept in, with a cent of slack so "Max" in RWF
 * (rounded down to whole francs) is never refused by rounding.
 */
export function amountError(
  text: string,
  source: WithdrawSource | null,
  c: DisplayCurrency,
): string | null {
  if (!text.trim()) return null;
  const typed = parseAmount(text);
  if (!(typed > 0)) return 'Enter an amount greater than zero.';
  if (!source) return 'Choose where to withdraw from.';
  const usd = displayToUsd(typed, c);
  if (usd > source.availableBalance + 0.005) {
    return `That is more than your ${source.label.toLowerCase()} of ${formatDisplay(
      floorTo(usdToDisplay(source.availableBalance, c), c.decimals),
      c,
    )}.`;
  }
  return null;
}

/**
 * What the person receives once the fee and the donation are taken out (MNY-36). The server takes the donation from the
 * payout, so "You receive" is the fee-adjusted net less the donation. Both are in the same (display) currency.
 */
export function receiveAfterDonation(netDisplay: number, donationDisplay: number): number {
  const donation = donationDisplay > 0 ? donationDisplay : 0;
  return Math.max(0, netDisplay - donation);
}

/** A donation must leave something to receive, or the server refuses the withdrawal. */
export function donationTooLarge(netDisplay: number, donationDisplay: number): boolean {
  return donationDisplay > 0 && donationDisplay >= netDisplay;
}

export function floorTo(n: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.floor(n * f) / f;
}

/** Donation presets are RWF amounts, shown in the display currency, as on the web. */
export const DONATION_PRESETS_RWF = [500, 1000, 2500, 5000];

export function rwfPresetToDisplay(rwf: number, rwfRate: number, c: DisplayCurrency): number {
  const usd = rwfRate > 0 ? rwf / rwfRate : 0;
  return Number(usdToDisplay(usd, c).toFixed(c.decimals));
}

export type VerificationMethod = 'SMS_OTP' | 'EMAIL_OTP' | 'FACE_SCAN' | 'FACE_SCAN_WITH_OTP' | string;

export type FeePreview = {
  totalFee: number;
  percentageFee: number;
  additionalCharge: number;
  netAmount: number;
  feePercentage: number;
};

export type Verification = {
  verificationId: string;
  method: VerificationMethod;
  maskedDestination: string;
  requiresOtp: boolean;
  requiresFaceScan: boolean;
  fee: FeePreview | null;
};

/** What POST /withdraw/initiate answered. */
export type InitiateOutcome =
  | { kind: 'verify'; verification: Verification }
  | { kind: 'kyc'; message: string }
  /** The account has no second factor, so the backend refuses: send them to set one up. */
  | { kind: 'twoFactor'; message: string }
  | { kind: 'error'; message: string };

export function readInitiate(res: Raw | null | undefined): InitiateOutcome {
  if (!res || res.action !== 1) {
    if (res?.kycRequired === true) {
      return { kind: 'kyc', message: 'Verify your identity before you withdraw funds.' };
    }
    if (res?.twoFactorRequired === true) {
      return { kind: 'twoFactor', message: 'Turn on two-factor authentication to withdraw your funds.' };
    }
    return { kind: 'error', message: str(res?.message) ?? 'Could not start the withdrawal. Please try again.' };
  }
  const d = (res.data ?? {}) as Raw;
  const id = str(d.verificationId);
  if (!id) return { kind: 'error', message: 'Could not start the withdrawal. Please try again.' };
  const f = d.feePreview as Raw | undefined;
  return {
    kind: 'verify',
    verification: {
      verificationId: id,
      method: str(d.method) ?? '',
      maskedDestination: str(d.maskedDestination) ?? '',
      requiresOtp: d.requiresOtp === true,
      requiresFaceScan: d.requiresFaceScan === true,
      fee: f
        ? {
            totalFee: num(f.totalFee),
            percentageFee: num(f.percentageFee),
            additionalCharge: num(f.additionalCharge),
            netAmount: num(f.netAmount),
            feePercentage: num(f.feePercentage),
          }
        : null,
    },
  };
}

/** What POST /withdraw/verify answered. */
export type VerifyOutcome =
  | { kind: 'submitted'; transactionId: string }
  /** Start over: the verification expired or ran out of attempts. */
  | { kind: 'restart'; message: string }
  /** Two-factor was turned off after the withdrawal started. */
  | { kind: 'twoFactor'; message: string }
  /** Wrong code or face mismatch; the user can try again. */
  | { kind: 'retry'; message: string; remainingAttempts?: number };

export function readVerify(res: Raw | null | undefined): VerifyOutcome {
  if (res?.action === 1) {
    const d = (res.data ?? {}) as Raw;
    const id = d.transactionId ?? d.id;
    if (id != null && String(id)) return { kind: 'submitted', transactionId: String(id) };
    return { kind: 'restart', message: 'The request has no reference. Please contact support before trying again.' };
  }
  if (res?.twoFactorRequired === true) {
    return { kind: 'twoFactor', message: 'Turn on two-factor authentication to withdraw your funds.' };
  }
  if (res?.maxAttemptsReached === true) {
    return { kind: 'restart', message: 'Too many attempts. Please start a new withdrawal.' };
  }
  if (res?.expired === true) {
    return { kind: 'restart', message: 'This verification expired. Please start a new withdrawal.' };
  }
  const remaining = typeof res?.remainingAttempts === 'number' ? res.remainingAttempts : undefined;
  return { kind: 'retry', message: str(res?.message) ?? 'Verification failed. Please try again.', remainingAttempts: remaining };
}

export function verificationCopy(v: Pick<Verification, 'method' | 'maskedDestination'>): {
  title: string;
  body: string;
} {
  const to = v.maskedDestination || 'you';
  switch (v.method) {
    case 'SMS_OTP':
      return { title: 'Check your phone', body: `Enter the 6-digit code we sent to ${to}.` };
    case 'EMAIL_OTP':
      return { title: 'Check your email', body: `Enter the 6-digit code we sent to ${to}.` };
    default:
      // Face scan was retired for withdrawals; every verification is now the emailed code.
      return { title: 'Check your email', body: `Enter the 6-digit code we sent to ${to}.` };
  }
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v ? v : undefined;
}
