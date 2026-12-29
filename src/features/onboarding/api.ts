/**
 * Calls behind the profile wizard. Same contract as the web wizard
 * (lib/photographer/sync-profile.ts), so a profile started on one is finished on the other:
 * - GET  /photographer-categories and /photographer-categories/suggestions (public)
 * - GET  /photographer/profile-summary
 * - POST /photographer/update-important-details
 * - POST /photographer/update-profile-picture, /update-cover-photo (multipart)
 * - POST /photographer/add-project-portfolio (multipart: requestDTO + projectImage)
 * - POST /photographer/add-work-experience
 */
import { api } from '@/api/client';
import { getHybridOptions } from '@/features/hybrid/api';
import type { PickedImage } from '@/services/imagePicker';
import type { ApiError } from '@/types';
import { appendFile } from '@/utils/upload';
import { parseSuggestions, type SuggestionsPayload } from './suggestions';

type Envelope<T = unknown> = { action?: number; message?: string; data?: T };

function must(res: Envelope | undefined, fallback: string): void {
  if (res?.action !== 1) throw { status: 400, message: res?.message || fallback } satisfies ApiError;
}

export type Category = { id: string; name: string };

export async function listCategories(): Promise<Category[]> {
  const res = await api.get<Envelope<Category[]>>('/photographer-categories', { skipAuth: true });
  must(res, 'Could not load the specialties.');
  return (Array.isArray(res.data) ? res.data : []).filter((c) => c?.id && c?.name);
}

/** A convenience only: when it fails the wizard's fields are plain typing, so this never throws. */
export async function fetchSuggestions(): Promise<SuggestionsPayload | null> {
  try {
    const res = await api.get<Envelope>('/photographer-categories/suggestions', { skipAuth: true });
    return res?.action === 1 ? parseSuggestions(res.data) : null;
  } catch {
    return null;
  }
}

export async function listCityNames(): Promise<string[]> {
  try {
    return (await getHybridOptions()).cities.map((c) => c.name);
  } catch {
    return [];
  }
}

export type SummaryPresence = {
  address: string;
  about: string;
  specialtyIds: string[];
  hasProfilePhoto: boolean;
  hasProject: boolean;
  hasExperience: boolean;
  packageCount: number;
  /** What the studio shows again, and what it must give back exactly as it was. */
  city: string; languages: string[]; phone: string; photoUrl: string; workUrl: string; workTitle: string; projectId: string; since: string;
  businessType: 'Freelancer' | 'Registered Company'; organizationName: string; taxId: string; instagramHandle: string;
};

export async function fetchPresence(): Promise<SummaryPresence> {
  const res = await api.get<Envelope<Record<string, unknown>>>('/photographer/profile-summary');
  must(res, 'Could not load your profile.');
  const d = (res.data ?? {}) as Record<string, unknown>;
  const list = (k: string) => (Array.isArray(d[k]) ? (d[k] as unknown[]) : []);
  const str = (k: string) => (typeof d[k] === 'string' ? (d[k] as string) : '');
  const all = list('projects') as Record<string, unknown>[], shown = all.find((p) => String(p.projectImage ?? '').trim()), ghost = all.find((p) => !String(p.projectImage ?? '').trim());
  return {
    address: typeof d.address === 'string' ? d.address : '',
    about: typeof d.about === 'string' ? d.about : '',
    specialtyIds: list('specialties').map((s) => String((s as { id?: unknown }).id ?? '')).filter(Boolean),
    hasProfilePhoto: typeof d.profilePicture === 'string' && d.profilePicture.trim() !== '',
    // a title without a picture shows nothing and is not work (PhotographerJourney in the backend)
    hasProject: list('projects').some((p) => String((p as { projectImage?: unknown }).projectImage ?? '').trim() !== ''),
    hasExperience: list('workExperiences').length > 0,
    packageCount: list('packages').length,
    city: str('city'), languages: list('spokenLanguages').map(String), phone: str('phone'), photoUrl: str('profilePicture'),
    workUrl: String((shown?.projectImage as string) ?? ''), workTitle: String((shown?.title as string) ?? ''), projectId: String((ghost?.id as string) ?? ''),
    since: String(((list('workExperiences')[0] as { startDate?: string })?.startDate ?? '')).slice(0, 4),
    businessType: d.businessType === 'Registered Company' ? 'Registered Company' : 'Freelancer', organizationName: str('organizationName'), taxId: str('taxId'), instagramHandle: str('instagramHandle'),
  };
}

