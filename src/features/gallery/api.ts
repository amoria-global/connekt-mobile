/**
 * Galleries / Albums.
 * - Client list:        GET  /customer/albums         (rich client album API)
 * - Photographer list:  GET  /photographer/albums
 * - Album detail:       GET  /customer/albums/{id}    (images + lock/payment)
 * - Unlock paid album:  POST /customer/albums/{id}/unlock
 * Image URLs come back absolute from the backend.
 */
import { api, requireOk } from '@/api/client';
import { env } from '@/config/env';
import type { PickedImage } from '@/services/imagePicker';
import type { ApiError, ApiEnvelope, ID } from '@/types';
import { appendFile } from '@/utils/upload';
import { encodeImageUrl, galleryThumbUrl } from './imageUrls';

export function normalizeImageUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'null' || trimmed.includes('/null')) return undefined;

  const backendRoot = env.apiBaseUrl.replace(/\/api\/remote\/?$/, '');

  if (/^https?:\/\//i.test(trimmed)) {
    const OLD_IP = 'http://197.243.24.101';
    if (trimmed.startsWith(OLD_IP)) {
      return encodeImageUrl(trimmed.replace(OLD_IP, backendRoot));
    }
    return encodeImageUrl(trimmed);
  }

  if (trimmed.startsWith('/')) {
    return encodeImageUrl(`${backendRoot}${trimmed}`);
  }

  return encodeImageUrl(`${backendRoot}/${trimmed}`);
}

export type GalleryItem = {
  id: ID;
  name: string;
  coverPhoto?: string;
  /** The original behind `coverPhoto` when that is a thumbnail, to fall back to. */
  coverFull?: string;
  photoCount?: number;
  /** Some of its pictures, the cover first, for a pile of prints. */
  previews?: string[];
  eventId?: string;
  locked?: boolean;
  /**
   * True when this album is a content-library album (carries a
   * `contentApprovalStatus`). The Albums tab hides these — they live in
   * the Content tab instead.
   */
  isContent?: boolean;
  /** Album kind label when the backend provides it (Event / Personal / Content). */
  kind?: string;
  /** Event day (yyyy-MM-dd) and delivery day, only when the API sent them. */
  date?: string;
  receivedDate?: string;
  /** Who shot it, on the lists that name them (the client's). */
  photographer?: string;
  eventLocation?: string;
  /** A photographer's own list: what decides whether buyers can find the album on Find my photos. */
  isStandalone?: boolean;
  isFreeAlbum?: boolean;
  faceRecognitionEnabled?: boolean;
  /** Opens the album for whoever has it, on the lists that carry it (the client's). */
  shareCode?: string;
};

export type AlbumImage = { id: ID; url?: string; fullUrl?: string; caption?: string };

export type AlbumDetail = GalleryItem & {
  images: AlbumImage[];
  amountDue?: number;
  currency?: string;
  /** Event this album belongs to — names the archive handoff to mint. */
  eventId?: string;
  currencyId?: string;
  /**
   * Configured price to restore this album, set only while it's locked.
   * Distinct from `amountDue`, which is the event's booking balance — showing
   * that as the restore price was quoting people their whole photography fee.
   */
  archiveFee?: number;
  archiveCurrency?: string;
  /** When the album was archived (locked), ISO. Set only while it is archived. */
  lockedAt?: string;
  photographer?: string;
  photographerAvatar?: string;
  /** The rest of the booking is not paid yet: small copies to look at, originals and downloads with the payment. */
  rest?: { due?: number; currency?: string; by?: string };
  /** Content-album review state (only set for content albums). */
  approvalStatus?: ContentApprovalStatus;
  /** Reviewer's note when the content album was rejected / needs changes. */
  approvalComment?: string;
  categoryLabel?: string;
  /** Find My Photos sharing: the code behind the share link and whether the album is live there (photographer reads only). */
  inviteCode?: string;
  accessCode?: string;
  /** Free albums: PUBLIC opens with the link alone, PRIVATE needs the access code. */
  freeAccessMode?: 'PRIVATE' | 'PUBLIC';
  recipientEmail?: string;
  isFreeAlbum?: boolean;
  /** An album that belongs to no event. A paid one is published, never sent to a client (the server refuses it). */
  isStandalone?: boolean;
  faceRecognitionEnabled?: boolean;
};

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
const num = (v: unknown) => (typeof v === 'number' && !Number.isNaN(v) ? v : undefined);

