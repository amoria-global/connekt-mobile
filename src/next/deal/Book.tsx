/** Booking somebody: which day, which package, what for, and one look at everything. The photographer stands at the top all the way. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { bookingsApi } from '@/api/endpoints/bookings';
import { lookupDayConflict } from '@/features/booking/dateConflict';
import { useLocationSearch } from '@/features/booking/locationSearch';
import { useContractFirst } from '@/features/deal/contractFirst';
import { confirmYear } from '@/features/events/farFutureDate';
import { getPackageEffectivePrice } from '@/features/geopricing/api';
import { HandoffCheckoutSheet } from '@/features/payments/HandoffCheckoutSheet';
import { dayKey } from '@/features/photographer/schedule';
import { getBookedDates, listEventTypes, type PhotographerPackage } from '@/features/photographers/api';
import { useSharedT } from '@/i18n/sharedStrings';
import { hasPhoneCalendar, putInCalendar } from '@/services/phoneCalendar';
import { useLanguage } from '@/store/language';
import Calendar from '../Calendar';
import { Clock, turnTime } from '../Clock';
import { Chip } from '../bridge';
import { named, useGo } from '../home/parts';
import { Btn, Choice, Field, feel, FIXED, Pen, Round, Sheet, T, useLook } from '../kit';
import { useBookingWords, useSignFirst } from '../words/booking';
import { EMPTY, forgetBegun, freeSaturdays, gapOf, keepBegun, partsOf, payloadOf, PERCENT, readBegun, real, TIMES, type Draft, type Gap, type Plan } from './draft';
import { metalIn, Own, Pack, type Words } from './Pack';

const OFTEN = ['Wedding', 'Birthday', 'Graduation', 'Baby Shower', 'Anniversary', 'Conference', 'Concert'], rank = (k: string) => { const i = OFTEN.indexOf(k); return i < 0 ? OFTEN.length : i; };
type More = { later: string; unsure: string; events: string; gaps: Record<Gap, string> };
const MORE: Record<'en' | 'fr' | 'es', More> = {
  en: { later: 'It is not paid yet. You can also pay later, from your event.', unsure: 'We could not hear whether your booking arrived. Look at your events before you send it again.', events: 'My events', gaps: { title: 'Give the event a name.', start: 'Say when it starts.', past: 'That time is over already.', same: 'The start and the end are the same.', place: 'Say where it is.', invites: 'Please choose one of the two.' } },
  fr: { later: 'Rien n’est encore payé. Vous pouvez aussi payer plus tard, depuis votre événement.', unsure: 'Nous ne savons pas si votre réservation est arrivée. Regardez vos événements avant de l’envoyer encore.', events: 'Mes événements', gaps: { title: 'Donnez un nom à l’événement.', start: 'Dites quand cela commence.', past: 'Cette heure est déjà passée.', same: 'Le début et la fin sont les mêmes.', place: 'Dites où cela se passe.', invites: 'Choisissez l’un des deux.' } },
  es: { later: 'Aún no está pagada. También puedes pagar más tarde, desde tu evento.', unsure: 'No sabemos si tu reserva llegó. Mira tus eventos antes de enviarla otra vez.', events: 'Mis eventos', gaps: { title: 'Ponle un nombre al evento.', start: 'Di cuándo empieza.', past: 'Esa hora ya pasó.', same: 'El comienzo y el final son iguales.', place: 'Di dónde es.', invites: 'Elige una de las dos.' } },
};
type Step = 'day' | 'pack' | 'event' | 'check';
const STEPS: Step[] = ['day', 'pack', 'event', 'check'], NONE = new Map<string, number>();
export type Who = { id: string; name: string; face?: string; packages: PhotographerPackage[] };
export type From = { day?: string; packageId?: string };
type Done = { first: boolean; eventId?: string; handoff: { declarationId?: string; eventId?: string } | null; amount?: string };

/** `from` is what was pressed on the page: a day, a package, or nothing. */
export default function Book({ open, who, from, organizer, onClose }: { open: boolean; who: Who; from?: From; organizer?: boolean; onClose: () => void }) {
  const c = useBookingWords(false);
  return <Sheet open={open} onClose={onClose} title={named(who.name)} closeLabel={c.close} high={0.93}>{open ? <Inner who={who} from={from} organizer={organizer} onClose={onClose} /> : null}</Sheet>;
}

