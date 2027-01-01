/** The bookings of a photographer. Requests stand on top on paper, then what is on now, what comes, and what has been. */
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { acceptEventBooking, declineEventBooking, dismissPhotographerEvent, listPhotographerEvents } from '@/features/events/api';
import { EventQrSheet } from '@/features/events/EventQrSheet';
import { countsOf, dayFilter, emptyInfo, filterEvents, groupEvents, type StatusFilter, type StatusKey } from '@/features/events/eventsFilter';
import { CREATE_LABEL, type GetStartedKey } from '@/features/events/getStarted';
import { GetStartedSheet } from '@/features/events/GetStartedSheet';
import type { EventItem } from '@/features/events/types';
import { useCanCreate } from '@/features/events/useCanCreate';
import { useGetStarted } from '@/features/events/useGetStarted';
import { useSellChooser } from '@/features/gallery/SellChooserSheet';
import { bucketOf, dayKey, eventDay } from '@/features/photographer/schedule';
import { sayFor } from '@/features/wishes/naming';
import { useAsync } from '@/hooks/useAsync';
import { useNow } from '@/hooks/useNow';
import { Chip, NavRow, Words } from '../bridge';
import Calendar from '../Calendar';
import { named, Room, useGo } from '../home/parts';
import { Ask, Btn, Field, Missing, Nothing, Round, Shape, Sheet, T, useLook } from '../kit';
import { Acts, Block, Line, RoomHead, useWhen, type Deed } from '../page';
import { Request } from '../things';
import { useEventWords } from '../words/events';
import { usePhoneWords } from '../words/phone';
import { Chips } from './parts';