/** A thumbnail where there is one: an original may need a session, and is heavy. */
function previewsOf(r: Raw, cover?: string): string[] {
  const rest = (Array.isArray(r.images) ? (r.images as (Raw | string)[]) : []).slice(0, 6).map((i) => (typeof i === 'string' ? i : str(i.thumbUrl) ?? str(i.fileUrl)));
  return [cover, ...rest.map((u) => normalizeImageUrl(u))].filter((u, i, all): u is string => !!u && all.indexOf(u) === i).slice(0, 4);
}

function mapGallery(r: Raw): GalleryItem {
  const isContent = !!str(r.contentApprovalStatus);
  const rawCover =
    str(r.thumbnail) ??
    str(r.thumbnailUrl) ??
    str(r.coverPhoto) ??
    str(r.coverImage) ??
    str(r.fileUrl) ??
    str(r.url);
  const cover = normalizeImageUrl(rawCover);
  const coverThumb = galleryThumbUrl(cover);
  return {
    id: String(r.id ?? ''),
    name: str(r.title) ?? str(r.name) ?? 'Album',
    coverPhoto: coverThumb ?? cover,
    coverFull: coverThumb ? cover : undefined,
    // The album list sends `imageCount` (GalleryResponseDTO). Reading only photoCount made every album say "0 photos".
    photoCount: num(r.imageCount) ?? num(r.photoCount) ?? num(r.photosCount),
    previews: previewsOf(r, coverThumb ?? cover),
    eventId: str(r.eventId),
    locked: r.isLocked === true || r.locked === true,
    isContent,
    kind: isContent ? 'Content' : str(r.albumType) ?? str(r.kind),
    date: str(r.date) ?? str(r.eventDate),
    receivedDate: str(r.receivedDate) ?? str(r.createdAt),
    photographer: str(r.photographer) ?? str(r.photographerName),
    eventLocation: str(r.eventLocation),
    isStandalone: r.albumType === 'standalone' || r.standalone === true || r.isStandalone === true,
    isFreeAlbum: r.freeAlbum === true || r.isFreeAlbum === true,
    faceRecognitionEnabled: r.faceRecognitionEnabled === true,
    shareCode: str(r.shareCode),
  };
}

/**
 * Normal (event / personal) albums only — the Albums tab. Filters out
 * content-library albums, which live in the Content tab. Web parity:
 * salo-run's Albums view excludes content albums from the main list.
 */
export async function listAlbums(role?: string | boolean): Promise<GalleryItem[]> {
  const all = await listGalleries(role);
  return all.filter((a) => !a.isContent);
}

export async function listGalleries(role?: string | boolean): Promise<GalleryItem[]> {
  const isPhotographer = role === true || role === 'Photographer';
  const isCoordinator = role === 'Coordinator';
  const path = isPhotographer
    ? '/photographer/albums'
    : isCoordinator
    ? '/coordinator/galleries'
    : '/customer/albums';
  // A refused read is HTTP 200 with action 0; read as an empty list it said there were no albums.
  const res = requireOk(await api.get<ApiEnvelope<Raw[]>>(path));
  const data = Array.isArray(res?.data) ? res.data : [];
  return data.map(mapGallery).filter((g) => g.id);
}

// --- Content albums (photographer stock library) -------------------------

export type ContentApprovalStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export type ContentAlbumItem = GalleryItem & {
  approvalStatus?: ContentApprovalStatus;
  categoryLabel?: string;
  approvalComment?: string;
};

