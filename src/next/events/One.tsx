/**
 * One event, for everybody who has a part in it: the room it will fill, the way there in stamps, who stands behind the camera, and what is
 * agreed. What may be done and what happens then is decided by the page (app/(app)/event/[id].tsx); this only shows it.
 */
import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { bookingTrack } from '@/features/events/bookingTrack';
import { eventStatus } from '@/features/events/clientEventsModel';
import { ListingNote } from '@/features/events/ListingNotice';
import type { EventItem } from '@/features/events/types';
import type { parseEventOfferBrief } from '@/features/hybrid/offerBrief';
import { eventDay } from '@/features/photographer/schedule';
import { sayFor } from '@/features/wishes/naming';
import { useSharedT } from '@/i18n/sharedStrings';
import { named, useGo, useToday } from '../home/parts';
import { daysTo } from '../home/waiting';
import { Btn, FIXED, T, useLook } from '../kit';
import { Acts, Block, Facts, Page, Poster, Stamps, useWhen, type Deed } from '../page';
import { Card, Sum } from '../things';
import { useEventWords } from '../words/events';
import { useOneWords } from '../words/one';
import { usePhoneWords } from '../words/phone';

type Can = Record<'accept' | 'album' | 'stream' | 'finish' | 'golive' | 'pause' | 'confirm' | 'waitAlbum' | 'remove', boolean>;
type Do = Record<'accept' | 'decline' | 'album' | 'stream' | 'finish' | 'publish' | 'unpublish' | 'pause' | 'resume' | 'remove' | 'confirm' | 'rate' | 'qr' | 'share' | 'code' | 'wishes' | 'answers' | 'post' | 'instead' | 'control' | 'refresh', () => void>;

