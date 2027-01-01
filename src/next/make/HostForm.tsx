/** Making an event to stream oneself: the poster, the day, and who may watch. Checks and sending stay in HostEventScreen.tsx. */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { dayKey } from '@/features/photographer/schedule';
import type { HostFormErrors } from '@/features/hosting/hostFlow';
import { asMoments, isWedding } from '@/features/wishes/naming';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { Chip } from '../bridge';
import Calendar from '../Calendar';
import { named, useGo } from '../home/parts';
import { Btn, Field, feel, T, useLook } from '../kit';
import { useLiveWords } from '../words/live';
import { useMakeWords } from '../words/make';
import Making, { Ask, Few, Foot, Hours, Row, Wall } from './Making';

export type HostFormView = {
  title: string; setTitle: (v: string) => void; category: string; categories: string[]; setCategory: (v: string) => void; cover?: string; pickCover: () => void; date: string; setDate: (v: string) => void; time: string; setTime: (v: string) => void; place: string; setPlace: (v: string) => void; about: string; setAbout: (v: string) => void;
  paid: boolean; setPaid: (v: boolean) => void; mayPaid: boolean; fee: ReactNode; keep: { host: string; platform: string; each: string } | null; wish: boolean | null; setWish: (v: boolean) => void; places: ReactNode;
  errors: HostFormErrors; busy: boolean; failure: string | null; saved: boolean; submit: (live: boolean) => void; close: () => void;
};
const HOURS = ['14:00', '16:00', '18:00', '19:00', '20:00', '21:00'] as const;
const PHONE = { en: 'When you go live, your phone asks for the camera and the microphone.', fr: 'Quand vous passez en direct, votre téléphone demande la caméra et le micro.', es: 'Cuando emitas en vivo, tu teléfono pedirá la cámara y el micrófono.' };