/**
 * Content/library albums the photographer has authored. Web parity
 * (salo-run ContentAlbumsTab): there's no dedicated content GET endpoint
 * yet, so we reuse `/photographer/albums` and keep only rows that carry a
 * `contentApprovalStatus` — that flag is what marks an album as a
 * content-library album rather than a client event album.
 */
export async function listContentAlbums(): Promise<ContentAlbumItem[]> {
  const res = await api.get<ApiEnvelope<Raw[]>>('/photographer/albums');
  const data = Array.isArray(res?.data) ? res.data : [];
  return data
    .map((r) => ({
      ...mapGallery(r),
      approvalStatus: str(r.contentApprovalStatus) as ContentApprovalStatus | undefined,
      categoryLabel: str(r.contentCategoryLabel) ?? str(r.contentCategory),
      approvalComment: str(r.contentApprovalComment),
    }))
    .filter((a) => a.id && a.approvalStatus);
}

export async function getAlbum(id: string, role?: string | boolean): Promise<AlbumDetail> {
  const isPhotographer = role === true || role === 'Photographer';
  const isCoordinator = role === 'Coordinator';
  const path = isPhotographer
    ? `/photographer/albums/${encodeURIComponent(id)}`
    : isCoordinator
    ? `/coordinator/galleries/${encodeURIComponent(id)}`
    : `/customer/albums/${encodeURIComponent(id)}`;
  const res = await api.get<ApiEnvelope<Raw>>(path);
  const d = (res?.data ?? {}) as Raw;
  const rawImages = Array.isArray(d.images) ? (d.images as Raw[]) : [];
  const payment = (d.payment ?? {}) as Raw;
  return {
    ...mapGallery(d),
    photographer: str(d.photographer) ?? str(d.photographerName),
    photographerAvatar: normalizeImageUrl(str(d.photographerAvatar) ?? str(d.avatar)),
    amountDue: num(payment.amountDue) ?? num(d.amountDue),
    currency: str(payment.currency) ?? str(d.currency),
    eventId: str(d.eventId) ?? str(payment.eventId),
    currencyId: str(payment.currencyId) ?? str(d.currencyId),
    rest: d.downloadsLocked === true ? { due: num(d.balanceDue), currency: str(d.balanceCurrency), by: str(d.balanceDueDate) } : undefined,
    archiveFee: num(d.archiveFee),
    archiveCurrency: str(d.archiveCurrency),
    lockedAt: str(d.lockedAt),
    approvalStatus: str(d.contentApprovalStatus) as ContentApprovalStatus | undefined,
    approvalComment: str(d.contentApprovalComment),
    categoryLabel: str(d.contentCategoryLabel) ?? str(d.contentCategory) ?? str(d.category),
    inviteCode: str(d.inviteCode),
    accessCode: str(d.accessCode),
    freeAccessMode: d.freeAccessMode === 'PUBLIC' ? 'PUBLIC' : d.freeAccessMode === 'PRIVATE' ? 'PRIVATE' : undefined,
    recipientEmail: str(d.recipientEmail),
    isFreeAlbum: d.freeAlbum === true || d.isFreeAlbum === true || d.albumType === 'free',
    isStandalone: d.albumType === 'standalone' || d.standalone === true || d.isStandalone === true,
    faceRecognitionEnabled: d.faceRecognitionEnabled === true,
    images: rawImages
      .map((i) => {
        const rawThumb = str(i.thumbnailUrl) ?? str(i.thumbnail) ?? str(i.previewUrl);
        const rawOriginal = str(i.fileUrl) ?? str(i.url) ?? str(i.filePath) ?? str(i.path);
        const bestUrl = rawThumb || rawOriginal;
        const original = normalizeImageUrl(rawOriginal || bestUrl) ?? '';
        // No thumbnail field comes with an album's photos, and the original of a paid album is refused
        // without a login, so point the grid at the public thumbnail the backend derives from the name.
        const thumb = normalizeImageUrl(rawThumb) ?? galleryThumbUrl(original);
        return {
          id: String(i.id ?? ''),
          url: thumb ?? normalizeImageUrl(bestUrl) ?? '',
          fullUrl: original,
          caption: str(i.caption),
        };
      })
      .filter((i) => i.id && i.url),
  };
}

