/**
 * The server refuses a photo purchase with HTTP 409 and `alreadyPurchased: [photoId, ...]` before any charge when the
 * buyer already owns some of the photos. Returns those ids, or an empty list for any other error.
 */
export function alreadyPurchasedIds(err: unknown): string[] {
  const body = (err as { body?: { alreadyPurchased?: unknown } } | null)?.body;
  const ids = body?.alreadyPurchased;
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
}
