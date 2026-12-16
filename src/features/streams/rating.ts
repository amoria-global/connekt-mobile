/**
 * Rating a live stream (EVT-10), against the two public routes the web viewer already uses:
 *   GET  /public/streams/{eventId}/rating?viewerId=   the average and the caller's own rating
 *   POST /public/streams/{eventId}/rate               { rating 1..5, comment?, viewerId? }
 *
 * The backend identifies the rater by account (the bearer token) or by `viewerId` for a guest, and refuses with
 * action 0 when they have not joined the stream, so every reply is checked for `action`.
 */
import { api } from '@/api/client';

type Envelope<T> = { action?: number; message?: string; data?: T };

export type StreamRating = {
  averageRating: number;
  totalRatings: number;
  userRating: number | null;
  userRatingComment: string | null;
};

export const MAX_RATING_COMMENT = 500;

const path = (eventId: string) => encodeURIComponent(eventId);

export async function fetchStreamRating(eventId: string, viewerId?: string | null): Promise<StreamRating | null> {
  const q = viewerId ? `?viewerId=${encodeURIComponent(viewerId)}` : '';
  const res = await api.get<Envelope<Partial<StreamRating>>>(`/public/streams/${path(eventId)}/rating${q}`);
  if (res?.action !== 1 || !res.data) return null;
  return {
    averageRating: Number(res.data.averageRating) || 0,
    totalRatings: Number(res.data.totalRatings) || 0,
    userRating: res.data.userRating ?? null,
    userRatingComment: res.data.userRatingComment ?? null,
  };
}

export async function submitStreamRating(
  eventId: string,
  rating: number,
  comment: string,
  viewerId?: string | null,
): Promise<StreamRating> {
  const body: { rating: number; comment?: string; viewerId?: string } = { rating };
  const note = comment.trim().slice(0, MAX_RATING_COMMENT);
  if (note) body.comment = note;
  if (viewerId) body.viewerId = viewerId;
  const res = await api.post<Envelope<Partial<StreamRating>>>(`/public/streams/${path(eventId)}/rate`, body);
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'We could not save your rating. Please try again.' };
  }
  return {
    averageRating: Number(res.data?.averageRating) || 0,
    totalRatings: Number(res.data?.totalRatings) || 0,
    userRating: res.data?.userRating ?? rating,
    userRatingComment: res.data?.userRatingComment ?? null,
  };
}