export async function unlockAlbum(id: string): Promise<void> {
  const res = await api.post<ApiEnvelope<Raw>>(`/customer/albums/${encodeURIComponent(id)}/unlock`);
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not unlock this album.' } satisfies ApiError;
  }
}

// --- Photographer album management ---------------------------------------

export type AlbumCategory = { value: string; label: string };

/** Content-album categories (enum name + display label). */
export async function listAlbumCategories(): Promise<AlbumCategory[]> {
  const res = await api.get<ApiEnvelope<Raw>>('/photographer/albums/content/categories');
  const cats = (res?.data as Raw)?.categories;
  if (!Array.isArray(cats)) return [];
  return cats
    .map((c) => {
      if (typeof c === 'string') return { value: c, label: c };
      const r = c as Raw;
      const value = str(r.name) ?? str(r.value) ?? str(r.id);
      return value ? { value, label: str(r.label) ?? str(r.name) ?? value } : null;
    })
    .filter((c): c is AlbumCategory => !!c);
}

export type CreateAlbumInput = {
  title: string;
  description?: string;
  category: string; // enum name
  pricePerImage: number;
  currencyId: string;
  cover?: PickedImage | null;
  images: PickedImage[];
};

/**
 * Creates a paid content album (web parity: POST /photographer/albums/content), then sends the other photos one by one. All of them in
 * one request went over the server's 50 MB limit as soon as the photos were good ones.
 */
export async function createContentAlbum(input: CreateAlbumInput): Promise<{ id: string; failed: PhotoUpload['failed'] }> {
  const form = new FormData();
  form.append('title', input.title.trim());
  if (input.description) form.append('description', input.description);
  form.append('category', input.category);
  form.append('pricePerImage', String(input.pricePerImage));
  form.append('currencyId', input.currencyId);
  // Cross-platform file parts (real Blob on web, RN object on native).
  if (input.cover) await appendFile(form, 'coverImage', input.cover);
  const [first, ...rest] = input.images;
  if (first) await appendFile(form, 'images', first);

  const res = await api.post<ApiEnvelope<Raw>>('/photographer/albums/content', form);
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not create the album.' } satisfies ApiError;
  }
  const id = String((res.data as Raw | undefined)?.id ?? '');
  return { id, failed: rest.length ? (await addAlbumImages(id, rest)).failed : [] };
}

// ────── Normal album creation (Event / Personal PAID / Personal FREE) ────
//
// Web parity (salo-run photographer create-album modal):
//   Event album    → POST /photographer/albums          (+ eventId)
//   Personal PAID  → POST /photographer/albums/paid      (pricePerImage, currencyId)
//   Personal FREE  → POST /photographer/albums/free       (recipientEmail, …)
//                    then POST /photographer/albums/{id}/send-free
// In every case photos are uploaded afterwards via addAlbumImages().

export type AlbumCreateResult = {
  id: string;
  accessCode?: string;
  inviteCode?: string;
  /** Paid personal albums are published to Find My Photos on creation, as on the web. */
  published?: boolean;
  /** Faces the server indexed while publishing. 0 means published, but a face search will find nothing yet. */
  facesIndexed?: number;
  /** A large album is indexed in the background: it is published, and this says how far the server has got. */
  indexing?: { total: number; done: number };
  /** Why publishing did not happen. The album exists either way; the screen offers "Retry publishing", never a re-upload. */
  publishFailure?: PublishFailure;
};