export function One({ event: e, photographer, owner, can, on, busy, money, brief, about, search, deal, invites }: {
  event: EventItem; photographer: boolean; owner: boolean; can: Can; on: Do; busy: string | null; money?: string | null; brief: ReturnType<typeof parseEventOfferBrief>; about?: string;
  /** Where the search for a photographer stands, for an event without one. */ search: 'ended' | 'ready' | 'looking' | 'none' | null; /** The contract, cancelling and complaints. */ deal: ReactNode; /** Whether guests may invite others to write. */ invites?: ReactNode;
}) {
  const w = useEventWords(), p = usePhoneWords(), o = useOneWords(), l = useLook(), go = useGo(), when = useWhen(), today = useToday(), { tr } = useSharedT(), say = sayFor(e), [long, setLong] = useState(false);
  const name = named(e.title), d = eventDay(e), n = d ? daysTo(d, today) : null, s = (e.status ?? '').toUpperCase(), booking = (e.bookingStatus ?? '').toUpperCase(), live = s === 'ONGOING' || ['live', 'connected'].includes((e.streamStatus ?? '').toLowerCase());
  const label = eventStatus(e).label, state = p.states[label] ?? label, track = bookingTrack(e), times = [(e.startTime ?? '').slice(0, 5), (e.endTime ?? '').slice(0, 5)].filter(Boolean).join(` ${o.until} `);
  const qr = e.published && { word: p.qr, icon: 'qr-code-outline' as const, go: on.qr }, share = e.published && { word: p.share, icon: 'share-social-outline' as const, go: on.share }, wishes = { word: say(p.wishes), icon: 'chatbubbles-outline' as const, go: on.wishes };

  const front: (Deed | false)[] = photographer
    ? can.accept ? [{ word: w.accept, go: on.accept, off: busy === 'accept' }, { word: w.decline, go: on.decline, off: busy === 'decline' }] : [can.stream && { word: w.stream, icon: 'radio-outline', hot: live, go: on.stream }, can.album && { word: w.deliver, icon: 'images-outline', go: on.album }, can.finish && { word: w.finish, icon: 'checkmark-done', go: on.finish, off: busy === 'photog-complete' }]
    : owner ? [
      can.confirm && { word: o.done, icon: 'checkmark-done', go: on.confirm }, can.golive && { word: o.golive, icon: 'radio-outline', hot: true, go: on.control }, s === 'PAUSED' && { word: o.resume, icon: 'play-outline', go: on.resume, off: busy === 'resume' },
      !e.published && s !== 'COMPLETED' && !s.includes('CANCEL') && { word: o.publish, icon: 'megaphone-outline', go: on.publish, off: busy === 'publish' }, wishes,
    ] : [];
  const also: (Deed | false | undefined)[] = photographer ? (can.accept ? [] : [wishes, share, qr]) : owner ? [
    { word: p.edit, icon: 'create-outline', go: () => go(`/event/new?editId=${e.id}`) }, qr, share, !!e.streamInviteToken && { word: o.code(e.streamInviteToken), icon: 'key-outline', go: on.code }, { word: p.geo, icon: 'globe-outline', go: () => go(`/event/geo-pricing?eventId=${e.id}`) },
    !!e.photographerName && { word: o.rate, icon: 'star-outline', go: on.rate }, can.waitAlbum && { word: o.waitAlbum, icon: 'hourglass-outline', go: on.confirm }, e.streamStatus === 'ended' && s !== 'PAUSED' && { word: o.reset, icon: 'refresh-outline', go: on.control },
    can.pause && { word: o.pause, icon: 'pause-outline', go: on.pause, off: busy === 'pause' }, !!e.published && { word: o.unpublish, icon: 'eye-off-outline', go: on.unpublish, off: busy === 'publish' }, can.remove && { word: o.remove, icon: 'trash-outline', bad: true, go: on.remove, off: busy === 'delete' },
  ] : [];

  const b = brief && ([[o.labels.mode, brief.coverageModeLabel], [o.labels.hours, brief.coverageHoursLabel], [o.labels.photos, brief.editedPhotosLabel], [o.labels.short, brief.shortVideosLabel], [o.labels.long, brief.longVideosLabel], [o.labels.book, brief.photoBookLabel], [o.labels.album, brief.photoAlbumLabel], [o.labels.wall, brief.wallPortraitsLabel], [o.labels.digital, brief.digitalDeliveryLabel], [o.labels.print, brief.printDeliveryLabel], [o.labels.style, brief.styleLabel]] as [string, string | undefined][]).filter((x): x is [string, string] => !!x[1]).map(([k, v]): [string, string] => [k, tr(v)]);
  const map = e.location ? <View style={{ gap: 2 }}><T b>{named(e.location)}</T><Btn title={w.map} tone="text" small onPress={() => { Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.location!)}`).catch(() => {}); }} style={{ alignSelf: 'flex-start' }} /></View> : <T b>{w.noPlace}</T>;

  return (
    <Page pad={false} onRefresh={on.refresh}>
      <View style={{ paddingHorizontal: 20 }}><Poster height={340} src={e.coverImage} name={name} date={d ?? undefined} live={live ? w.live : undefined} small={live || n === null || n < 0 ? state : n === 0 ? w.today : n === 1 ? w.tomorrow : w.inDays(n)} line={[when(d, times, true), named(e.location)].filter(Boolean).join(', ')} label={name} onPress={e.published && !photographer ? () => go(`/(public)/event/${e.id}`) : undefined} /></View>
      <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
        {!live && n !== null && n >= 0 && <T b style={{ marginBottom: 10 }}>{state}</T>}
        {(front.some(Boolean) || also.some(Boolean)) && <Acts name={name} deeds={front} also={also} show={2} tone={front.filter(Boolean)[0] === wishes ? 'navy' : 'pink'} />}
        {can.waitAlbum && <T c={l.wait} style={{ marginTop: 10 }}>{o.waitAlbum}. {o.waitAlbumLine}</T>}
        <View style={{ marginTop: 14 }}><ListingNote event={e} /></View>
        {!!about && <View style={{ marginTop: 6 }}><T style={{ fontSize: 18, lineHeight: 26 }} numberOfLines={long ? undefined : 5}>{about}</T>{about.length > 260 && <Btn title={long ? o.less : o.all} tone="text" small onPress={() => setLong(!long)} style={{ alignSelf: 'flex-start' }} />}</View>}
        {deal}
        {track && <Block title={w.way} gap={4}><Stamps steps={track.map((t) => ({ label: o.steps[t.label] ?? t.label }))} done={track.filter((t) => t.state === 'done').length} /></Block>}
        {e.photographerName && !photographer ? (
          <Block title={w.who} gap={8}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: l.fill }}><T k="h2" c={FIXED.white}>{named(e.photographerName).slice(0, 1)}</T></View>
              <View style={{ flex: 1 }}><T k="h3">{named(e.photographerName)}</T>{!!booking && <T b c={booking === 'ACCEPTED' ? l.good : booking === 'PENDING' ? l.wait : l.red}>{booking === 'ACCEPTED' ? o.accepted : booking === 'PENDING' ? o.pending : ['DECLINED', 'REJECTED'].includes(booking) ? o.declined : p.states.Cancelled}</T>}</View></View>
            {!!e.photographerId && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Btn title={o.message} tone="line" small icon="chatbubble-outline" onPress={() => go(`/conversation/${e.photographerId}?name=${encodeURIComponent(e.photographerName ?? '')}`)} /><Btn title={w.open} tone="text" small onPress={() => go(`/photographer/${e.photographerId}`)} /></View>}
          </Block>
        ) : owner && search && (
          <Block title={w.who}><T c={l.soft}>{o[search]}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{search === 'ready' || search === 'looking' ? <Btn title={search === 'ready' ? w.choose : w.answers} tone="navy" onPress={on.answers} /> : <><Btn title={search === 'ended' ? o.again : w.post} tone="navy" onPress={on.post} /><Btn title={o.instead} tone="line" busy={busy === 'to-direct'} onPress={on.instead} /></>}</View></Block>
        )}
        {(e.packageName || money) && <Block title={w.booked}><Card metal={e.packageName ? 'gold' : 'steel'}><Sum name={e.packageName ? o.pack : o.price} value={named(e.packageName) || money || ''} big c={e.packageName ? FIXED.metalInk : FIXED.white} />{!!e.packageName && !!money && <T b c={FIXED.metalInk}>{money}</T>}</Card></Block>}
        {!!b?.length && <Block title={o.brief} gap={2}><Facts list={b} /></Block>}
        <Block title={w.facts} gap={2}><Facts list={[
          [w.when, [when(d, undefined, true), times].filter(Boolean).join(', ')], [w.place, map], !!e.clientName && [o.client, named(e.clientName)], !!e.maxGuests && e.maxGuests > 0 && [o.guests, `${e.guestCount ?? 0} / ${e.maxGuests}`], !!e.category && [o.kind, tr(named(e.category))],
          !!e.eventVisibility && [o.open, e.eventVisibility.toUpperCase() === 'PRIVATE' ? o.priv : o.pub], !!e.completionStatus && (!!e.photographerName || e.completionStatus.toUpperCase() !== 'NOT_COMPLETED') && [o.completion, o.completions[e.completionStatus.toUpperCase()] ?? tr(e.completionStatus.replace(/_/g, ' ').toLowerCase())],
        ]} /></Block>
        {photographer && !!e.clientId && <Btn title={o.message2} tone="line" small icon="chatbubble-outline" onPress={() => go(`/conversation/${e.clientId}?name=${encodeURIComponent(e.clientName ?? '')}`)} style={{ alignSelf: 'flex-start', marginTop: 12 }} />}
        {invites && <View style={{ marginTop: 26 }}>{invites}</View>}
      </View>
    </Page>
  );
}
