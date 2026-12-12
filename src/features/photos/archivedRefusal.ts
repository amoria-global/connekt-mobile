/**
 * True when a refusal from the free-album routes means "this album is archived", which is not the same as a wrong
 * code. The server words it "This album is archived." and nothing else in these routes says "archived".
 */
export function isArchivedRefusal(error: unknown): boolean {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' && /archived/i.test(message);
}
