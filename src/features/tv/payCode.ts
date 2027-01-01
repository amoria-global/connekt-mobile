/**
 * The TV encodes a full pay-to-watch URL. Pull eventId + device out of it,
 * tolerating either a bare URL or (defensively) a raw JSON payload.
 */
export function extractTarget(scanned: string): { eventId: string; device: string } | null {
  const raw = scanned.trim();
  try {
    const url = new URL(raw);
    const eventId = url.searchParams.get('eventId');
    const device = url.searchParams.get('device');
    if (eventId && device) return { eventId, device };
  } catch {
    // Not a URL — fall through to a regex sweep.
  }
  const eventId = /[?&]eventId=([^&\s]+)/.exec(raw)?.[1];
  const device = /[?&]device=([^&\s]+)/.exec(raw)?.[1];
  if (eventId && device) {
    return { eventId: decodeURIComponent(eventId), device: decodeURIComponent(device) };
  }
  return null;
}
