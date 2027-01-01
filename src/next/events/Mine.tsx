/** The events of a client or an organizer. What is to come hangs on the wall as posters, each with the one thing to do next; what has been is a list. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { env } from '@/config/env';
import { BookingModeSelector, type BookingStep, type ExistingHybridEvent } from '@/features/booking/BookingModeSelector';
import { isLiveNow } from '@/features/client/homeModel';
import { listCoordinatorEvents, listEvents } from '@/features/events/api';
import { countByFilter, eventStatus, filterEvents, FILTERS, isPastEvent, sortEvents, type EventFilter, type EventSort } from '@/features/events/clientEventsModel';
import { EventQrSheet } from '@/features/events/EventQrSheet';
import { CREATE_LABEL, type GetStartedKey } from '@/features/events/getStarted';
import { GetStartedSheet } from '@/features/events/GetStartedSheet';
import type { EventItem } from '@/features/events/types';
import { useCanCreate } from '@/features/events/useCanCreate';
import { useGetStarted } from '@/features/events/useGetStarted';
import { ExploreChoiceSheet } from '@/features/hybrid/ExploreChoiceSheet';
import { eventDay } from '@/features/photographer/schedule';
import { sayFor } from '@/features/wishes/naming';
import { useAsync } from '@/hooks/useAsync';
import { Chip, NavRow } from '../bridge';
import Calendar from '../Calendar';
import { named, Room, useGo, useToday } from '../home/parts';
import { daysTo } from '../home/waiting';
import { Btn, feel, Field, FIXED, Missing, Nothing, Round, Shape, T, useLook } from '../kit';
import { Acts, Block, Line, Poster, RoomHead, showDeeds, useWhen, type Deed } from '../page';
import { useEventWords } from '../words/events';
import { usePhoneWords } from '../words/phone';
import { isHybridDraft, stepsOf, type Step } from './next';
import { Chips } from './parts';

const LINK = 'https://connekyt.com/user/events/view-event?id=', FIRST = 12;
type Order = 'soon' | 'newest' | 'oldest' | 'title';
const MODEL: Record<Order, EventSort> = { soon: 'date_asc', newest: 'newest', oldest: 'oldest', title: 'title_asc' };

export default function Mine({ organizer = false, search = '', help }: { organizer?: boolean; search?: string; /** Help asked to show how to begin. */ help?: string }) {
  const w = useEventWords(), p = usePhoneWords(), go = useGo(), today = useToday(), when = useWhen(), l = useLook();
  const asked = useAsync(organizer ? listCoordinatorEvents : listEvents), all = asked.data, may = useCanCreate();
  const begin = useGetStarted({ listLoaded: !!all, hasItems: (all?.length ?? 0) > 0, reopenKey: help });
  const [filter, setFilter] = useState<EventFilter>('all'), [q, setQ] = useState(search), [finding, setFinding] = useState(!!search), [order, setOrder] = useState<Order>('soon'), [cal, setCal] = useState(false), [day, setDay] = useState<string | null>(null), [shown, setShown] = useState(FIRST);
  const [qr, setQr] = useState<EventItem | null>(null), [step, setStep] = useState<BookingStep | null>(null), [post, setPost] = useState<ExistingHybridEvent | null>(null), [exploring, setExploring] = useState(false);
  useEffect(() => { if (search) { setQ(search); setFinding(true); } }, [search]);
  const counts = useMemo(() => countByFilter(all ?? [], today), [all, today]);
  const marks = useMemo(() => { const m = new Map<string, number>(); for (const e of all ?? []) { const d = eventDay(e); if (d) m.set(d, (m.get(d) ?? 0) + 1); } return m; }, [all]);
  const list = useMemo(() => sortEvents(filterEvents(all ?? [], filter, q, today).filter((e) => !day || eventDay(e) === day), MODEL[order]), [all, filter, q, today, day, order]);
  const over = (e: EventItem) => isPastEvent(e, today) && !isLiveNow(e), coming = list.filter((e) => !over(e)), been = order === 'soon' ? list.filter(over).reverse() : list.filter(over), old = Math.max(6, shown - coming.length);

  const make = () => { if (env.hybridBookingEnabled) { setPost(null); setStep('select'); } else go('/event/new'); };
  const ask = useCallback((e: EventItem) => { setPost({ id: e.id, title: e.title, eventDate: e.eventDate, startTime: e.startTime, endTime: e.endTime, city: e.city, venue: e.location, description: e.description, minBudget: e.minBudget, maxBudget: e.maxBudget }); setStep('select'); }, []);
  const deedsOf = (e: EventItem): { front: Deed[]; also: (Deed | false)[] } => {
    const open = () => go(`/event/${e.id}`), answers = () => go(`/event/candidates?id=${e.id}`);
    const word: Record<Step, Deed> = {
      watch: { word: p.watch, icon: 'play', hot: true, go: () => go(`/(public)/events/live-stream?id=${e.id}`) }, control: { word: p.control, icon: 'radio-outline', hot: true, go: open },
      draft: { word: p.draftGo, icon: 'create-outline', go: () => ask(e) }, answers: { word: w.answers, icon: 'people-outline', go: answers }, choose: { word: w.choose, icon: 'people-outline', go: answers }, ended: { word: p.states['Match timeout'], icon: 'people-outline', go: answers },
      post: { word: w.post, icon: 'megaphone-outline', go: () => ask(e) }, open: { word: w.open, icon: 'arrow-forward', go: open },
    };
    return {
      front: stepsOf(e, organizer).filter((s) => s !== 'open').map((s) => word[s]),
      also: [
        word.open, { word: p.edit, icon: 'create-outline', go: () => (isHybridDraft(e) ? ask(e) : go(`/event/new?editId=${e.id}`)) }, !!e.published && { word: p.qr, icon: 'qr-code-outline', go: () => setQr(e) },
        !!e.published && { word: p.share, icon: 'share-social-outline', go: () => { Share.share({ title: e.title, message: `${named(e.title)}\n${LINK}${e.id}` }).catch(() => {}); } },
        { word: sayFor(e)(p.wishes), icon: 'chatbubbles-outline', go: () => go(`/event/wishes?id=${encodeURIComponent(e.id)}&title=${encodeURIComponent(e.title)}&category=${encodeURIComponent(e.category ?? '')}`) }, organizer && { word: p.geo, icon: 'globe-outline', go: () => go(`/event/geo-pricing?eventId=${e.id}`) },
      ],
    };
  };
  const state = (e: EventItem) => { const s = eventStatus(e); return p.states[s.label] ?? s.label; }, reset = () => { setFilter('all'); setQ(''); setDay(null); };
  const names: Record<EventFilter, string> = { all: w.all, upcoming: w.upcoming, published: p.published, drafts: p.drafts, past: w.past };

  return (
    <View style={{ flex: 1 }}>
      <Room sources={[asked]}>
        <RoomHead title={w.title} line={all?.length ? undefined : w.line}>
          {!!all?.length && <><Round icon={finding ? 'close' : 'search'} label={finding ? p.clear : w.search} onPress={() => { setFinding(!finding); setQ(''); }} /><Round icon={cal ? 'list-outline' : 'calendar-outline'} label={cal ? p.views.list : w.calendar} onPress={() => { setCal(!cal); setDay(null); }} />{may && <Pressable accessibilityRole="button" accessibilityLabel={w.make} onPress={() => { feel('press'); make(); }} style={({ pressed }) => ({ width: 44, height: 44, marginLeft: 6, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: l.pink, transform: [{ scale: pressed ? 0.94 : 1 }] })}><Ionicons name="add" size={27} color={FIXED.white} /></Pressable>}</>}
        </RoomHead>
        {!!all?.length && finding && <View style={{ paddingHorizontal: 20, paddingTop: 12 }}><Field label="" hint={w.search} icon="search" value={q} onChange={(v) => { setQ(v); setShown(FIRST); }} autoFocus={!search} returnKeyType="search" /></View>}
        {!!all?.length && <Chips label={w.filter}>{FILTERS.filter((f) => f.key === 'all' || f.key === filter || counts[f.key] > 0).map((f) => <Chip key={f.key} label={names[f.key]} count={counts[f.key]} selected={filter === f.key} onPress={() => { setFilter(f.key); setShown(FIRST); }} />)}{(all?.length ?? 0) > 2 && <Chip label={`${p.sort}: ${p.sorts[order]}`} selected={false} onPress={() => showDeeds(p.sort, (['soon', 'newest', 'oldest', 'title'] as const).map((o) => ({ word: p.sorts[o], icon: o === order ? 'checkmark-circle' as const : 'ellipse-outline' as const, go: () => setOrder(o) })))} />}</Chips>}
        {cal && <View style={{ paddingHorizontal: 20, paddingTop: 16 }}><Calendar marks={marks} value={day} onChange={setDay} />{day && <Btn title={p.clear} tone="text" small onPress={() => setDay(null)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />}</View>}
        <View style={{ paddingHorizontal: 20 }}>
          {asked.error && all ? <Missing say={p.old} again={w.again} onAgain={asked.refresh} /> : null}
          {asked.loading && !all ? <View style={{ gap: 16, paddingTop: 22 }}><Shape h={300} /><Shape h={300} /></View>
            : asked.error && !all ? <Missing say={w.missing} again={w.again} onAgain={asked.refresh} />
              : !all?.length ? <Nothing title={w.none} line={w.noneLine}><View style={{ gap: 10, alignItems: 'center' }}>{may && <Btn title={w.make} icon="add" onPress={make} />}{begin.actions.length > 0 && <Btn title={p.help} tone="text" small onPress={() => go(`/events?getStarted=${Date.now()}`)} />}</View></Nothing>
                : !list.length ? <Nothing title={w.no} line={w.noLine}><Btn title={w.all} tone="line" small onPress={reset} /></Nothing> : null}
          {coming.slice(0, shown).map((e) => {
            const d = eventDay(e), n = d ? daysTo(d, today) : null, live = isLiveNow(e), { front, also } = deedsOf(e), name = named(e.title), away = live || n === null || n < 0 ? '' : n === 0 ? w.today : n === 1 ? w.tomorrow : w.inDays(n);
            return (
              <View key={e.id} style={{ paddingTop: 22, gap: 12 }}>
                <Poster src={e.coverImage} name={name} date={d ?? undefined} live={live ? w.live : undefined} small={away} line={[(e.startTime ?? '').slice(0, 5), named(e.location)].filter(Boolean).join(', ')} label={`${w.open}: ${name}, ${when(d, undefined, true)}`} onPress={() => go(`/event/${e.id}`)} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}><T b>{state(e)}</T><T c={l.soft}>{[e.photographerName ? w.by(named(e.photographerName)) : w.nobody, organizer && e.clientName ? w.for(named(e.clientName)) : ''].filter(Boolean).join(', ')}</T></View>
                  <Acts name={name} deeds={front} also={also} />
                </View>
              </View>
            );
          })}
          {been.length > 0 && (
            <Block title={p.past} gap={4}><View>{been.slice(0, old).map((e, i) => { const { front, also } = deedsOf(e), name = named(e.title); return <Line key={e.id} top={i > 0} src={e.coverImage} date={eventDay(e) ?? undefined} title={name} line={[when(eventDay(e)), named(e.photographerName)].filter(Boolean).join(', ')} onPress={() => go(`/event/${e.id}`)} label={`${w.open}: ${name}`} end={<Acts name={name} deeds={[]} also={[...front, ...also]} />} />; })}</View></Block>
          )}
          {(coming.length > shown || been.length > old) && <Btn title={p.more} tone="line" small onPress={() => setShown(shown + FIRST)} style={{ alignSelf: 'center', marginTop: 20 }} />}
          {!!all && (
            <View style={{ marginTop: 34 }}>
              {may && all.length > 0 && <Btn title={w.make} icon="add" wide onPress={make} style={{ marginBottom: 14 }} />}
              <NavRow icon="camera-outline" title={p.findPhotographer} onPress={() => go('/photographers')} />
              {organizer ? <NavRow icon="globe-outline" title={p.geo} onPress={() => go('/event/geo-pricing')} /> : <NavRow icon="play-circle-outline" title={p.whatsOn} onPress={() => setExploring(true)} />}
            </View>
          )}
        </View>
      </Room>
      {begin.open && <GetStartedSheet actions={begin.actions} createLabel={CREATE_LABEL.events} initialDismissed={begin.dismissed} onClose={begin.close} onDismissChange={begin.setForever} onPick={(k: GetStartedKey) => { begin.close(); if (k === 'photobook') go('/photobook/new'); else make(); }} />}
      <EventQrSheet visible={!!qr} onClose={() => setQr(null)} eventId={qr?.id ?? ''} title={qr?.title ?? ''} published={!!qr?.published} />
      <ExploreChoiceSheet visible={exploring} onClose={() => setExploring(false)} signedIn onPostEvent={() => { setPost(null); setStep('session'); }} />
      <BookingModeSelector visible={step !== null} initialStep={step ?? 'select'} existingEvent={post} onClose={() => { setStep(null); setPost(null); void asked.refresh(); }} onSelectDirect={() => { setStep(null); go('/event/new'); }} />
    </View>
  );
}
