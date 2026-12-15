/**
 * Why an album lookup by code failed. Every failure used to read "Invalid invite code or album not found", so a person with
 * a right code and no signal was told to retype it, and one whose album was archived was told it did not exist.
 *
 *  - archived: the album is real but archived (the server says ALBUM_ARCHIVED, under `code` on some routes and `errorCode`
 *    on others, and words it "This album is archived.");
 *  - tooMany: the server asked them to slow down (429);
 *  - unreachable: no answer, our own timeout, or a server error. Nothing is wrong with the code;
 *  - badCode: the server answered and the code did not match an album.
 */
export type AlbumLookupFailure = 'archived' | 'tooMany' | 'unreachable' | 'badCode';

type Thrown = { status?: unknown; message?: unknown; body?: unknown } | null | undefined;

/** True when a refusal from the album routes means "this album is archived", which is not the same as a wrong code. */
export function isArchivedRefusal(error: unknown): boolean {
  const e = error as Thrown;
  const body = (e && typeof e === 'object' ? (e.body ?? {}) : {}) as { code?: unknown; errorCode?: unknown };
  if (body.code === 'ALBUM_ARCHIVED' || body.errorCode === 'ALBUM_ARCHIVED') return true;
  return typeof e?.message === 'string' && /archived/i.test(e.message);
}

export function albumLookupFailure(error: unknown): AlbumLookupFailure {
  if (isArchivedRefusal(error)) return 'archived';
  const status = (error as Thrown)?.status;
  if (typeof status !== 'number') return 'unreachable';
  if (status === 429) return 'tooMany';
  if (status === 0 || status === 408 || status >= 500) return 'unreachable';
  return 'badCode';
}
