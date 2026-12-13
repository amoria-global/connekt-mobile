/**
 * When a payment start throws, did the money possibly move?
 *
 * A request that never got an answer may still have reached the gateway: the prompt can already be on the buyer's
 * phone. Showing that as an ordinary failure with a Pay button puts a second prompt in front of them, and a donation
 * even creates a second record first (docs/PAYMENTS.md rules 2 and 3). So only a refusal the backend actually
 * answered, with a status that says nothing was started, may bring the form back.
 *
 * Unknown: no answer (status 0), our own 20 s timeout (408), the backend saying it does not know (202, or code
 * AMBIGUOUS or IN_PROGRESS), any 5xx other than 503 (503 is the "prices not available in your region" refusal and
 * nothing was started), and anything that is not an API error at all (the answer could not be read).
 * Definite: every other 4xx, and 503.
 */
export const UNCONFIRMED_START_MESSAGE =
  'We could not confirm whether the payment prompt was sent. Check your phone and your messages before trying again.';

type Thrown = { status?: unknown; body?: unknown; message?: unknown } | null | undefined;

const UNKNOWN_CODES = new Set(['AMBIGUOUS', 'IN_PROGRESS']);

export function startOutcomeUnknown(error: unknown): boolean {
  const e = error as Thrown;
  if (!e || typeof e !== 'object' || typeof e.status !== 'number') return true;
  const body = (e.body ?? {}) as { code?: unknown; errorCode?: unknown };
  if (typeof body.code === 'string' && UNKNOWN_CODES.has(body.code)) return true;
  if (typeof body.errorCode === 'string' && UNKNOWN_CODES.has(body.errorCode)) return true;
  const status = e.status;
  if (status === 0 || status === 408 || status === 202) return true;
  return status >= 500 && status !== 503;
}
