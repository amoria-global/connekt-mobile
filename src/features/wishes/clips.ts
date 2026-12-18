/**
 * Wish clips (host only): two 90 second slideshows of an event's card wishes, each a different random pick, each
 * downloadable in landscape and portrait. Mirrors the web panel (WishClipsPanel in the dashboard).
 * GET /photographer/events/{id}/wish-clips, POST .../{1|2}/{landscape|portrait} to make one, POST .../shuffle for new
 * random cards, GET .../{1|2}/{format}/download for the MP4.
 */
import { api } from '@/api/client';
import { env } from '@/config/env';
import { storage, StorageKeys } from '@/services/storage';

export type ClipFormat = 'landscape' | 'portrait';
export type FormatStatus = 'NONE' | 'RENDERING' | 'READY' | 'FAILED';

export interface FormatState {
  status: FormatStatus;
  bytes?: number;
  error?: string;
}

export interface Clip {
  clip: 1 | 2;
  created: boolean;
  cardsShown: number;
  secondsPerCard?: number;
  formats: Record<ClipFormat, FormatState>;
}

export interface ClipsState {
  available: boolean;
  cardWishes: number;
  clipSeconds: number;
  clips: Clip[];
}

type Raw = Record<string, unknown>;
type Envelope = { action?: number; message?: string; data?: unknown };

const path = (eventId: string, tail = ''): string => `/photographer/events/${encodeURIComponent(eventId)}/wish-clips${tail}`;

function mapFormat(r: unknown): FormatState {
  const o = (r ?? {}) as Raw;
  const s = String(o.status ?? 'NONE');
  const status: FormatStatus = s === 'RENDERING' || s === 'READY' || s === 'FAILED' ? s : 'NONE';
  return {
    status,
    bytes: typeof o.bytes === 'number' ? o.bytes : undefined,
    error: typeof o.error === 'string' ? o.error : undefined,
  };
}

export function mapClips(data: unknown): ClipsState {
  const d = (data ?? {}) as Raw;
  const list = Array.isArray(d.clips) ? (d.clips as Raw[]) : [];
  const clips: Clip[] = [1, 2].map((no) => {
    const c = list.find((x) => Number(x.clip) === no) ?? {};
    const f = (c.formats ?? {}) as Raw;
    return {
      clip: no as 1 | 2,
      created: c.created === true,
      cardsShown: Number(c.cardsShown) || 0,
      secondsPerCard: typeof c.secondsPerCard === 'number' ? c.secondsPerCard : undefined,
      formats: { landscape: mapFormat(f.landscape), portrait: mapFormat(f.portrait) },
    };
  });
  return { available: d.available !== false, cardWishes: Number(d.cardWishes) || 0, clipSeconds: Number(d.clipSeconds) || 90, clips };
}

function checked(res: Envelope | undefined, fallback: string): unknown {
  if (res?.action !== 1) throw new Error(res?.message || fallback);
  return res.data;
}

export async function loadClips(eventId: string): Promise<ClipsState> {
  return mapClips(checked(await api.get<Envelope>(path(eventId)), 'Could not load the wish clips.'));
}

export async function startClip(eventId: string, clip: number, format: ClipFormat): Promise<ClipsState> {
  return mapClips(checked(await api.post<Envelope>(path(eventId, `/${clip}/${format}`)), 'Could not start this clip.'));
}

export async function shuffleClips(eventId: string): Promise<ClipsState> {
  return mapClips(checked(await api.post<Envelope>(path(eventId, '/shuffle')), 'Could not pick new cards.'));
}

/** "7.1 MB" for a file size. */
export function sizeLabel(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** True while any format is being made, so the screen keeps asking. */
export function anyRendering(s: ClipsState): boolean {
  return s.clips.some((c) => c.formats.landscape.status === 'RENDERING' || c.formats.portrait.status === 'RENDERING');
}

export function fileName(title: string, clip: number, format: ClipFormat): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'event';
  return `${slug}-wish-clip-${clip}-${format}.mp4`;
}

export type SaveResult = 'photos' | 'shared' | 'denied';
export type ShareResult = 'shared' | 'unavailable';

/** Downloads the MP4 into the cache with the sign-in header and returns its local uri. Throws when it fails. */
async function downloadClip(eventId: string, title: string, clip: number, format: ClipFormat): Promise<string> {
  const { cacheDirectory, downloadAsync } = require('expo-file-system/legacy') as typeof import('expo-file-system/legacy'); // eslint-disable-line @typescript-eslint/no-require-imports
  const token = await storage.get(StorageKeys.authToken);
  const uri = `${cacheDirectory ?? ''}${fileName(title, clip, format)}`;
  const res = await downloadAsync(`${env.apiBaseUrl}${path(eventId, `/${clip}/${format}/download`)}`, uri, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status !== 200) throw new Error('Could not download this clip. Please try again.');
  return res.uri;
}

/**
 * Downloads the MP4 and opens the phone's share sheet, so the host can send the video straight to WhatsApp, a client
 * or any other app. Returns 'unavailable' when the phone has no share sheet.
 */
export async function shareClip(eventId: string, title: string, clip: number, format: ClipFormat): Promise<ShareResult> {
  const uri = await downloadClip(eventId, title, clip, format);
  const Sharing: typeof import('expo-sharing') = require('expo-sharing'); // eslint-disable-line @typescript-eslint/no-require-imports
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(uri, { mimeType: 'video/mp4', UTI: 'public.mpeg-4', dialogTitle: 'Share your wish clip' });
  return 'shared';
}

/**
 * Downloads the MP4 with the sign-in header and puts it in the photo library. When photo access is refused it opens
 * the share sheet instead, so the host can still keep the file. Throws with a message when the download fails.
 */
export async function saveClip(eventId: string, title: string, clip: number, format: ClipFormat): Promise<SaveResult> {
  const uri = await downloadClip(eventId, title, clip, format);
  const MediaLibrary: typeof import('expo-media-library') = require('expo-media-library'); // eslint-disable-line @typescript-eslint/no-require-imports
  try {
    const { status } = await MediaLibrary.requestPermissionsAsync(true);
    if (status === 'granted') {
      await MediaLibrary.Asset.create(uri);
      return 'photos';
    }
  } catch {
    // falls through to the share sheet
  }
  const Sharing: typeof import('expo-sharing') = require('expo-sharing'); // eslint-disable-line @typescript-eslint/no-require-imports
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'video/mp4', dialogTitle: 'Save your wish clip' });
    return 'shared';
  }
  return 'denied';
}
