import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { api } from '@/api/client';
import { env } from '@/config/env';
import { storage, StorageKeys } from '@/services/storage';
import type { ApiEnvelope, ApiError } from '@/types';
import type { CaseLook, Deal, Lang, NoDeal } from './model';

function data<T>(res: ApiEnvelope<T> | null | undefined): T {
  if (res?.action !== 1 || res.data == null) throw { status: 400, message: res?.message || '' } satisfies ApiError;
  return res.data;
}

export const dealOfEvent = async (eventId: string) => data(await api.get<ApiEnvelope<Deal | NoDeal>>(`/contracts/event/${eventId}`));
export const dealById = async (id: string) => data(await api.get<ApiEnvelope<Deal>>(`/contracts/${id}`));
/** An older server does not know contracts, and a shared workspace may not see them: then there is simply nothing to show. */
export const dealOrNothing = (eventId: string): Promise<Deal | NoDeal | null> => dealOfEvent(eventId).catch(() => null);
export const casesOrNothing = async (eventId: string): Promise<CaseLook | null> => {
  try { return data(await api.get<ApiEnvelope<CaseLook>>(`/booking-cases/event/${eventId}`)); } catch { return null; }
};

export const signDeal = async (d: Deal, name: string, language: Lang, portfolio: boolean | null) =>
  data(await api.post<ApiEnvelope<Deal>>(`/contracts/${d.id}/sign`, { name, language, sha256: d.sha256, read: true, adult: true, electronic: true, portfolio }));
export const setPortfolio = async (d: Deal, ok: boolean) => data(await api.put<ApiEnvelope<Deal>>(`/contracts/${d.id}/portfolio`, { ok }));

export const cancelBooking = async (eventId: string, reason: string, note: string, percent: number) => data(await api.post<ApiEnvelope<CaseLook>>(`/booking-cases/event/${eventId}/cancel`, { reason, note, percent }));
export const complain = async (eventId: string, reason: string, note: string) => data(await api.post<ApiEnvelope<CaseLook>>(`/booking-cases/event/${eventId}/complaint`, { reason, note }));
export const answerCase = async (id: string, text: string) => data(await api.post<ApiEnvelope<CaseLook>>(`/booking-cases/${id}/answer`, { text }));
export const withdrawCase = async (id: string) => data(await api.post<ApiEnvelope<CaseLook>>(`/booking-cases/${id}/withdraw`, {}));

/** The answer got lost on the way (no connection, a timeout, a broken server), so nobody may say that nothing happened. */
export const isUnsure = (e: unknown): boolean => { const s = (e as ApiError | null)?.status; return typeof s !== 'number' || s === 0 || s === 408 || s >= 500; };

/** Fetches the printed copy and hands it to the phone: save it, print it or send it on. */
export async function sharePdf(d: Deal, language: Lang): Promise<void> {
  const token = await storage.get(StorageKeys.authToken);
  const target = `${FileSystem.cacheDirectory}Connekyt_${d.number.replace(/[^\w-]/g, '')}.pdf`;
  const res = await FileSystem.downloadAsync(`${env.apiBaseUrl}/contracts/${d.id}/pdf?lang=${language}`, target, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (res.status !== 200) { await FileSystem.deleteAsync(target, { idempotent: true }).catch(() => undefined); throw new Error(String(res.status)); }
  if (!(await Sharing.isAvailableAsync())) throw new Error('sharing');
  await Sharing.shareAsync(res.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
