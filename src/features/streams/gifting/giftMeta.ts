/** Parsed contents of a GIFT chat row's `giftMeta` JSON string. */
export type GiftMeta = { code: string; name: string; emoji: string; amountUsd: number; bigAnimation: boolean; senderName?: string; declarationId?: string; message?: string };
/** One incoming gift, ready for the overlay. `id` is the chat-row id. */
export type GiftEvent = Omit<GiftMeta, 'senderName'> & { id: string; senderName: string };

/**
 * Defensive parse of a GIFT row's `giftMeta`, a JSON STRING like {"code","name","emoji","amountUsd","bigAnimation","senderName",
 * "declarationId","message"?}. A free amount sent from the website has no code: it is the wrapped gift. Returns null when the payload is
 * missing or unusable, so callers can fall back to the row's human-readable text.
 */
export function parseGiftMeta(raw?: string | null): GiftMeta | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d || typeof d !== 'object') return null;
    const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
    const code = text(d.code) ?? (text(d.name) || d.amountUsd != null ? 'GIFT' : '');
    if (!code) return null;
    const usd = Number(d.amountUsd);
    return { code, name: text(d.name) ?? code, emoji: text(d.emoji) ?? '🎁', amountUsd: Number.isFinite(usd) && usd > 0 ? usd : 0, bigAnimation: d.bigAnimation === true, senderName: text(d.senderName), declarationId: text(d.declarationId), message: text(d.message) };
  } catch {
    return null;
  }
}
