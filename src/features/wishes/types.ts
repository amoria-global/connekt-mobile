/**
 * Wishes: short messages or clips viewers leave for an event. The shape mirrors the backend's EventWishDTO
 * (GET /public/events/{id}/wishes, GET /photographer/events/{id}/wishes) and the web's lib/wishes types.
 */
export type WishVisibility = 'public' | 'private';
export type WishStatus = 'pending' | 'approved' | 'hidden';
export type WishType = 'text' | 'video';

export type Wish = {
  id: string;
  type: WishType;
  authorName: string;
  message: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  /** PROCESSING while the video is being converted to MP4, READY once it is, FAILED if it could not be. */
  videoStatus?: 'PROCESSING' | 'READY' | 'FAILED';
  /** The designed wish card (a picture that already carries the words), when the wish is one. */
  cardUrl?: string;
  /** Whole seconds, when the backend knows it. */
  durationSeconds?: number;
  visibility: WishVisibility;
  status: WishStatus;
  createdAt?: string;
  /** When the sender agreed the video may be used on the host's social media pages. Only the host's lists carry it. */
  consentAt?: string;
  /** Sent from this device, so it can be hidden by its sender. */
  mine: boolean;
};

export type WishPage = { items: Wish[]; page: number; totalPages: number; total: number; allowWishInvites?: boolean };

export const MAX_WISH_TEXT = 500;
export const MAX_WISH_VIDEO_SECONDS = 90;
/**
 * The label of the checkbox a sender ticks before a video wish goes. The backend stores this exact sentence with the
 * time as proof of consent, so it must stay identical to EventWishService.VIDEO_CONSENT_TEXT.
 */
export const WISH_VIDEO_CONSENT =
  "I agree that my video may be used, or shown together with other footage from this event, on the host's social media pages as one of the event's memories shared with them.";
export const WISH_VIDEO_CONSENT_MISSING = 'Please tick the box to agree before sending your video.';
