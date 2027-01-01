/**
 * Puts the full photos of an album on the phone, one after another. The small copy of the grid was stored before, and a refused download was
 * called saved: here only the original counts, with the login where the server asks for one, and only when it truly arrived.
 */
import { cacheDirectory, deleteAsync, downloadAsync } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { env } from '@/config/env';
import { storage, StorageKeys } from '@/services/storage';
import type { AlbumImage } from './api';
import { isGatedOriginal } from './imageUrls';

export type Kept = { saved: number; failed: AlbumImage[]; /** The phone did not let us into its photos. */ closed: boolean };

export function photoFile(album: string, n: number, url: string): string {
  const end = /\.(jpe?g|png|webp|heic|gif)(?:\?|$)/i.exec(url)?.[1]?.toLowerCase() ?? 'jpg';
  return `${album.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '') || 'Connekyt'}_${n}.${end}`;
}

async function photosOpen(): Promise<typeof import('expo-media-library') | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const library = require('expo-media-library') as typeof import('expo-media-library');
    return (await library.requestPermissionsAsync(true)).status === 'granted' ? library : null;
  } catch { return null; }
}

export async function saveOriginals(photos: { photo: AlbumImage; n: number }[], album: string, on: (at: number) => void = () => {}, stop: () => boolean = () => false): Promise<Kept> {
  const library = await photosOpen(), failed: AlbumImage[] = []; let saved = 0;
  // Without the phone's photos one picture can still go through the share sheet; a hundred sheets help nobody.
  if (!library && (photos.length > 1 || !(await Sharing.isAvailableAsync().catch(() => false)))) return { saved, failed: photos.map((p) => p.photo), closed: true };
  const token = await storage.get(StorageKeys.authToken), ours = env.apiBaseUrl.replace(/\/api\/remote\/?$/, '');
  for (const [i, { photo, n }] of photos.entries()) {
    if (stop()) break;
    on(i + 1);
    const url = photo.fullUrl || photo.url; let file: string | undefined;
    try {
      if (!url) throw new Error('no photo');
      const headers = token && isGatedOriginal(url) && url.startsWith(ours) ? { Authorization: `Bearer ${token}` } : undefined;
      const got = await downloadAsync(url, `${cacheDirectory ?? ''}${photoFile(album, n, url)}`, headers ? { headers } : undefined);
      file = got.uri;
      if (got.status !== 200) throw new Error(String(got.status));
      if (library) await library.Asset.create(file); else await Sharing.shareAsync(file, { mimeType: 'image/jpeg' });
      saved++;
    } catch { failed.push(photo); }
    // The copy in between is not needed once it lies in the photos.
    if (file && library) await deleteAsync(file, { idempotent: true }).catch(() => {});
  }
  return { saved, failed, closed: false };
}
