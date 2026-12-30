import { api } from '@/api/client';
import type { ApiEnvelope } from '@/types';
import { appendFile } from '@/utils/upload';
import { forgetLooks, readLook, type QrLook } from './look';

/** Keeping a host's look. The server checks everything again and refuses what phones could not read, in words that can be shown. */
export const CAPTION_MAX = 28;
const at = (eventId: string) => `/customer/events/${encodeURIComponent(eventId)}/qr-design`;
const answer = (r: ApiEnvelope<unknown>): QrLook => {
  if (r?.action !== 1) throw { status: 400, message: r?.message || '' };
  return readLook(r.data);
};
/** The look to begin with, or null when this person did not make the event: they may share its codes and not change them. */
export const loadDesign = (eventId: string): Promise<QrLook | null> => api.get<ApiEnvelope<unknown>>(at(eventId)).then(answer).catch(() => null);

export async function saveDesign(eventId: string, look: QrLook, logo: { uri: string; name?: string; type?: string } | 'keep' | 'remove', forAll: boolean): Promise<QrLook> {
  const form = new FormData();
  if (logo === 'remove') form.append('removeLogo', 'true');
  else if (logo !== 'keep') await appendFile(form, 'logo', { uri: logo.uri, name: logo.name ?? 'logo.jpg', type: logo.type ?? 'image/jpeg' });
  form.append('colour', look.colour);
  form.append('shape', look.shape);
  form.append('caption', look.caption ?? '');
  form.append('forAll', String(forAll));
  const saved = answer(await api.post<ApiEnvelope<unknown>>(at(eventId), form));
  forgetLooks();
  return saved;
}
export async function resetDesign(eventId: string, forAll: boolean): Promise<QrLook> {
  const look = answer(await api.delete<ApiEnvelope<unknown>>(`${at(eventId)}?forAll=${forAll}`));
  forgetLooks();
  return look;
}
