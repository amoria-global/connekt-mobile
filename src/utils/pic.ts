/**
 * A picture no heavier than it is shown. Hosts and photographers upload files of several megabytes, and a phone on a weak line waited for all of
 * them. The website's own picture maker gives the same picture in the size asked for, usually 20 to 90 KB. Only files of our own backend go
 * through it; anything else, and an empty address, is left as it is.
 */
const OURS = /^https:\/\/backend\.connekyt\.com\/uploads\/.+\.(jpe?g|png|webp)$/i;
const WIDTHS = [128, 256, 640, 828, 1080, 1200] as const;

export function lightUri(url: string, width: (typeof WIDTHS)[number]): string {
  return OURS.test(url) ? `https://connekyt.com/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75` : url;
}
export const pic = (url: string, width: (typeof WIDTHS)[number]) => ({ uri: lightUri(url, width) });
