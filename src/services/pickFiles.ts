import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

/** Largest file the server accepts per upload (spring.servlet.multipart.max-file-size). */
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export type PickedFile = { uri: string; name: string; type: string; size: number; file: File };
export type SkippedFile = { name: string; reason: string };

const DAY = 24 * 60 * 60 * 1000;

function plainName(name: string): string {
  try { return decodeURIComponent(name) || 'file'; } catch { return name || 'file'; }
}

/** Copies made by earlier picks. Each has a folder named after the time it was made. */
function clearOldCopies(dir: Directory) {
  for (const old of dir.list()) if (Date.now() - (parseInt(old.name, 10) || 0) > DAY) old.delete();
}

/**
 * Opens the phone's file browser: local files, Google Drive, iCloud Drive, Dropbox, whatever the person has installed. It is part of
 * expo-file-system, so it needs no permission and no new build.
 *
 * Android hands out an address that belongs to the other app and may be a download still to come, so the file is copied first; iOS makes
 * that copy itself.
 */
export async function pickFiles(mimeTypes: string[], { multiple = false, maxBytes = MAX_UPLOAD_BYTES }: { multiple?: boolean; maxBytes?: number } = {}): Promise<{ files: PickedFile[]; skipped: SkippedFile[] }> {
  const out: { files: PickedFile[]; skipped: SkippedFile[] } = { files: [], skipped: [] };
  const picked = multiple ? await File.pickFileAsync({ mimeTypes, multipleFiles: true }) : await File.pickFileAsync({ mimeTypes });
  if (picked.canceled || !picked.result) return out;
  const root = new Directory(Paths.cache, 'picked-files');
  const android = Platform.OS === 'android';
  if (android) {
    root.create({ intermediates: true, idempotent: true });
    try { clearOldCopies(root); } catch { /* leftovers take space, nothing else */ }
  }
  for (const [i, source] of ([] as File[]).concat(picked.result).entries()) {
    // On Android the address holds the other app's id for the file, not its name.
    let name = android ? 'One file' : plainName(source.name);
    try {
      const type = source.type || '';
      if ((source.size ?? 0) > maxBytes) {
        out.skipped.push({ name, reason: `Larger than ${Math.round(maxBytes / 1024 / 1024)} MB` });
        continue;
      }
      let file = source;
      if (android) {
        // A copy into an empty folder keeps the real name, which is the only way to learn it.
        const dir = new Directory(root, `${Date.now()}-${i}`);
        dir.create();
        await source.copy(dir);
        const copy = dir.list().find((x): x is File => x instanceof File);
        if (!copy) throw new Error('nothing was copied');
        file = copy;
        name = plainName(copy.name);
      }
      const size = file.size ?? 0;
      if (size > maxBytes) out.skipped.push({ name, reason: `Larger than ${Math.round(maxBytes / 1024 / 1024)} MB` });
      else out.files.push({ uri: file.uri, name, type, size, file });
    } catch {
      out.skipped.push({ name, reason: 'Could not be opened. If it is in the cloud, check your connection' });
    }
  }
  return out;
}

/** The first bytes of a file: enough to tell what it is without loading it all. */
export function firstBytes(file: File, count = 512 * 1024): Uint8Array {
  const handle = file.open();
  try {
    return handle.readBytes(Math.min(count, file.size ?? count));
  } finally {
    handle.close();
  }
}
