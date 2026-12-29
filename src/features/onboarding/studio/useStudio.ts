import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addExperience, addProject, completeProject, fetchJourney, fetchPresence, fetchSuggestions, listCategories, listCityNames, saveImportantDetails, uploadPhoto, type Category, type Need, type SummaryPresence,
} from '@/features/onboarding/api';
import { setFor, workingAreaOptions, type SuggestionsPayload } from '@/features/onboarding/suggestions';
import { submitProfileForReview } from '@/features/profile/api';
import type { PickedImage } from '@/services/imagePicker';
import { storage } from '@/services/storage';
import { isApiError, useAuth } from '@/store/auth';

export type Step = 'kinds' | 'place' | 'langs' | 'years' | 'contact' | 'face' | 'work' | 'prices' | 'send';
export type Bad = 'kinds' | 'place' | 'langs' | 'face' | 'phone' | 'net' | 'load' | 'send';
type Answers = { kinds: string[]; city: string; address: string; langs: string[]; since: string; title: string; year: string; phone: string };
const EMPTY: Answers = { kinds: [], city: '', address: '', langs: [], since: '', title: '', year: '', phone: '' };
const FIRST = ['wedding', 'portrait', 'fashion', 'commercial', 'product'];
const MANY: Record<string, string> = { Wedding: 'weddings', Portrait: 'portraits', Fashion: 'fashion', Product: 'products', Commercial: 'companies' };
const place = (k: Category) => { const n = FIRST.findIndex((w) => k.name.toLowerCase().includes(w)); return n < 0 ? 99 : n; };
/** What the server stores for others to read, in English like every other stored text: only their own answers, as a sentence. */
export const inWords = (l: string[]) => { const w = l.map((n) => MANY[n] ?? n.toLowerCase()); return w.length < 2 ? (w[0] ?? 'photography') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`; };

/**
 * What the studio knows and does, the same as on the website (app/join/useStudio.ts there), so a profile begun on one is finished on the other.
 * Asked is what a review needs, and two things that take one tap. Every step is saved when it is left. Details the studio does not ask for go
 * back to the server exactly as they were.
 */
export function useStudio() {
  const user = useAuth((s) => s.user);
  const [a, setA] = useState<Answers>(EMPTY), [kinds, setKinds] = useState<Category[]>([]), [cities, setCities] = useState<string[]>([]), [ideas, setIdeas] = useState<SuggestionsPayload | null>(null), [was, setWas] = useState<SummaryPresence | null>(null);
  const [face, setFace] = useState<PickedImage | null>(null), [work, setWork] = useState<PickedImage | null>(null), [step, setStep] = useState<Step>('kinds'), [ready, setReady] = useState(false), [back, setBack] = useState(false), [bad, setBad] = useState<Bad | ''>(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false), [asked, setAsked] = useState(''), [try_, again] = useState(0);
  const key = `onboarding.studio.${String(user?.customerId ?? 'me')}`, alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const put = useCallback((x: Partial<Answers>) => { setBad(''); setA((o) => { const next = { ...o, ...x }; void storage.set(key, JSON.stringify(next)).catch(() => {}); return next; }); }, [key]);

  useEffect(() => {
    let gone = false;
    Promise.all([listCategories(), listCityNames(), fetchSuggestions(), fetchPresence(), fetchJourney(user?.profileReviewStatus, user?.reviewComment), storage.get(key).catch(() => null)]).then(([c, t, i, p, j, d]) => {
      if (gone) return;
      let draft: Partial<Answers> = {};
      try { draft = JSON.parse(d || '{}') as Partial<Answers>; } catch { /* a fresh sheet */ }
      setKinds([...c].sort((x, y) => place(x) - place(y))); setCities(t); setIdeas(i); setWas(p);
      const all: Answers = { ...EMPTY, ...draft, kinds: p.specialtyIds.length ? p.specialtyIds : (draft.kinds ?? []), address: p.address || draft.address || '', city: p.city || draft.city || '', langs: p.languages.length ? p.languages : (draft.langs ?? []), since: p.since || draft.since || '', title: p.workTitle || draft.title || '', phone: p.phone || user?.phone || '' };
      setA(all);
      const need: Need[] = j?.needs ?? [];
      setStep(!all.kinds.length ? 'kinds' : !all.address ? 'place' : !all.langs.length ? 'langs' : !all.phone ? 'contact' : need.includes('PHOTO') || !p.hasProfilePhoto ? 'face' : !p.hasProject ? 'work' : 'send');
      setBack(!!all.kinds.length); if (j?.stage === 'CHANGES' && j.comment) setAsked(j.comment);
      setBad(''); setReady(true);
    }).catch(() => { if (!gone) setBad('load'); });
    return () => { gone = true; };
  }, [try_]); // eslint-disable-line react-hooks/exhaustive-deps

  const names = useMemo(() => a.kinds.map((id) => kinds.find((k) => k.id === id)?.name).filter((n): n is string => !!n), [a.kinds, kinds]);
  const steps = useMemo<Step[]>(() => ['kinds', 'place', 'langs', ...(was?.hasExperience ? [] : (['years'] as Step[])), ...(was?.phone || user?.phone ? [] : (['contact'] as Step[])), 'face', 'work', 'prices', 'send'], [was?.hasExperience, was?.phone, user?.phone]);
  const faceUrl = face?.uri ?? was?.photoUrl ?? '', workUrl = work?.uri ?? was?.workUrl ?? '', where = a.city || a.address.split(',')[0];
  const has = (s: Step): boolean => ({ kinds: a.kinds.length > 0, place: !!a.address, langs: a.langs.length > 0, years: !!a.since, contact: a.phone.length > 7, face: !!faceUrl, work: !!workUrl, prices: (was?.packageCount ?? 0) > 0, send: false })[s];
  const must = (['kinds', 'place', 'langs', 'contact', 'face', 'work'] as Step[]).filter((s) => steps.includes(s)), open = must.filter((s) => !has(s)), light = sent ? 1 : (must.length - open.length) / (must.length + 0.6), at = steps.indexOf(step);

  /** Saves what the step that is being left is about. A failed save keeps the person where they are, with their answer. */
  const save = async (s: Step) => {
    if (['kinds', 'place', 'langs', 'contact'].includes(s) && a.kinds.length && a.address && a.langs.length && a.phone) {
      await saveImportantDetails({ firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', phone: a.phone, about: was?.about ?? '', address: a.address.trim(), specialtyIds: a.kinds, spokenLanguages: a.langs, businessType: was?.businessType ?? 'Freelancer', ...(was?.businessType === 'Registered Company' ? { organizationName: was.organizationName, taxId: was.taxId } : {}), ...(was?.instagramHandle ? { instagramHandle: was.instagramHandle } : {}), ...(cities.includes(a.city) ? { city: a.city } : {}) });
    }
    if (s === 'years' && a.since && !was?.hasExperience) {
      await addExperience({ position: setFor(ideas, names).experienceRoles[0] ?? 'Photographer', company: 'My own studio', location: a.city, startDate: `${a.since}-01`, endDate: '', description: `Taking photos for clients since ${a.since}: ${inWords(names)}, based in ${where}.` });
    }
    if (s === 'face' && face) { await uploadPhoto('profile', face); setWas((p) => (p ? { ...p, hasProfilePhoto: true, photoUrl: face.uri } : p)); setFace(null); }
    if (s === 'work' && work) {
      const year = a.year || String(new Date().getFullYear()), title = a.title.trim() || `${names[0] ?? 'Photography'} in ${where}`, piece = { title, description: `${title}, ${year}.`, year };
      await (was?.projectId ? completeProject(was.projectId, piece, work) : addProject(piece, work));
      setWas((p) => (p ? { ...p, hasProject: true, workUrl: work.uri, projectId: '' } : p)); setWork(null);
    }
  };
  // The year is written once, so it is only sent at the end of its step and never twice.
  const yearSent = useRef(false);
  const leave = async (to: Step) => {
    if (busy) return;
    const wrong: Bad | '' = step === 'kinds' && !a.kinds.length ? 'kinds' : step === 'place' && !a.address.trim() ? 'place' : step === 'langs' && !a.langs.length ? 'langs' : step === 'contact' && a.phone.length < 8 ? 'phone' : step === 'face' && !faceUrl ? 'face' : '';
    if (wrong) { setBad(wrong); return; }
    setBad(''); setBusy(true);
    try { if (step !== 'years' || !yearSent.current) { await save(step); if (step === 'years' && a.since) yearSent.current = true; } if (alive.current) setStep(to); } catch (e) { if (alive.current) setBad(isApiError(e) ? 'net' : 'net'); } finally { if (alive.current) setBusy(false); }
  };
  const next = () => leave(steps[at + 1] ?? 'send');
  const go = (s: Step) => { setBad(''); setStep(s); };
  const send = async () => {
    if (open.length) { go(open[0]); return; }
    setBusy(true); setBad('');
    try { await save('kinds'); await submitProfileForReview(); void storage.remove(key).catch(() => {}); if (alive.current) setSent(true); } catch { if (alive.current) setBad('send'); } finally { if (alive.current) setBusy(false); }
  };
  return { a, put, kinds, cities, names, areas: workingAreaOptions(cities.includes(a.city) ? a.city : ''), where, faceUrl, workUrl, setFace: (f: PickedImage) => { setBad(''); setFace(f); }, setWork: (f: PickedImage) => { setBad(''); setWork(f); }, step, steps, at, go, next, open, light, has, bad, busy, ready, back, sent, send, asked, retry: () => { setBad(''); again((n) => n + 1); }, packages: was?.packageCount ?? 0 };
}
export type Studio = ReturnType<typeof useStudio>;
