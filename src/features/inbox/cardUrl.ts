/**
 * The link a shared album card opens for the recipient (ALB-01). The server picks it by album type, because the Explore page
 * (browse-photos) resolves Explore albums only and an event or standalone album would open a not found page. An older server
 * sends no `shareUrl`, so fall back to the Explore link it did send.
 */
export function cardOpenUrl(
  card: { shareUrl?: string; shareSlug?: string },
  slugUrl: (slug: string) => string,
): string | null {
  if (card.shareUrl) return card.shareUrl;
  return card.shareSlug ? slugUrl(card.shareSlug) : null;
}
