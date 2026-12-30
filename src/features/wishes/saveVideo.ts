/**
 * Keeps the file of a video a guest sent, for the host of the event: a video wish or a video message in the live chat. The server
 * hands it over to the host only and names it after the sender. It goes into the photo library; when photo access is refused the
 * share sheet opens instead, so the host can still keep it.
 */
import { env } from '@/config/env';
import { storage, StorageKeys } from '@/services/storage';
import type { SaveResult } from './clips';

export const videoFile = (sender: string, id: string, type = '') => {
  const who = sender.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';
  return `${who}-${id.slice(0, 6)}.${/webm/i.test(type) ? 'webm' : /quicktime/i.test(type) ? 'mov' : 'mp4'}`;
};

export async function saveVideo(eventId: string, w: { id: string; authorName: string }): Promise<SaveResult> {
  const { cacheDirectory, deleteAsync, downloadAsync, moveAsync } = require('expo-file-system/legacy') as typeof import('expo-file-system/legacy'); // eslint-disable-line @typescript-eslint/no-require-imports
  const token = await storage.get(StorageKeys.authToken), dir = cacheDirectory ?? '';
  const res = await downloadAsync(`${env.apiBaseUrl}/photographer/events/${encodeURIComponent(eventId)}/videos/${encodeURIComponent(w.id)}/download`, `${dir}${videoFile(w.authorName, w.id)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (res.status !== 200) {
    await deleteAsync(res.uri, { idempotent: true }).catch(() => undefined); // what came is the server's answer and not a video
    throw new Error('The video could not be downloaded. Please try again.');
  }
  // The library goes by the ending, so it must say what the file really is.
  const type = Object.entries(res.headers ?? {}).find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? 'video/mp4', uri = `${dir}${videoFile(w.authorName, w.id, type)}`;
  if (uri !== res.uri) { await deleteAsync(uri, { idempotent: true }); await moveAsync({ from: res.uri, to: uri }); }
  const MediaLibrary: typeof import('expo-media-library') = require('expo-media-library'); // eslint-disable-line @typescript-eslint/no-require-imports
  try {
    if ((await MediaLibrary.requestPermissionsAsync(true)).status === 'granted') {
      await MediaLibrary.Asset.create(uri);
      return 'photos';
    }
  } catch {
    // some phones refuse a file of this kind: the share sheet can still keep it
  }
  const Sharing: typeof import('expo-sharing') = require('expo-sharing'); // eslint-disable-line @typescript-eslint/no-require-imports
  if (!(await Sharing.isAvailableAsync())) return 'denied';
  await Sharing.shareAsync(uri, { mimeType: type.split(';')[0], dialogTitle: 'Keep the video' });
  return 'shared';
}
