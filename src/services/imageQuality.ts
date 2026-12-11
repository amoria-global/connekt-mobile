/**
 * On-device quality floors for photos, checked right after a photo is picked and before anything is
 * uploaded. Same numbers and wording as the server's ImageQualityService (megapixels, so a portrait
 * is not refused for being narrow); the server still checks as a backstop.
 */
export type QualityPolicy = 'delivery' | 'cover' | 'profile' | 'cardPhoto';

export const MIN_MEGAPIXELS: Record<QualityPolicy, number> = { delivery: 2, cover: 0.5, profile: 0.1, cardPhoto: 0.5 };
const EXAMPLE: Record<QualityPolicy, string> = { delivery: '1920x1080 (Full HD)', cover: '1280x400 banner', profile: '320x320', cardPhoto: '800x640' };

export type Rejected = { name: string; width: number; height: number };

export const isBelowFloor = (width: number, height: number, policy: QualityPolicy) =>
  (width * height) / 1_000_000 + 1e-9 < MIN_MEGAPIXELS[policy];

export const floorLabel = (policy: QualityPolicy) => `${MIN_MEGAPIXELS[policy]} MP (about ${EXAMPLE[policy]})`;

export function qualityMessage(rejected: Rejected[], policy: QualityPolicy): string {
  const list = rejected.map((r) => `${r.name} (${r.width}x${r.height})`).join(', ');
  const n = rejected.length;
  return `${n} photo${n === 1 ? '' : 's'} not added, resolution too low: ${list}. Every photo must be at least ${floorLabel(policy)}. Use the full-resolution original.`;
}

type Measured = { width?: number | null; height?: number | null; fileName?: string | null; uri: string };

/** Split picked assets into those that pass and those below the floor. An unknown size passes (the server decides). */
export function screenAssets<T extends Measured>(assets: T[], policy: QualityPolicy): { ok: T[]; rejected: Rejected[] } {
  const ok: T[] = [];
  const rejected: Rejected[] = [];
  for (const a of assets) {
    const w = Number(a.width) || 0;
    const h = Number(a.height) || 0;
    if (w > 0 && h > 0 && isBelowFloor(w, h, policy)) {
      rejected.push({ name: a.fileName || a.uri.split('/').pop() || 'photo', width: w, height: h });
    } else ok.push(a);
  }
  return { ok, rejected };
}
