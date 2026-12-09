/**
 * Saves a file from a signed link straight to the phone's Photos / Gallery, photo or clip, with no share sheet in
 * between. The caller gets what happened so a "Save all" can count and report: it never silently falls back.
 */
import { cacheDirectory, downloadAsync } from 'expo-file-system/legacy';

let Media: typeof import('expo-media-library') | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Media = require('expo-media-library');
} catch {
  Media = null;
}

export type SaveOutcome = 'saved' | 'denied' | 'failed';

/** Asks for write access once (the system remembers the answer) and reports whether Photos can be written to. */
export async function canWriteToPhotos(): Promise<boolean> {
  try {
    if (!Media) return false;
    const { status } = await Media.requestPermissionsAsync(true);
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function saveLinkToPhotos(url: string, filename: string): Promise<SaveOutcome> {
  try {
    if (!(await canWriteToPhotos())) return 'denied';
    const done = await downloadAsync(url, (cacheDirectory ?? '') + filename);
    if (done.status !== 200) return 'failed';
    await Media!.Asset.create(done.uri);
    return 'saved';
  } catch {
    return 'failed';
  }
}