export type ImportantDetails = {
  firstName: string;
  lastName: string;
  phone: string;
  about: string;
  address: string;
  specialtyIds: string[];
  spokenLanguages: string[];
  businessType: 'Freelancer' | 'Registered Company';
  organizationName?: string;
  taxId?: string;
  instagramHandle?: string;
  city?: string;
};

export async function saveImportantDetails(input: ImportantDetails): Promise<void> {
  const res = await api.post<Envelope>('/photographer/update-important-details', input);
  must(res, 'Could not save your details.');
}

export async function uploadPhoto(kind: 'profile' | 'cover', image: PickedImage): Promise<void> {
  const form = new FormData();
  await appendFile(form, kind === 'profile' ? 'profilePicture' : 'coverPhoto', image);
  const res = await api.post<Envelope>(
    kind === 'profile' ? '/photographer/update-profile-picture' : '/photographer/update-cover-photo',
    form,
  );
  must(res, 'Could not upload the photo.');
}

export async function addProject(input: { title: string; description: string; year: string }, image: PickedImage | null): Promise<void> {
  const form = new FormData();
  form.append('requestDTO', new Blob([JSON.stringify(input)], { type: 'application/json' }));
  if (image) await appendFile(form, 'projectImage', image);
  const res = await api.post<Envelope>('/photographer/add-project-portfolio', form);
  must(res, 'Could not save the project.');
}

export async function addExperience(input: {
  position: string; company: string; location: string; startDate: string; endDate: string; description: string;
}): Promise<void> {
  const res = await api.post<Envelope>('/photographer/add-work-experience', input);
  must(res, 'Could not save the experience.');
}

/** Gives a piece of work that was saved without a picture its picture, instead of adding a second one beside it. */
export async function completeProject(id: string, input: { title: string; description: string; year: string }, image: PickedImage): Promise<void> {
  const form = new FormData();
  form.append('requestDTO', new Blob([JSON.stringify(input)], { type: 'application/json' }));
  await appendFile(form, 'projectImage', image);
  const res = await api.post<Envelope>(`/photographer/update-add-project-portfolio/${encodeURIComponent(id)}`, form);
  must(res, 'Could not save the project.');
}

export type Stage = 'UNFINISHED' | 'WAITING' | 'CHANGES' | 'SHOWN' | 'HIDDEN' | 'UNVERIFIED' | 'LOCKED' | 'CLOSED';
export type Need = 'PHOTO' | 'PLACE' | 'SPECIALTY' | 'WORK';
export type Journey = { stage: Stage; needs: Need[]; comment?: string | null; submittedAt?: string | null };

/** The rule of the server, read from the profile for a server that does not answer the question yet. */
export function journeyFrom(p: SummaryPresence, review?: string | null, comment?: string | null): Journey {
  const needs: Need[] = [];
  if (!p.hasProfilePhoto) needs.push('PHOTO');
  if (!p.address.trim()) needs.push('PLACE');
  if (!p.specialtyIds.length) needs.push('SPECIALTY');
  if (!p.hasProject) needs.push('WORK');
  const said = (review ?? 'PENDING').toUpperCase(), seen = !needs.some((n) => n !== 'WORK');
  return { stage: said === 'ACCEPTED' ? (seen ? 'SHOWN' : 'HIDDEN') : said === 'REJECTED' ? 'CHANGES' : needs.length ? 'UNFINISHED' : 'WAITING', needs, comment: comment ?? null };
}

/** Where this photographer stands, as staff and the public page see it. Null when nobody could say: then nobody is stopped or nagged. */
export async function fetchJourney(review?: string | null, comment?: string | null): Promise<Journey | null> {
  try {
    const res = await api.get<Envelope<Journey>>('/photographer/journey');
    if (res?.action === 1 && res.data?.stage) return res.data;
  } catch {
    // an older server: read it from the profile below
  }
  try {
    return journeyFrom(await fetchPresence(), review, comment);
  } catch {
    return null;
  }
}
export const wantsStudio = (j: Journey | null): boolean => !!j && (((j.stage === 'UNFINISHED' || j.stage === 'HIDDEN') && j.needs.length > 0) || j.stage === 'CHANGES');