export default function HostForm(p: HostFormView) {
  const words = useMakeWords(), m = words.event, all = useLiveWords(), f = all.form, l = useLook(), go = useGo(), { tr } = useSharedT(), language = useLanguage((s) => s.language), [step, setStep] = useState(1), [tried, setTried] = useState<number[]>([]), [nudge, setNudge] = useState(0), [today] = useState(() => dayKey(new Date()));
  const love = isWedding({ title: p.title, category: p.category }), e = p.errors, need = { cover: p.cover ? null : m.need.cover, title: p.title.trim() ? null : m.need.title, kind: p.category ? null : m.need.category, date: p.date ? null : m.need.eventDate, wish: p.wish === null ? (love ? m.need.wishInvites : asMoments(m.need.wishInvites)) : null };
  const wrong = [!!(need.cover || need.title || need.kind), !!(need.date || (tried.includes(2) && (e.date || e.startTime))), !!need.wish], shows = (n: number) => tried.includes(n), miss = (n: number[]) => { setTried((t) => [...new Set([...t, ...n])]); setNudge((x) => x + 1); };
  const to = (n: number) => { feel(); setStep(n); }, next = () => { if (wrong[step - 1]) miss([step]); else to(step + 1); };
  const send = (live: boolean) => { const bad = wrong.indexOf(true); if (bad >= 0) { to(bad + 1); miss([1, 2, 3]); return; } miss([2, 3]); p.submit(live); };
  return (
    <Making label={f.title.replace(/[{}]/g, '')} steps={[m.steps.look, m.steps.day, m.steps.guests]} step={step} onStep={to} title={[f.title, m.day, m.guests][step - 1]} line={[f.line, m.dayLine, f.ask && PHONE[language]][step - 1]} onClose={p.close} busy={p.busy} dirty={!!p.title.trim() || !!p.cover} nudge={nudge} error={p.failure ? [p.failure, p.saved ? f.saved : ''].filter(Boolean).join(' ') : null}
      thing={(top) => <Wall top={top} src={p.cover} title={named(p.title)} day={p.date} line={[p.time, p.place.trim() ? named(p.place) : m.live].filter(Boolean).join(', ')} empty={f.cover} other={f.change} note={f.coverLine} onPick={p.pickCover} disabled={p.busy} wrong={shows(1) ? need.cover : null} />}
      foot={step < 3 ? <Foot><Btn title={words.next} onPress={next} style={{ minWidth: 130 }} /></Foot> : <View style={{ gap: 10 }}><Btn title={p.busy ? f.working : p.failure && p.saved ? f.retry : f.now} wide busy={p.busy} onPress={() => send(true)} />{!p.busy && <Btn title={f.later} tone="line" wide onPress={() => send(false)} />}</View>}>
      {step === 1 && <>
        {shows(1) && need.cover && <Ask id="cover" wrong={need.cover}><T c={l.red} accessibilityRole="alert">{need.cover}</T></Ask>}
        <Ask id="title" wrong={shows(1) ? need.title : null}><Field label={f.name} hint={f.nameLike} value={p.title} onChange={p.setTitle} maxLength={120} autoCapitalize="words" editable={!p.busy} wrong={(shows(1) && need.title) || undefined} /></Ask>
        <Ask id="kind" name={m.kind} wrong={shows(1) ? need.kind : null}><Row label={m.kind}>{p.categories.map((c) => <Chip key={c} label={tr(c)} selected={p.category === c} onPress={() => p.setCategory(c)} />)}</Row></Ask>
        <Ask id="about" name={f.about} free><Field label="" hint={m.aboutLike} value={p.about} onChange={p.setAbout} multiline editable={!p.busy} /></Ask>
      </>}
      {step === 2 && <>
        <Ask id="date" wrong={shows(2) ? need.date ?? e.date : null}>{shows(2) && (need.date || e.date) ? <T c={l.red} accessibilityRole="alert">{need.date ?? tr(e.date!)}</T> : null}<Calendar key={p.date.slice(0, 7)} one marks={new Map()} value={p.date || null} from={today} onChange={(d) => p.setDate(d ?? '')} /></Ask>
        <Ask id="time" name={f.time} wrong={shows(2) && e.startTime ? tr(e.startTime) : null}><Hours value={p.time} hours={HOURS} first="18:00" onPick={(t) => p.setTime(t === p.time ? '' : t)} language={language} /></Ask>
        <Ask id="where" name={f.where} free><Field label="" icon="location-outline" value={p.place} onChange={p.setPlace} autoCapitalize="words" editable={!p.busy} /></Ask>
      </>}
      {step === 3 && <>
        <Ask id="ticket" name={f.ticket}><Few label={f.ticket} value={p.paid ? 'paid' : 'free'} disabled={p.busy} onPick={(v) => { if (v === 'free' || p.mayPaid) p.setPaid(v === 'paid'); }} options={[{ value: 'free', label: all.free, note: f.freeLine, icon: 'people-outline' }, { value: 'paid', label: all.paid, note: f.paidLine, icon: 'ticket-outline' }]} /></Ask>
        {!p.mayPaid && <View style={{ gap: 6, alignItems: 'flex-start' }}><T c={l.soft}>{f.verify}</T><Btn title={f.verifyGo} tone="text" small onPress={() => go('/kyc')} /></View>}
        {p.paid && <Ask id="price" wrong={e.price} hint={undefined}>{p.fee}{p.keep && <T c={l.soft}>{f.keep(p.keep.host, p.keep.each, p.keep.platform)}</T>}</Ask>}
        <Ask id="wish" name={love ? m.wishes : m.moments} wrong={shows(3) ? need.wish : null}><Few label={love ? m.wishes : m.moments} value={p.wish === null ? null : p.wish ? 'yes' : 'no'} disabled={p.busy} onPick={(v) => p.setWish(v === 'yes')} options={[{ value: 'yes', label: m.wishesYes, note: m.wishesYesLine, icon: love ? 'heart-outline' : 'chatbubbles-outline' }, { value: 'no', label: m.wishesNo }]} /></Ask>
        {p.places}
      </>}
    </Making>
  );
}