/** A publish that did not finish, in words a photographer can act on. */
export type PublishFailure = {
  kind: 'credits' | 'timeout' | 'other';
  message: string;
  /** Face-index credits the album needs and the balance, when the server said so (402). */
  needed?: number;
  balance?: number;
};

/** The publish request indexes every photo before it answers, so it gets longer than the 20 s default. The proxy cuts it at 60 s. */
export const PUBLISH_TIMEOUT_MS = 65_000;

/** Turns whatever a failed publish threw into one friendly failure. Pure, so every branch is tested. */
export function describePublishFailure(e: unknown): PublishFailure {
  const err = (e ?? {}) as Partial<ApiError>;
  const body = (err.body ?? {}) as Record<string, unknown>;
  const needed = typeof body.needed === 'number' ? body.needed : undefined;
  const balance = typeof body.balance === 'number' ? body.balance : undefined;
  if (err.status === 402 || body.code === 'INSUFFICIENT_AI_CREDITS') {
    const n = needed != null ? ` You need ${needed} credit${needed === 1 ? '' : 's'}${balance != null ? ` and have ${balance}` : ''}.` : '';
    return { kind: 'credits', needed, balance, message: `Not enough credits to prepare these photos for Find my photos.${n} Top up, then retry.` };
  }
  if (err.status === 408 || err.status === 504 || err.status === 502) {
    return {
      kind: 'timeout',
      message: 'Preparing the photos is taking longer than usual. It keeps going on our side. Tap Retry publishing in a minute to check.',
    };
  }
  if (err.status === 0) {
    return { kind: 'other', message: 'We lost the connection before the photos were published. Check your internet and tap Retry publishing.' };
  }
  return { kind: 'other', message: err.message?.trim() || 'The album is saved but could not be published to Find my photos. Tap Retry publishing.' };
}

async function postAlbum(path: string, fields: Record<string, string | undefined>): Promise<AlbumCreateResult> {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    if (v != null && v !== '') form.append(k, v);
  }
  const res = await api.post<ApiEnvelope<Raw>>(path, form);
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not create the album.' } satisfies ApiError;
  }
  const d = (res?.data ?? {}) as Raw;
  const id = str(d.id) ?? str(d.albumId) ?? '';
  if (!id) throw { status: 400, message: 'Album created but no id was returned.' } satisfies ApiError;
  return { id, accessCode: str(d.accessCode), inviteCode: str(d.inviteCode) };
}

export async function createEventAlbum(input: {
  eventId: string;
  title: string;
  description?: string;
  category?: string;
  images?: PickedImage[];
  onProgress?: (done: number, total: number) => void;
}): Promise<AlbumCreateResult> {
  const res = await postAlbum('/photographer/albums', {
    title: input.title.trim(),
    description: input.description,
    category: input.category,
    eventId: input.eventId,
  });
  return finishAlbum(res, input.images ?? [], undefined, input);
}

export async function createPaidAlbum(input: {
  title: string;
  description?: string;
  category?: string;
  location?: string;
  date?: string;
  pricePerImage: string;
  currencyId: string;
  images?: PickedImage[];
  /** Lets the screen say what is happening: the photos go up first, then publishing indexes them. */
  onStage?: (stage: 'uploading' | 'publishing') => void;
  onProgress?: (done: number, total: number) => void;
}): Promise<AlbumCreateResult> {
  const res = await postAlbum('/photographer/albums/paid', {
    title: input.title.trim(),
    description: input.description,
    category: input.category,
    location: input.location,
    date: input.date,
    pricePerImage: input.pricePerImage,
    currencyId: input.currencyId,
  });
  return finishAlbum(res, input.images ?? [], { pricePerImage: input.pricePerImage, currencyId: input.currencyId }, input);
}

