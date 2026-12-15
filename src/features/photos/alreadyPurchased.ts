/**
 * The server refuses a photo purchase with HTTP 409 and `alreadyPurchased: [photoId, ...]` before any charge when the
 * buyer already owns some of the photos. Returns those ids, or an empty list for any other error.
 */
export function alreadyPurchasedIds(err: unknown): string[] {
  const body = (err as { body?: { alreadyPurchased?: unknown } } | null)?.body;
  const ids = body?.alreadyPurchased;
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
}

/**
 * The server refuses a purchase from an archived album with code ALBUM_ARCHIVED (or, from an older server, the plain
 * message). It can never succeed on a retry, so the checkout shows no Try Again.
 */
export function isAlbumArchivedRefusal(err: unknown): boolean {
  const e = err as { body?: { code?: unknown; errorCode?: unknown }; message?: unknown } | null;
  if (e?.body?.code === 'ALBUM_ARCHIVED' || e?.body?.errorCode === 'ALBUM_ARCHIVED') return true;
  return typeof e?.message === 'string' && e.message.trim().toLowerCase() === 'this album is archived';
}
