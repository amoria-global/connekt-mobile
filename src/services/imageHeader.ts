export type ImageHeader = { kind: 'jpg' | 'png' | 'webp' | 'heic' | null; width: number; height: number };

/**
 * What a picture file really is, and its size in pixels, from its first bytes. A file from a cloud drive may have any name, and decoding
 * forty full photos just to measure them would run a phone out of memory. A size of 0 means it could not be read (the server decides).
 */
export function readImageHeader(b: Uint8Array): ImageHeader {
  const text = (at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
  const be16 = (at: number) => (b[at] << 8) | b[at + 1];
  const le16 = (at: number) => b[at] | (b[at + 1] << 8);
  const le24 = (at: number) => le16(at) | (b[at + 2] << 16);
  const found = (kind: ImageHeader['kind'], width = 0, height = 0): ImageHeader => ({ kind, width, height });

  if (b[0] === 0x89 && text(1, 3) === 'PNG') return b.length >= 24 ? found('png', be16(16) * 65536 + be16(18), be16(20) * 65536 + be16(22)) : found('png');
  if (b[0] === 0xff && b[1] === 0xd8) {
    let at = 2;
    while (at + 9 < b.length && b[at] === 0xff) {
      const marker = b[at + 1];
      if (marker === 0xff) { at += 1; continue; }
      // The frame header, whichever encoding. C4, C8 and CC share the range but are tables.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return found('jpg', be16(at + 7), be16(at + 5));
      at += 2 + be16(at + 2);
    }
    return found('jpg');
  }
  if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') {
    if (b.length < 30) return found('webp');
    const form = text(12, 4);
    if (form === 'VP8X') return found('webp', le24(24) + 1, le24(27) + 1);
    if (form === 'VP8 ') return found('webp', le16(26) & 0x3fff, le16(28) & 0x3fff);
    if (form === 'VP8L') return found('webp', 1 + (le16(21) & 0x3fff), 1 + ((le24(22) >> 6) & 0x3fff));
    return found('webp');
  }
  if (text(4, 4) === 'ftyp' && /^(hei|hev|mif1|msf1)/.test(text(8, 4))) return found('heic');
  return found(null);
}