export async function createFreeAlbum(input: {
  title: string;
  description?: string;
  category?: string;
  location?: string;
  date?: string;
  /** PRIVATE (default): access code required. PUBLIC: anyone with the link. */
  accessMode?: 'PRIVATE' | 'PUBLIC';
  /** Private only, optional: the code is emailed to this one person and only they can open the album. */
  recipientEmail?: string;
  maxFreeDownloads?: string;
  pricePerExtraImage?: string;
  currencyId?: string;
  images?: PickedImage[];
  onProgress?: (done: number, total: number) => void;
}): Promise<AlbumCreateResult> {
  const fields: Record<string, string | undefined> = {
    title: input.title.trim(),
    description: input.description,
    category: input.category,
    location: input.location,
    date: input.date,
    accessMode: input.accessMode ?? 'PRIVATE',
    recipientEmail: input.recipientEmail?.trim() || undefined,
    maxFreeDownloads: input.maxFreeDownloads,
  };
  // Currency only matters when there's actually a per-extra price to charge.
  if (input.pricePerExtraImage) {
    fields.pricePerExtraImage = input.pricePerExtraImage;
    fields.currencyId = input.currencyId;
  }
  const res = await postAlbum('/photographer/albums/free', fields);
  // Email the invite + access code to the one recipient (best-effort). A public album, or a private one
  // shared by code, has nobody to email.
  if (fields.recipientEmail && fields.accessMode !== 'PUBLIC') {
    try {
      await api.post(`/photographer/albums/${encodeURIComponent(res.id)}/send-free`, {});
    } catch {
      /* the album still exists; the photographer can resend from detail */
    }
  }
  return finishAlbum(res, input.images ?? [], undefined, input);
}

/**
 * Switch a free album between private (access code, optionally emailed to one person) and public (the link alone).
 * The server replaces the code or link, so the previous one stops working at once, and returns the new one.
 */
export async function changeFreeAlbumAccess(
  albumId: string,
  accessMode: 'PRIVATE' | 'PUBLIC',
  recipientEmail?: string,
): Promise<{ accessCode?: string; recipientEmail?: string }> {
  const res = await api.put<ApiEnvelope<Raw>>(`/photographer/albums/free/${encodeURIComponent(albumId)}/access`, {
    accessMode,
    recipientEmail: accessMode === 'PRIVATE' ? recipientEmail?.trim() ?? '' : '',
  });
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not change the album access.' } satisfies ApiError;
  }
  const d = (res?.data ?? {}) as Raw;
  return { accessCode: str(d.accessCode), recipientEmail: str(d.recipientEmail) };
}

export type PhotoUpload = { sent: PickedImage[]; failed: { image: PickedImage; message: string }[] };

/** Sends photos one at a time and says which ones did not make it. One refused photo never stops the others. */
export async function addAlbumImages(
  albumId: string,
  images: PickedImage[],
  onProgress?: (done: number, total: number) => void,
): Promise<PhotoUpload> {
  const out: PhotoUpload = { sent: [], failed: [] };
  for (const [i, img] of images.entries()) {
    onProgress?.(i, images.length);
    try {
      const form = new FormData();
      await appendFile(form, 'file', img);
      const res = await api.post<ApiEnvelope<Raw>>(`/photographer/albums/${encodeURIComponent(albumId)}/images`, form);
      // A refused photo (too small, unsupported, album full) comes back as HTTP 200 with action 0.
      if (res?.action === 1) out.sent.push(img);
      else out.failed.push({ image: img, message: res?.message || 'One of the photos could not be uploaded.' });
    } catch (e) {
      out.failed.push({ image: img, message: (e as ApiError)?.message || 'The connection dropped while sending this photo.' });
    }
  }
  return out;
}

export type AlbumPublishTerms = { pricePerImage: string; currencyId: string };

/** The album exists, but some of its photos did not go up. Carries what is needed to finish that same album. */
export class AlbumPhotosMissing extends Error {
  constructor(
    readonly album: AlbumCreateResult,
    readonly upload: PhotoUpload,
    readonly terms?: AlbumPublishTerms,
  ) {
    super(upload.failed[0]?.message ?? 'Some photos were not uploaded.');
  }
}

