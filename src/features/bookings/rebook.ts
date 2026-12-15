/**
 * Rebooking after a photographer declines. The event already exists, so the client only picks another photographer and a
 * package; nothing about the event is typed again. The same three routes the web rebook wizard uses.
 */
import { api } from '@/api/client';
import type { ApiError } from '@/types';

export type RebookPackage = { id: string; name: string; price: number; currency?: string };
export type RebookCandidate = {
  id: string;
  name: string;
  address?: string;
  rating?: number;
  packages: RebookPackage[];
  /** The package the server suggests for this event. */
  suggestedPackageId?: string;
  /** The photographer works in this event's category. */
  categoryMatch: boolean;
};
export type RebookOptions = { escrowPercentage: number; notes: string; candidates: RebookCandidate[] };

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {});
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined);
const num = (v: unknown): number | undefined => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

export function candidateFrom(raw: unknown, suggestedPackageId?: string, categoryMatch = false): RebookCandidate {
  const p = rec(raw);
  const pkgs = Array.isArray(p.packages) ? p.packages : [];
  return {
    id: String(p.id ?? ''),
    name: `${str(p.firstName) ?? ''} ${str(p.lastName) ?? ''}`.trim() || 'Photographer',
    address: str(p.address),
    rating: num(p.rating),
    packages: pkgs
      .map((k) => rec(k))
      .filter((k) => k.id)
      .map((k) => ({
        id: String(k.id),
        name: str(k.packageName) ?? 'Package',
        price: num(k.price) ?? 0,
        currency: str(k.currencyAbbreviation),
      })),
    suggestedPackageId,
    categoryMatch,
  };
}

function refused(res: { message?: string } | null | undefined, fallback: string): ApiError {
  return { status: 400, message: res?.message || fallback } satisfies ApiError;
}

/** Photographers matched to the event's preferences, with the server's suggested package for each. */
export async function getRebookOptions(eventId: string): Promise<RebookOptions> {
  const res = await api.get<{ action?: number; message?: string; data?: unknown }>(
    `/customer/events/${encodeURIComponent(eventId)}/rebook-recommendations`,
  );
  const d = rec(res?.data);
  if (!res || !res.data) throw refused(res, 'Could not load photographers for this event.');
  const recs = Array.isArray(d.recommendations) ? d.recommendations : [];
  return {
    escrowPercentage: num(d.escrowPercentage) ?? 50,
    notes: str(d.notes) ?? '',
    candidates: recs.map((r) => {
      const x = rec(r);
      return candidateFrom(x.photographer, str(x.recommendedPackageId), x.categoryMatch === true);
    }),
  };
}

/** Every available photographer, for when the matches are not enough. */
export async function browseRebookPhotographers(eventId: string, search?: string): Promise<RebookCandidate[]> {
  const q = search?.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
  const res = await api.get<{ action?: number; message?: string; data?: unknown }>(
    `/customer/events/${encodeURIComponent(eventId)}/rebook-browse?page=0&size=24${q}`,
  );
  const content = rec(res?.data).content;
  if (!Array.isArray(content)) throw refused(res, 'Could not load photographers.');
  return content.map((raw) => {
    const c = candidateFrom(raw);
    const cheapest = [...c.packages].sort((a, b) => a.price - b.price)[0];
    return { ...c, suggestedPackageId: cheapest?.id };
  });
}

/** Send the same event to another photographer. */
export async function rebookEvent(
  eventId: string,
  input: { photographerId: string; packageId: string; escrowPercentage: number; notes?: string },
): Promise<void> {
  const res = await api.post<{ action?: number; message?: string }>(
    `/customer/events/${encodeURIComponent(eventId)}/rebook`,
    {
      photographerId: input.photographerId,
      packageId: input.packageId,
      escrowPercentage: input.escrowPercentage,
      notes: input.notes || undefined,
    },
  );
  if (res?.action !== 1) throw refused(res, 'Could not send your request. Please try again.');
}