export default function Studio({ help }: { help?: string }) {
  const w = useEventWords(), p = usePhoneWords(), l = useLook(), go = useGo(), when = useWhen(), now = useNow(), may = useCanCreate(), sell = useSellChooser();
  const asked = useAsync(listPhotographerEvents), all = useMemo(() => asked.data ?? [], [asked.data]), begin = useGetStarted({ listLoaded: !!asked.data, hasItems: all.length > 0, reopenKey: help });
  const [status, setStatus] = useState<StatusFilter>('all'), [day, setDay] = useState<string | null>(null), [q, setQ] = useState(''), [finding, setFinding] = useState(false), [cal, setCal] = useState(false), [busy, setBusy] = useState(false), [wrong, setWrong] = useState('');
  const [take, setTake] = useState<EventItem | null>(null), [refuse, setRefuse] = useState<EventItem | null>(null), [why, setWhy] = useState(''), [away, setAway] = useState<EventItem | null>(null), [early, setEarly] = useState<EventItem | null>(null), [qr, setQr] = useState<EventItem | null>(null);
  const date = day ? dayFilter(day) : null, f = { status, date, search: q }, counts = countsOf(all, { date, search: q }, now), list = filterEvents(all, f, now), asks = (e: EventItem) => bucketOf(e) === 'pending', waiting = list.filter(asks), groups = groupEvents(list.filter((e) => !asks(e)), now), none = !list.length && all.length ? emptyInfo(all, f, now) : null;
  const marks = useMemo(() => { const m = new Map<string, number>(); for (const e of all) { const d = eventDay(e); if (d) m.set(d, (m.get(d) ?? 0) + 1); } return m; }, [all]), { refresh } = asked;
  const run = useCallback(async (what: () => Promise<unknown>, done: () => void) => { setBusy(true); setWrong(''); try { await what(); done(); void refresh(); } catch { setWrong(p.failed); } finally { setBusy(false); } }, [refresh, p.failed]);

  // Streaming and albums hang off the public page of the event, so the server takes them only once it is published.
  const once = (e: EventItem, then: () => void) => () => { if (e.published || e.streamStatus === 'stopped') then(); else setEarly(e); };
  const deedsOf = (e: EventItem, k: StatusKey): { front: Deed[]; also: (Deed | false)[] } => {
    const stream: Deed = { word: w.stream, icon: 'radio-outline', hot: k === 'ongoing', go: once(e, () => go(`/stream/control/${e.id}`)) }, album: Deed = { word: w.deliver, icon: 'images-outline', go: once(e, () => go(`/album/new?eventId=${e.id}`)) }, over = k === 'completed', dead = bucketOf(e) === 'cancelled', ahead = !over && !dead && k !== 'ongoing';
    return {
      front: dead ? [] : over ? [album] : k === 'ongoing' ? [stream, album] : [],
      also: [{ word: w.open, go: () => go(`/event/${e.id}`) }, ahead && stream, ahead && album, { word: p.qr, icon: 'qr-code-outline', go: once(e, () => setQr(e)) }, { word: sayFor(e)(p.wishes), icon: 'chatbubbles-outline', go: () => go(`/event/wishes?id=${encodeURIComponent(e.id)}&title=${encodeURIComponent(e.title)}&category=${encodeURIComponent(e.category ?? '')}`) }, (over || dead) && { word: w.dismiss, icon: 'archive-outline', bad: true, go: () => setAway(e) }],
    };
  };
  const sides = [{ key: 'events', label: w.sides.events }, { key: '/gallery', label: w.sides.albums }, { key: '/content-albums', label: w.sides.content }, { key: '/photobooks', label: w.sides.photobooks }] as const;
  const name = (e: EventItem | null) => named(e?.title);

  return (
    <View style={{ flex: 1 }}>
      <Room sources={[asked]}>
        <RoomHead title={w.studioTitle}>{all.length > 0 && <><Round icon={finding ? 'close' : 'search'} label={finding ? p.clear : w.findShoot} onPress={() => { setFinding(!finding); setQ(''); }} /><Round icon={cal ? 'list-outline' : 'calendar-outline'} label={cal ? w.list : w.calendar} onPress={() => { setCal(!cal); setDay(null); }} /></>}</RoomHead>
        <View style={{ paddingTop: 10 }}><Words tabs={sides} value="events" label={w.side} edge={10} onChange={(k) => { if (k !== 'events') go(k); }} /></View>
        {finding && <View style={{ paddingHorizontal: 20, paddingTop: 10 }}><Field label="" hint={w.findShoot} icon="search" value={q} onChange={setQ} autoFocus returnKeyType="search" /></View>}
        {all.length > 0 && <Chips label={w.filter}>{(['all', 'upcoming', 'ongoing', 'completed'] as const).filter((k) => k === 'all' || k === status || counts[k] > 0).map((k) => <Chip key={k} label={k === 'all' ? w.all : w.groups[k]} count={counts[k]} selected={status === k} onPress={() => setStatus(k)} />)}</Chips>}
        {cal && <View style={{ paddingHorizontal: 20, paddingTop: 16 }}><Calendar marks={marks} value={day} onChange={setDay} /></View>}
        <View style={{ paddingHorizontal: 20 }}>
          {day && <Btn title={p.clear} tone="text" small onPress={() => setDay(null)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />}
          {asked.error ? <Missing say={asked.data ? p.old : w.missing} again={w.again} onAgain={refresh} /> : null}
          {asked.loading && !asked.data ? <View style={{ gap: 14, paddingTop: 22 }}><Shape h={170} /><Shape h={80} /><Shape h={80} /></View> : asked.data && !all.length ? <Nothing title={w.shoots0} line={w.shoots0Line}>{begin.actions.length > 0 && <Btn title={p.help} tone="line" small onPress={() => go(`/events?getStarted=${Date.now()}`)} />}</Nothing> : null}
          {none && <Nothing title={w.no} line={none.otherDays ? undefined : w.noLine}><View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>{none.nextDay && <Btn title={p.next} small onPress={() => setDay(none.nextDay)} />}<Btn title={day ? p.clear : w.all} tone="line" small onPress={() => { if (day) setDay(null); else { setStatus('all'); setQ(''); } }} /></View></Nothing>}
          {waiting.length > 0 && <Block title={w.sides.opportunities} gap={18}>{waiting.map((e) => <Request key={e.id} date={eventDay(e) ?? dayKey(new Date())} title={name(e)} lines={[[(e.startTime ?? '').slice(0, 5), (e.endTime ?? '').slice(0, 5)].filter(Boolean).join(' - '), named(e.location), [e.clientName && w.for(named(e.clientName)), named(e.packageName)].filter(Boolean).join(', ')].filter(Boolean)} yes={w.accept} no={w.decline} onYes={() => setTake(e)} onNo={() => setRefuse(e)} onPress={() => go(`/event/${e.id}`)} />)}</Block>}
          {(['ongoing', 'upcoming', 'completed'] as const).filter((k) => groups[k].length).map((k) => (
            <Block key={k} title={w.groups[k]} gap={0}>{groups[k].map((e, i) => { const { front, also } = deedsOf(e, k), dead = bucketOf(e) === 'cancelled'; return (
              <View key={e.id} style={{ borderTopWidth: i ? 1 : 0, borderColor: l.rule, paddingBottom: front.length ? 14 : 0 }}>
                <Line top={false} src={e.coverImage} date={eventDay(e) ?? undefined} title={name(e)} line={[when(eventDay(e), e.startTime), named(e.location)].filter(Boolean).join(', ')} more={<T c={dead ? l.red : l.soft}>{[dead ? p.states.Cancelled : '', e.clientName && w.for(named(e.clientName)), named(e.packageName)].filter(Boolean).join(', ')}</T>} onPress={() => go(`/event/${e.id}`)} end={front.length ? undefined : <Acts name={name(e)} deeds={[]} also={also} />} />
                {front.length > 0 && <Acts name={name(e)} deeds={front} also={also} />}
              </View>); })}</Block>
          ))}
          {may && !!asked.data && <View style={{ marginTop: 34 }}><NavRow icon="pricetag-outline" title={w.sell} onPress={sell.open} /><NavRow icon="radio-outline" title={w.stream} onPress={() => go('/host/new')} /></View>}
        </View>
      </Room>
      {sell.chooser}
      {begin.open && <GetStartedSheet actions={begin.actions} createLabel={CREATE_LABEL.host} initialDismissed={begin.dismissed} onClose={begin.close} onDismissChange={begin.setForever} onPick={(k: GetStartedKey) => { begin.close(); if (k === 'new-album') sell.open(); else go(k === 'photobook' ? '/photobook/new' : '/host/new'); }} />}
      <EventQrSheet visible={!!qr} onClose={() => setQr(null)} eventId={qr?.id ?? ''} title={qr?.title ?? ''} published={!!qr?.published} />
      <Ask open={!!take} title={p.acceptTitle} line={wrong || `${[name(take), when(take && eventDay(take), take?.startTime, true), named(take?.location)].filter(Boolean).join(', ')}. ${p.acceptLine}`} yes={p.acceptGo} no={p.notYet} red={false} busy={busy} onClose={() => { setTake(null); setWrong(''); }} onYes={() => { if (take) void run(() => acceptEventBooking(take.id), () => setTake(null)); }} />
      <Ask open={!!away} title={p.away} line={wrong || p.awayLine} yes={p.awayGo} no={p.keep} busy={busy} onClose={() => { setAway(null); setWrong(''); }} onYes={() => { if (away) void run(() => dismissPhotographerEvent(away.id), () => setAway(null)); }} />
      <Sheet open={!!refuse} onClose={() => { setRefuse(null); setWrong(''); }} title={p.refuse} closeLabel={p.notYet} fit><View style={{ paddingHorizontal: 20, paddingBottom: 18, gap: 16 }}><Field label={p.refuseLine(named(refuse?.clientName) || p.client)} hint={p.refuseHint} value={why} onChange={setWhy} maxLength={300} wrong={wrong} /><Btn title={p.refuseGo} tone="navy" wide busy={busy} onPress={() => { if (refuse) void run(() => declineEventBooking(refuse.id, why.trim()), () => { setRefuse(null); setWhy(''); }); }} /></View></Sheet>
      <Sheet open={!!early} onClose={() => setEarly(null)} title={p.unpublished} closeLabel={p.ok} fit><View style={{ paddingHorizontal: 20, paddingBottom: 18, gap: 16 }}><T c={l.soft}>{p.unpublishedLine(name(early))}</T><Btn title={p.ok} tone="navy" wide onPress={() => setEarly(null)} /></View></Sheet>
    </View>
  );
}