type FinishOptions = { onStage?: (stage: 'uploading' | 'publishing') => void; onProgress?: (done: number, total: number) => void };

/**
 * Puts photos into an album that already exists and, for a paid one, publishes it. Used right after creating an album and again
 * by "Try again", which passes only the photos that are missing, so a second album is never made.
 */
export async function finishAlbum(
  album: AlbumCreateResult,
  images: PickedImage[],
  terms?: AlbumPublishTerms,
  opts: FinishOptions = {},
): Promise<AlbumCreateResult> {
  if (images.length > 0) {
    opts.onStage?.('uploading');
    const upload = await addAlbumImages(album.id, images, opts.onProgress);
    if (upload.failed.length > 0) throw new AlbumPhotosMissing(album, upload, terms);
  }
  if (!terms) return album;
  opts.onStage?.('publishing');
  // A paid personal album is published to Find My Photos as soon as its photos are up, so buyers can search it.
  // The album exists either way. A failure is returned, never swallowed: the screen shows it with "Retry publishing"
  // (publish only, no re-upload), so an album never silently stays invisible.
  try {
    const pub = await publishAlbumToFaceSearch(album.id, terms);
    return { ...album, inviteCode: pub.inviteCode ?? album.inviteCode, published: true, facesIndexed: pub.facesIndexed, indexing: pub.indexing };
  } catch (e) {
    return { ...album, publishFailure: describePublishFailure(e) };
  }
}

/** Deletes an album the photographer owns. */
export async function deleteAlbum(id: string): Promise<void> {
  const res = await api.delete<ApiEnvelope<Raw>>(`/photographer/albums/${encodeURIComponent(id)}`);
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not delete the album.' } satisfies ApiError;
  }
}

/** Takes an album out of the list of the person it was sent to, for good (the web's Remove album). */
export async function removeMyAlbum(id: string): Promise<void> {
  const res = await api.delete<ApiEnvelope<Raw>>(`/customer/albums/${encodeURIComponent(id)}`);
  if (res?.action !== 1) throw { status: 400, message: res?.message || '' } satisfies ApiError;
}

/** Removes one photo from an album the photographer owns (the web's remove photo, `DELETE /photographer/albums/{id}/images/{imageId}`). */
export async function deleteAlbumImage(albumId: string, imageId: string): Promise<void> {
  const res = await api.delete<ApiEnvelope<Raw>>(`/photographer/albums/${encodeURIComponent(albumId)}/images/${encodeURIComponent(imageId)}`);
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not remove the photo.' } satisfies ApiError;
  }
}

// ────── Album lifecycle (Send / Publish / Submit) ───────────────────────
//
// Mirrors PhotographerAlbumController:
//   POST /photographer/albums/{id}/send            → email link to client
//   POST /photographer/albums/{id}/publish         → publish to Face-AI search
//   POST /photographer/albums/content/{id}/submit  → content album review

export async function sendAlbumToClient(albumId: string): Promise<void> {
  const res = await api.post<ApiEnvelope<Raw>>(
    `/photographer/albums/${encodeURIComponent(albumId)}/send`,
    {},
  );
  if (res?.action !== 1) {
    throw {
      status: 400,
      message: res?.message || 'Could not send the album to the client.',
    } satisfies ApiError;
  }
}