function Inner({ who, from, organizer, onClose }: { who: Who; from?: From; organizer?: boolean; onClose: () => void }) {
  const language = useLanguage((s) => s.language), early = useContractFirst(), [done, setDone] = useState<Done | null>(null), first = done ? done.first : early, c = useBookingWords(first), sign = useSignFirst(), m = MORE[language], l = useLook(), go = useGo(), name = named(who.name), [today] = useState(() => dayKey(new Date()));
  const [d, setD] = useState<Draft>({ ...EMPTY, day: from?.day ?? '', packageId: from?.packageId ?? '' }), [kept, setKept] = useState(false), [ready, setReady] = useState(false), set = useCallback((p: Partial<Draft>) => setD((was) => ({ ...was, ...p })), []);
  const [step, setStep] = useState<Step>(from?.day ? 'pack' : 'day'), [say, setSay] = useState<string | null>(null), [busy, setBusy] = useState(false), lock = useRef(false), page = useRef<ScrollView>(null), spots = useRef<Partial<Record<Gap, number>>>({}), spot = (g: Gap) => (e: LayoutChangeEvent) => { spots.current[g] = e.nativeEvent.layout.y; };
  const to = (s: Step) => { feel(); setSay(null); setStep(s); page.current?.scrollTo({ y: 0, animated: false }); };

  // What was begun before comes back, but what was pressed just now counts more.
  useEffect(() => {
    let here = true;
    void readBegun(who.id, today).then((x) => {
      if (!here) return;
      if (x) { setD({ ...x, day: from?.day ?? x.day, packageId: from?.packageId ?? (who.packages.some((p) => p.id === x.packageId) ? x.packageId : '') }); setKept(!!(x.title || x.packageId)); }
      setReady(true);
    });
    return () => { here = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who.id]);
  useEffect(() => { if (ready && !done && (d.packageId || d.title || d.day)) void keepBegun(who.id, d); }, [d, ready, done, who.id]);

  const [taken, setTaken] = useState<Set<string>>(new Set());
  const askDays = useCallback(async () => {
    const far = new Date(); far.setDate(far.getDate() + 365);
    const rows = await getBookedDates(who.id, today, dayKey(far));
    setTaken(new Set(rows.filter((r) => r.isFullDay !== false).map((r) => (r.date ?? r.eventDate ?? '').slice(0, 10))));
  }, [who.id, today]);
  useEffect(() => { void askDays(); }, [askDays]);
  const soon = useMemo(() => freeSaturdays(taken), [taken]);

  // The price depends on the country of the person who books, so the server says what each package costs them.
  const [prices, setPrices] = useState<Record<string, { price: number; currency: string }>>({}), ids = who.packages.map((p) => p.id).join(',');
  useEffect(() => {
    let here = true;
    const one = async (id: string) => { try { const e = await getPackageEffectivePrice(id); return e.price != null && e.currencyAbbreviation ? ([id, { price: e.price, currency: e.currencyAbbreviation }] as const) : null; } catch { return null; } };
    void Promise.all(ids.split(',').filter(Boolean).map(one)).then((r) => { if (here) setPrices(Object.fromEntries(r.filter((x) => !!x))); });
    return () => { here = false; };
  }, [ids]);
  const packs = useMemo(() => who.packages.map((p) => ({ ...p, ...prices[p.id] })), [who.packages, prices]);
  const both = packs.some((p) => p.serviceType === 'STUDIO') && packs.some((p) => p.serviceType !== 'STUDIO'), studio = both ? d.studio : packs.length > 0 && packs.every((p) => p.serviceType === 'STUDIO');
  const shown = packs.filter((p) => (p.serviceType === 'STUDIO') === studio).sort((a, b) => (a.price ?? 0) - (b.price ?? 0)), pack = packs.find((p) => p.id === d.packageId), total = pack?.price ?? 0, cur = pack?.currency, [now, later] = partsOf(total, d.plan);

  const [kinds, setKinds] = useState<string[]>([]), [all, setAll] = useState(false), { tr } = useSharedT(), sayKind = (k: string) => { const s = c.say(k); return s === k ? tr(k) : s; };
  useEffect(() => { let here = true; listEventTypes().then((k) => { if (here) setKinds(k); }).catch(() => {}); return () => { here = false; }; }, []);
  // The name writes itself from the kind and the day, as long as nobody has changed it.
  const auto = (k: string, day: string) => c.autoName(sayKind(k), c.dayShort(day));
  const pick = (k: string) => set({ kind: k, ...(!d.title.trim() || kinds.some((x) => auto(x, d.day) === d.title.trim()) ? { title: k ? auto(k, d.day) : '' } : {}) });
  const takeDay = (day: string) => { setSay(null); set({ day, ...(d.kind && d.title === auto(d.kind, d.day) ? { title: auto(d.kind, day) } : {}) }); };
  const [clock, setClock] = useState(false), [more, setMore] = useState(false), [gap, setGap] = useState<Gap | null>(null), [seek, setSeek] = useState(false), found = useLocationSearch(d.place, 'Kigali', step === 'event' && seek);

  const send = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const r = (await bookingsApi.create(payloadOf({ ...d, studio }, who.id)))?.data, eventId = (r?.event as { id?: string } | undefined)?.id, signFirst = (r as { payAfterContract?: boolean } | undefined)?.payAfterContract === true, sum = Number(r?.paymentAmount);
      await forgetBegun();
      setDone({ first: signFirst, eventId, handoff: signFirst ? null : r?.declarationId ? { declarationId: r.declarationId } : eventId ? { eventId } : null, amount: sum > 0 ? real(sum, r?.currencyAbbreviation) : undefined });
      feel('done');
    } catch (e) {
      // Without an answer nobody knows whether the booking exists. Saying "failed" would make a second one.
      const x = e as { status?: number; message?: string };
      setSay(!x.status ? m.unsure : x.message || c.lost);
      if (x.status === 409) void askDays();
    } finally { lock.current = false; setBusy(false); }
  };
  const next = async () => {
    setSay(null);
    if (step === 'day') {
      if (!d.day) return;
      setBusy(true);
      try {
        if (await lookupDayConflict(who.id, d.day)) { setTaken((t) => new Set(t).add(d.day)); set({ day: '' }); setSay(c.takenLong); return; }
        if (!(await confirmYear(d.day))) return;
      } finally { setBusy(false); }
      to('pack');
    } else if (step === 'pack') { if (pack) to('event'); }
    else if (step === 'event') { const g = gapOf({ ...d, studio }); setGap(g); if (g) page.current?.scrollTo({ y: Math.max(0, (spots.current[g === 'past' || g === 'same' ? 'start' : g] ?? 0) - 12), animated: true }); else to('check'); }
    else await send();
  };

  if (done) return <After done={done} c={c} name={name} d={d} studio={studio} onClose={onClose} />;
  const at = STEPS.indexOf(step), names = [c.stDay, c.stPackage, c.stEvent, c.stOverview], odd = !!d.start && !(TIMES as readonly string[]).includes(d.start), wrong = (g: Gap) => (gap === g ? m.gaps[g] : undefined), place = studio ? c.theirStudio : d.place.trim();
  const title = { day: c.whichDay(name), pack: c.whichPackage, event: c.tellEvent, check: c.review }[step], line = { day: c.whichDayLine, pack: shown.length ? c.whichPackageLine : '', event: c.tellEventLine(name), check: c.reviewLine }[step];
  const rows: [string, string, string, Step][] = [
    [c.stDay, c.day(d.day), d.start ? c.clock(d.start, d.end) : '', 'day'], [c.where, place, '', 'event'],
    [c.theEvent, d.title, [d.kind && sayKind(d.kind), d.guests && `${d.guests} ${c.guests.toLowerCase()}`].filter(Boolean).join(' · '), 'event'], [c.stPackage, pack?.name ?? '', pack ? real(total, cur) : '', 'pack'],
  ];
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1, borderColor: l.rule }}>
        {at > 0 && <Round icon="chevron-back" label={c.back} onPress={() => to(STEPS[at - 1])} />}
        {who.face ? <Image source={{ uri: who.face }} accessible={false} contentFit="cover" contentPosition="top" style={{ width: 44, height: 50, borderRadius: 3, borderWidth: 3, borderColor: FIXED.paper, transform: [{ rotate: '-3deg' }] }} /> : null}
        <View accessible accessibilityLabel={c.stepOf(at + 1, 4, names[at])} style={{ flex: 1 }}><T b>{names[at]}</T><T k="fine">{[`${at + 1} / 4`, d.day && at > 0 ? c.dayShort(d.day) : '', pack && at > 1 ? real(total, cur) : ''].filter(Boolean).join(' · ')}</T></View>
      </View>
      <ScrollView ref={page} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28, gap: 20 }}>
        <View style={{ gap: 4 }}><Pen text={title} k="h2" />{!!line && <T c={l.soft}>{line}</T>}</View>

        {step === 'day' && <>
          {kept && <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14 }}><T c={l.soft} style={{ flexShrink: 1 }}>{c.keptLine}</T><Btn title={c.startAgain} tone="text" small onPress={() => { void forgetBegun(); setD(EMPTY); setKept(false); }} /></View>}
          {both && <Choice label={c.kind} value={d.studio ? 's' : 'o'} onChange={(v) => set({ studio: v === 's', packageId: '' })} options={[['o', c.atEvent], ['s', c.inStudio]]} />}
          {soon.length > 0 && <View style={{ gap: 10 }}><T k="label">{c.saturdays}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{soon.map((x) => <Chip key={x} label={c.dayShort(x)} selected={d.day === x} onPress={() => takeDay(x)} />)}</View></View>}
          <Calendar key={d.day.slice(0, 7)} one marks={NONE} value={d.day || null} from={today} taken={taken} onChange={(x) => takeDay(x ?? '')} />
        </>}

        {step === 'pack' && <>
          {shown.length ? <View accessibilityRole="radiogroup" accessibilityLabel={c.whichPackage} style={{ gap: 14 }}>{shown.map((p, i) => <Pack key={p.id} p={p} metal={metalIn(p.name, i, shown.length)} on={p.id === d.packageId} c={c} onPress={() => { feel(); set({ packageId: p.id }); }} />)}</View> : <T>{studio ? c.noStudio : c.noPackages}</T>}
          <Own id={who.id} cur={packs[0]?.currency} c={c} onTalk={() => { onClose(); go(`/conversation/${who.id}?name=${encodeURIComponent(who.name)}`); }} />
        </>}

        {step === 'event' && <>
          {kinds.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(all ? kinds : [...kinds].sort((a, b) => rank(a) - rank(b)).filter((k, i) => i < 7 || k === d.kind)).map((k) => <Chip key={k} label={sayKind(k)} selected={d.kind === k} onPress={() => { pick(d.kind === k ? '' : k); if (gap === 'title') setGap(null); }} />)}{!all && kinds.length > 7 && <Chip label={c.moreKinds} selected={false} onPress={() => setAll(true)} />}</View>}
          <View onLayout={spot('title')}><Field label={c.evName} hint={c.evNameHint} value={d.title} onChange={(t) => { set({ title: t }); if (gap === 'title') setGap(null); }} autoCapitalize="words" maxLength={120} wrong={wrong('title')} /></View>
          <View onLayout={spot('start')} style={{ gap: 10 }}><T k="label">{c.starts}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TIMES.map((t) => <Chip key={t} label={`${c.times[t]} ${t}`} selected={d.start === t} onPress={() => { set({ start: t }); setClock(false); setGap(null); }} />)}<Chip label={odd ? d.start : c.otherTime} accessibilityLabel={odd ? `${c.otherTime}, ${d.start}` : c.otherTime} selected={odd || clock} onPress={() => { if (!clock && !d.start) set({ start: '10:00' }); setClock(!clock); setGap(null); }} /></View>
            {clock && <Clock value={d.start || '10:00'} onChange={(t) => { set({ start: t }); setGap(null); }} />}
            {(gap === 'start' || gap === 'past' || gap === 'same') && <T k="fine" c={l.red} accessibilityRole="alert">{m.gaps[gap]}</T>}
          </View>
          {!studio && <View onLayout={spot('place')}>
            <Field label={c.where} hint={c.placeHint} icon="location-outline" value={d.place} onChange={(v) => { setSeek(true); set({ place: v }); if (gap === 'place') setGap(null); }} autoCapitalize="words" autoCorrect={false} wrong={wrong('place')} />
            {seek && d.place.trim().length > 1 && found.results.length > 0 && <View accessibilityLabel={c.places} style={{ paddingTop: 4 }}>{found.results.slice(0, 5).map((r, i) => <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.fullText} onPress={() => { feel(); set({ place: r.fullText }); setSeek(false); }} style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 6, borderTopWidth: i ? 1 : 0, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}><T b>{r.title}</T><T k="fine">{r.subtitle}</T></Pressable>)}</View>}
          </View>}
          {organizer && <Field label={c.organizer} value={d.organizer} onChange={(x) => set({ organizer: x })} autoCapitalize="words" />}
          <View onLayout={spot('invites')} style={{ gap: 10 }}><View style={{ gap: 2 }}><T k="label">{c.invite}</T><T c={l.soft}>{c.inviteLine}</T></View><Choice label={c.invite} value={d.invites === null ? '' : d.invites ? 'y' : 'n'} onChange={(v) => { set({ invites: v === 'y' }); setGap(null); }} options={[['y', c.yes], ['n', c.no]]} />{gap === 'invites' && <T k="fine" c={l.red} accessibilityRole="alert">{m.gaps.invites}</T>}</View>
          {more ? <>
            <View style={{ gap: 10 }}><T k="label">{c.ends}</T><View style={{ flexDirection: 'row', gap: 8 }}><Chip label={c.openEnd} selected={!d.end} onPress={() => set({ end: '' })} /><Chip label={d.end || c.otherTime} selected={!!d.end} onPress={() => { if (!d.end) set({ end: turnTime(d.start || '15:00', 180) }); }} /></View>{!!d.end && <Clock value={d.end} onChange={(t) => set({ end: t })} />}</View>
            <Field label={c.guests} hint="120" value={d.guests} onChange={(x) => set({ guests: x.replace(/\D/g, '').slice(0, 5) })} keyboardType="number-pad" />
            <Field label={c.evNotes} hint={c.evNotesHint} value={d.notes} onChange={(x) => set({ notes: x })} multiline maxLength={1000} />
          </> : <Pressable accessibilityRole="button" accessibilityState={{ expanded: false }} onPress={() => { feel(); setMore(true); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderTopWidth: 1, borderColor: l.rule, paddingTop: 14, opacity: pressed ? 0.6 : 1 })}><View style={{ flex: 1 }}><T b>{c.tellMore}</T><T c={l.soft}>{c.tellMoreLine}</T></View><Ionicons name="add" size={26} color={l.navy} /></Pressable>}
        </>}

        {step === 'check' && <>
          <View>{rows.filter(([, v]) => v).map(([k, v, x, s], i) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: l.rule }}>
              <View style={{ flex: 1, gap: 1 }}><T k="fine">{k}</T><T b style={{ fontSize: 18 }}>{v}</T>{!!x && <T c={l.soft}>{x}</T>}</View>
              <Btn title={c.change} tone="text" small onPress={() => to(s)} />
            </View>))}</View>
          <View style={{ gap: 10 }}><T k="h3">{c.howPay}</T>{(['half', 'seventy', 'full'] as Plan[]).map((p) => { const on = d.plan === p; return (
            <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${c.plans[p]}. ${c.planLines[p]}`} onPress={() => { feel(); set({ plan: p }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: l.card, borderWidth: on ? 2 : 1, borderColor: on ? l.pink : l.edge }}>
              <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? l.pinkInk : l.mute} /><View style={{ flex: 1 }}><T b>{c.plans[p]}</T><T c={l.soft}>{c.planLines[p]}</T></View>
            </Pressable>); })}</View>
          <View style={{ flexDirection: 'row', gap: 5 }}>{([[c.now, now, PERCENT[d.plan], true], [c.later, later, 100 - PERCENT[d.plan], false]] as const).filter(([, n]) => n > 0).map(([word, n, part, paper]) => <View key={word} accessible style={{ flex: part, minWidth: 124, padding: 14, gap: 2, borderRadius: 4, backgroundColor: paper ? FIXED.paper : l.hollow }}><T k="fine" c={paper ? FIXED.paperSoft : l.soft}>{word}</T><T b c={paper ? FIXED.paperInk : l.ink} style={{ fontSize: 19 }}>{real(n, cur)}</T></View>)}</View>
          <View style={{ flexDirection: 'row', gap: 10 }}><Ionicons name="shield-checkmark-outline" size={22} color={l.good} /><T style={{ flex: 1 }} c={l.soft}><T b>{c.safe}</T> {c.safeLine}</T></View>
        </>}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderColor: l.rule, gap: 10 }}>
        {say && <View accessibilityRole="alert"><T c={l.red}>{say}</T>{say === m.unsure && <Btn title={m.events} tone="text" small onPress={() => { onClose(); go('/events'); }} />}</View>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ flex: 1 }}>{step === 'day' ? <T b>{d.day ? c.day(d.day) : ''}</T> : step === 'check' ? <><T k="fine">{first ? sign.today : c.now}</T><T k="h3" accessibilityRole="none">{first ? sign.nothing : real(now, cur)}</T></> : pack ? <><T k="fine">{c.total}</T><T k="h3" accessibilityRole="none">{real(total, cur)}</T></> : null}</View>
          {(step !== 'pack' || shown.length > 0) && <Btn title={step === 'day' ? (d.day ? c.takeDay : c.pickDay) : step === 'pack' ? (pack ? c.takePackage : c.pickPackage) : step === 'event' ? c.toCheck : busy ? c.booking : c.payNow(real(now, cur))} tone={(step === 'day' && !d.day) || (step === 'pack' && !pack) ? 'line' : 'pink'} busy={busy} onPress={() => void next()} />}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** It is sent. What happens next, in the order it happens. */
function After({ done, c, name, d, studio, onClose }: { done: Done; c: Words; name: string; d: Draft; studio: boolean; onClose: () => void }) {
  const l = useLook(), go = useGo(), { later } = MORE[useLanguage((x) => x.language)], [paying, setPaying] = useState(false), [paid, setPaid] = useState(false), owes = !!done.handoff && !paid;
  const follow = () => { onClose(); go(done.eventId ? `/event/${done.eventId}` : '/events'); };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30, gap: 22 }}>
        <View style={{ gap: 6 }}><Pen text={paid ? c.doneTitle : c.savedTitle} /><T c={l.soft}>{paid ? c.doneLine(name) : done.first ? c.savedLine : later}</T></View>
        <View style={{ padding: 18, gap: 4, borderRadius: 4, backgroundColor: FIXED.paper, transform: [{ rotate: '-1deg' }], boxShadow: '0 16px 30px -16px rgba(0,0,0,0.6)' }}><T k="h3" c={FIXED.paperInk}>{d.title}</T><T c={FIXED.paperInk}>{[c.day(d.day), d.start && c.clock(d.start, d.end)].filter(Boolean).join(', ')}</T><T c={FIXED.paperSoft}>{[name, studio ? c.theirStudio : d.place].filter(Boolean).join(' · ')}</T></View>
        <View style={{ gap: 14 }}>{(paid ? c.afterPaid : done.first ? c.afterSaved : c.afterSaved.slice(1)).map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 14 }}><T k="h3" accessibilityRole="none" c={l.pinkInk} style={{ width: 20 }}>{i + 1}</T><T style={{ flex: 1, paddingTop: 3 }}>{x}</T></View>)}</View>
        {hasPhoneCalendar() && <Btn title={c.calendar} icon="calendar-outline" tone="line" onPress={() => void putInCalendar({ title: d.title, day: d.day, start: d.start, end: d.end, place: studio ? name : d.place, words: name }).catch(() => {})} />}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingVertical: 12, gap: 8, borderTopWidth: 1, borderColor: l.rule }}>{owes && <Btn title={c.payTitle} wide onPress={() => setPaying(true)} />}<Btn title={c.follow} tone={owes ? 'line' : 'pink'} wide onPress={follow} /></View>
      {done.handoff && <HandoffCheckoutSheet visible={paying} onClose={() => setPaying(false)} onSettled={() => setPaid(true)} handoff={{ type: 'BOOKING_DECLARATION', ...done.handoff }} title={c.payTitle} subtitle={c.paySub(PERCENT[d.plan])} amountLabel={done.amount} />}
    </View>
  );
}
