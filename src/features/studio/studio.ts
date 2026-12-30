import { Platform } from 'react-native';
import { create } from 'zustand';
import { cacheDirectory, deleteAsync, EncodingType, writeAsStringAsync } from 'expo-file-system/legacy';

/**
 * The video studio: the same one as on the website (knockout, docs/STUDIO.md), opened in a window of the app, so both have the same colours,
 * crowns, places and cards. It records on the phone; the finished video comes over in pieces and is written to a file here.
 */
export const STUDIO_ORIGIN = 'https://connekyt.com';
export const STUDIO_URL = `${STUDIO_ORIGIN}/studio`;

/** What the video may say about itself. It is handed to the page before it starts and never stands in an address. */
export interface StudioTell { title?: string; day?: string; photo?: string | null; name?: string; words?: string }
export type StudioVideo = { uri: string; name: string; mimeType: string };
/** `camera` means: the studio could not open here, use the phone's own camera. */
export type StudioAnswer = StudioVideo | 'camera' | null;
export interface StudioRequest { tell: StudioTell; max: number; answer: (a: StudioAnswer) => void }

export const useStudioRequest = create<{ request: StudioRequest | null; hosts: number }>(() => ({ request: null, hosts: 0 }));

/** Opens the studio (StudioHost draws it). Where there is no host, as on the web, the phone's own way is used. */
export function openStudio(tell: StudioTell, max: number): Promise<StudioAnswer> {
  const { request, hosts } = useStudioRequest.getState();
  if (Platform.OS === 'web' || hosts === 0) return Promise.resolve('camera');
  request?.answer(null);
  return new Promise((resolve) => {
    const answer = (a: StudioAnswer) => {
      if (useStudioRequest.getState().request?.answer === answer) useStudioRequest.setState({ request: null });
      resolve(a);
    };
    useStudioRequest.setState({ request: { tell, max, answer } });
  });
}

const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
/** What the page is told, as the text of a script: a "<" and the two signs that end a line in JavaScript cannot break out of it. */
const given = (tell: StudioTell, max: number, lang: string): string =>
  JSON.stringify({ lang, max, title: tell.title, day: tell.day, photo: tell.photo ?? undefined, name: tell.name, words: tell.words })
    .replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
export const givenScript = (tell: StudioTell, max: number, lang: string) => `window.__studio=${given(tell, max, lang)};true;`;
/** The same once more when the page says it is there, for an older Android window that runs the first script too late. */
export const giveScript = (tell: StudioTell, max: number, lang: string) => `window.__give&&window.__give(${given(tell, max, lang)});true;`;

export type StudioMessage =
  | { t: 'here' | 'end' | 'failed' | 'close' }
  | { t: 'start'; type?: string; size?: number; all?: number }
  | { t: 'piece'; i: number; data: string };

export function readMessage(raw: string): StudioMessage | null {
  try {
    const m = JSON.parse(raw) as StudioMessage;
    if (!m || typeof m !== 'object') return null;
    if (m.t === 'piece') return Number.isInteger(m.i) && m.i >= 0 && typeof m.data === 'string' && /^[A-Za-z0-9+/=]*$/.test(m.data) ? m : null;
    return ['here', 'end', 'failed', 'close', 'start'].includes(m.t) ? m : null;
  } catch {
    return null;
  }
}

/** A clip of 90 seconds is under 45 MB; more than this is not a clip of ours. */
export const MAX_BYTES = 120 * 1024 * 1024;

/** Writes the pieces one after the other. A piece out of order, or too many bytes, is a failure and not half a video. */
export class ClipWriter {
  private next = 0;
  private all = 0;
  private uri = '';
  private type = 'video/mp4';
  constructor(private now: () => number = Date.now) {}

  async start(m: { type?: string; size?: number; all?: number }): Promise<void> {
    if (!m.all || m.all < 1 || (m.size ?? 0) > MAX_BYTES) throw new Error('not a clip');
    if (this.uri) await deleteAsync(this.uri, { idempotent: true }).catch(() => undefined);
    this.type = m.type === 'video/webm' ? 'video/webm' : 'video/mp4';
    this.next = 0;
    this.all = m.all;
    this.uri = `${cacheDirectory ?? ''}connekyt-wish-${this.now()}.${this.type === 'video/webm' ? 'webm' : 'mp4'}`;
  }

  async piece(i: number, data: string): Promise<void> {
    if (!this.uri || i !== this.next || i >= this.all) throw new Error('out of order');
    await writeAsStringAsync(this.uri, data, { encoding: EncodingType.Base64, ...(i ? { append: true } : {}) });
    this.next += 1;
  }

  end(): StudioVideo {
    if (!this.uri || this.next !== this.all) throw new Error('not whole');
    return { uri: this.uri, name: this.uri.slice(this.uri.lastIndexOf('/') + 1), mimeType: this.type };
  }
}