/** Publishes to Find My Photos and returns the invite code the share link and QR are built from. */
export async function publishAlbumToFaceSearch(
  albumId: string,
  opts?: { pricePerImage?: string; currencyId?: string },
): Promise<{ inviteCode?: string; facesIndexed?: number; indexing?: { total: number; done: number } }> {
  const body: Record<string, unknown> = {};
  const price = opts?.pricePerImage ? parseFloat(opts.pricePerImage) : 0;
  if (price > 0 && opts?.currencyId) {
    body.pricePerImage = price;
    body.currencyId = opts.currencyId;
  }
  const res = await api.post<ApiEnvelope<Raw>>(`/photographer/albums/${encodeURIComponent(albumId)}/publish`, body, { timeoutMs: PUBLISH_TIMEOUT_MS });
  if (res?.action !== 1) {
    throw {
      status: 400,
      message: res?.message || 'Could not publish the album.',
    } satisfies ApiError;
  }
  const d = (res?.data ?? {}) as Raw;
  // A large album comes back published but still being indexed in the background (the server cannot finish it inside one request).
  const indexing = d.indexing === true ? { total: num(d.indexingTotal) ?? 0, done: num(d.indexingDone) ?? 0 } : undefined;
  return { inviteCode: str(d.inviteCode), facesIndexed: num(d.facesIndexed), indexing };
}

/** Makes sure an album has an invite code to share (the web asks for one before opening Face AI). */
export async function ensureAlbumInviteCode(albumId: string): Promise<string | undefined> {
  const res = await api.post<ApiEnvelope<Raw>>(`/photographer/albums/${encodeURIComponent(albumId)}/invite-code`, {});
  if (res?.action !== 1) return undefined;
  const d = res?.data as unknown;
  if (typeof d === 'string') return d || undefined;
  const o = (d ?? {}) as Raw;
  return str(o.inviteCode) ?? str(o.code);
}

export async function submitContentAlbum(albumId: string): Promise<void> {
  const res = await api.post<ApiEnvelope<Raw>>(
    `/photographer/albums/content/${encodeURIComponent(albumId)}/submit`,
    {},
  );
  if (res?.action !== 1) {
    throw {
      status: 400,
      message: res?.message || 'Could not submit the album for review.',
    } satisfies ApiError;
  }
}

// ────── Face-scan / AWS Rekognition index ───────────────────────────────
//
// When a photographer uploads photos to an album, the backend kicks off
// AWS Rekognition to index faces in each image. The resulting "face
// collection" is what powers the public face-search endpoint that
// clients use to find their own photos. This helper surfaces the
// indexing status so a photographer can verify their album is
// face-searchable.

export type AlbumFaceStatus = {
  albumId: string;
  eventId?: string;
  isPublished?: boolean;
  galleryImageCount: number;
  eventMediaCount?: number;
  /** Face collection metadata from Rekognition (faceCount, status). */
  collection?: {
    faceCount?: number;
    status?: string;
    error?: string;
    message?: string;
  };
  message?: string;
  /** Background indexing of a large album, when the server runs it that way. */
  indexing?: { status: 'INDEXING' | 'DONE' | 'FAILED'; total: number; done: number };
};

export async function getAlbumFaceStatus(albumId: string): Promise<AlbumFaceStatus> {
  const res = await api.get<ApiEnvelope<Raw>>(
    `/photographer/albums/${encodeURIComponent(albumId)}/face-status`,
  );
  const d = (res?.data ?? {}) as Raw;
  const col = (d.collection ?? {}) as Raw;
  const num = (v: unknown) => (typeof v === 'number' && !Number.isNaN(v) ? v : undefined);
  return {
    albumId,
    eventId: str(d.eventId),
    isPublished: d.isPublished === true,
    galleryImageCount: num(d.galleryImageCount) ?? 0,
    eventMediaCount: num(d.eventMediaCount),
    collection: col
      ? {
          faceCount: num(col.faceCount) ?? num(col.totalFaces),
          status: str(col.status),
          error: str(col.error),
          message: str(col.message),
        }
      : undefined,
    message: str(res?.message),
    indexing: parseIndexing(d.indexing),
  };
}

function parseIndexing(v: unknown): AlbumFaceStatus['indexing'] {
  if (!v || typeof v !== 'object') return undefined;
  const r = v as Raw;
  const status = r.status === 'INDEXING' || r.status === 'DONE' || r.status === 'FAILED' ? r.status : undefined;
  if (!status) return undefined;
  return { status, total: num(r.total) ?? 0, done: num(r.done) ?? 0 };
}
