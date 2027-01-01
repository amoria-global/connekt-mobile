/** The studio at a glance: today's shoot or the newest print on the backdrop, the week as a strip of film, and what waits for an answer. */
import { useCallback, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRole } from '@/features/auth/role';
import { env } from '@/config/env';
import { getPhotographerAnalytics } from '@/features/analytics/api';
import { closeDay, listClosedDays, openDay } from '@/features/availability/closedDays';
import { isLiveNow } from '@/features/client/homeModel';
import { dealOrNothing } from '@/features/deal/api';
import { listPhotographerEvents } from '@/features/events/api';
import type { EventItem } from '@/features/events/types';
import { listAlbums } from '@/features/gallery/api';
import { useSellChooser } from '@/features/gallery/SellChooserSheet';
import { getHostingEligibility } from '@/features/hosting/api';
import { listOpportunities } from '@/features/hybrid/api';
import { showIncomingOpportunity } from '@/features/hybrid/GlobalOpportunityCallNotifier';
import { StandCard } from '@/features/onboarding/studio/StandCard';
import { listReceivedPhotobooks } from '@/features/photobooks/api';
import { bucketOf, eventDay, shiftDays } from '@/features/photographer/schedule';
import { UsernamePrompt } from '@/features/profile/UsernamePrompt';
import { ServiceAreaPrompt } from '@/features/serviceArea/ServiceAreaPrompt';
import { getWallet } from '@/features/wallet/api';
import { selectWalletStats } from '@/features/wallet/moneyView';
import { WorkspaceBanner } from '@/features/workspace/WorkspaceBanner';
import { useAsync } from '@/hooks/useAsync';
import { useForegroundPolling } from '@/hooks/useForegroundPolling';
import { useAuth } from '@/store/auth';
import { useCurrency } from '@/store/currency';
import { useLanguage } from '@/store/language';
import { selectIsShared, useWorkspace } from '@/store/workspace';
import { formatPrice } from '@/utils/format';
import { Btn, feel, FIXED, Pen, Print, T, useLook } from '../kit';
import { useCounts } from '../shell/counts';
import { capital, dayOf } from '../things';
import { Goals, Grow } from './Grow';
import { clock, Failed, Head, Later, named, Part, Pass, Purse, Room, Top, useGo, useToday, WaitsFor } from './parts';
import { comingUp, daysTo, waitingFor } from './waiting';
import { useHomeWords } from './words';
import { localeOf } from '../locale';

const ROOM = { night: require('../../../assets/next/rooms/studio-night.webp'), day: require('../../../assets/next/rooms/studio-day.webp') }, NONE: never[] = [];

export default function Studio() {
  useCurrency((s) => s.currency);
  const w = useHomeWords(), go = useGo(), today = useToday(), me = useAuth((s) => s.user), counts = useCounts(), { isCollaboratorWorkspace: helper } = useRole(), shared = useWorkspace(selectIsShared);
  const events = useAsync(useCallback(() => listPhotographerEvents(), [])), albums = useAsync(useCallback(() => listAlbums('Photographer'), [])), received = useAsync(useCallback(() => (shared ? Promise.resolve([]) : listReceivedPhotobooks()), [shared]));
  const asked = useAsync(useCallback(() => (env.hybridBookingEnabled ? listOpportunities() : Promise.resolve([])), [])), wallet = useAsync(useCallback(() => (helper ? Promise.resolve(null) : getWallet()), [helper])), figures = useAsync(useCallback(() => getPhotographerAnalytics(), [])), host = useAsync(getHostingEligibility);
  // A request lives for minutes, so this one is asked often while the app is open. The phone rings for it by itself.
  useForegroundPolling(asked.refreshQuietly, 15_000, env.hybridBookingEnabled);
  const list = events.data ?? NONE, sure = comingUp(list, today).filter((e) => bucketOf(e) !== 'pending'), now = sure.find((e) => eventDay(e) === today || isLiveNow(e)), next = now ?? sure[0], nextId = next ? String(next.id) : '';
  const deal = useAsync(useCallback(() => (nextId && !shared ? dealOrNothing(nextId) : Promise.resolve(null)), [nextId, shared]));
  const waits = waitingFor({ who: 'photographer', today, events: list, received: received.data ?? undefined, requests: asked.data ?? undefined, albums: albums.data ?? undefined, deal: deal.data, letters: counts.letters, kyc: me?.customerId && !helper && !shared ? me.kycStatus ?? 'NONE' : undefined, walletHeld: wallet.data?.status === 'SUSPENDED' });
  const money = wallet.data ? selectWalletStats(wallet.data, 'photographer') : null, [seen, setSeen] = useState(false), sell = useSellChooser(), soon = sure.filter((e) => daysTo(eventDay(e) ?? today, today) < 7).length, f = figures.data;
  const print = albums.data?.find((a) => a.previews?.length)?.previews?.[0];
  const rest = next ? sure.filter((e) => e.id !== next.id).slice(0, 3) : [];

  return (
    <View style={{ flex: 1 }}>
      <Room photo sources={[events, albums, received, asked, figures, wallet, deal]}>
        {now ? <ShootToday event={now} name={named(me?.firstName)} />
          : <Backdrop name={named(me?.firstName)} print={print} line={events.data ? w.studio.line(soon) : ' '} requests={counts.requests} onSell={helper || shared ? undefined : sell.open} mayHost={!!host.data?.canHostFree} owner={!helper && !shared} />}
        <View style={{ gap: 14, paddingHorizontal: 20 }}>
          {shared ? <WorkspaceBanner /> : null}
          {helper || shared ? null : <><StandCard review={me?.profileReviewStatus} comment={me?.reviewComment} /><UsernamePrompt /><ServiceAreaPrompt /></>}
        </View>
        <WaitsFor list={waits} ready={!events.loading || !!events.data} onRequest={(id) => showIncomingOpportunity(id, 'details')} />
        {events.error && !events.data ? <Failed onAgain={events.refresh} /> : null}
        <Week events={list} today={today} mayClose={!shared && !helper} />
        {!now && next ? <Part><Head title={w.next.title} all={w.next.all} onAll={() => go('/events')} /><View style={{ paddingHorizontal: 20 }}><Pass event={next} today={today} who={next.clientName ? w.extra.from(named(next.clientName)) : undefined} onPress={() => go(`/event/${next.id}`)} /></View>{rest.length > 0 && <Later events={rest} today={today} />}</Part>
          : rest.length > 0 ? <Part><Head title={w.next.title} all={w.next.all} onAll={() => go('/events')} /><Later events={rest} today={today} /></Part> : null}
        {!helper && money && wallet.data ? (
          <Part><Head title={w.money.title} all={shared ? undefined : w.extra.figures} onAll={() => go('/analytics')} />
            <Purse value={formatPrice(money.hero.value, wallet.data.currency)} more={money.pendingChip ? [[w.money.pending, formatPrice(money.pendingChip.value, wallet.data.currency)]] : []} seen={seen} onSeen={() => setSeen(!seen)}>{shared ? null : <><Btn title={w.money.withdraw} small onPress={() => go('/withdraw')} /><Btn title={w.money.history} small tone="glass" onPress={() => go('/wallet')} /></>}</Purse>
          </Part>
        ) : null}
        {helper ? null : <Goals rating={f && f.averageRating > 0 ? f.averageRating : null} seen={seen} />}
        {helper || shared ? null : <Grow firstName={me?.firstName} id={me?.customerId} />}
      </Room>
      {sell.chooser}
    </View>
  );
}

/** The studio itself. Their own newest picture hangs in the light. */
function Backdrop({ name, print, line, requests, onSell, mayHost, owner }: { name: string; print?: string; line: string; requests: number; onSell?: () => void; mayHost: boolean; owner: boolean }) {
  const l = useLook(), w = useHomeWords(), s = w.studio, go = useGo(), safe = useSafeAreaInsets(), { width: W } = useWindowDimensions(), high = Math.min(W * 1.12, 540), pw = Math.min(W * 0.37, 190);
  return (
    <View style={{ backgroundColor: l.page }}>
      <View style={{ height: high + safe.top * 0.4 }}>
        <Image source={l.dark ? ROOM.night : ROOM.day} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition={l.dark ? 'center' : 'left'} />
        <LinearGradient colors={[FIXED.shade, FIXED.veil]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: safe.top + 90 }} /><LinearGradient colors={[`${l.page}00`, l.page]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: high * 0.3 }} />
        {!!print && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: l.dark ? W * 0.5 - pw * 0.42 : W * 0.5 - pw * 0.62, top: high * 0.34 }}><Print src={print} w={pw} h={pw * 1.24} turn={-1.4} /></View>}
        <View style={{ position: 'absolute', left: 0, right: 0, top: safe.top + 6 }}><Top name={name} c={FIXED.white} dark /></View>
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: -18, gap: 4 }}><Pen text={s.title} /><T c={l.soft}>{line}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
          {requests > 0 && <Btn title={`${s.requests} (${requests})`} onPress={() => go('/bookings?tab=opportunities')} />}
          {onSell && <Btn title={s.sell} tone={requests > 0 ? 'line' : 'pink'} icon="pricetag-outline" onPress={onSell} />}
          {owner && <Btn title={s.add} tone="line" icon="add" onPress={() => go('/packages')} />}{mayHost && owner && <Btn title={s.live} tone="line" icon="radio-outline" onPress={() => go('/host/new')} />}
        </View>
      </View>
    </View>
  );
}

/** A day with a shoot belongs to that shoot: where it is, and how to get there. */
function ShootToday({ event: e, name }: { event: EventItem; name: string }) {
  const w = useHomeWords(), go = useGo(), safe = useSafeAreaInsets(), { width: W } = useWindowDimensions(), high = Math.min(W * 1.08, 520);
  return (
    <View style={{ height: high + safe.top * 0.4, justifyContent: 'flex-end', backgroundColor: FIXED.black }}>
      <Image source={e.coverImage ? { uri: e.coverImage } : ROOM.night} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" transition={200} />
      <LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.veil, FIXED.shade, FIXED.deep]} locations={[0, 0.24, 0.36, 0.56, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: safe.top + 6 }}><Top name={name} c={FIXED.white} dark /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={[w.next.today, clock(e), named(e.title), named(e.location)].filter(Boolean).join(', ')} onPress={() => { feel(); go(`/event/${e.id}`); }} style={{ paddingHorizontal: 20, gap: 3 }}>
        <View style={{ flexDirection: 'row' }}><View style={{ paddingHorizontal: 11, paddingVertical: 4, borderRadius: 14, backgroundColor: isLiveNow(e) ? FIXED.live : FIXED.white, marginBottom: 4 }}><T b c={isLiveNow(e) ? FIXED.white : FIXED.paperInk}>{isLiveNow(e) ? w.next.live : [w.next.today, clock(e)].filter(Boolean).join(', ')}</T></View></View>
        <T k="h1" part c={FIXED.white} numberOfLines={2}>{named(e.title)}</T>{!!e.location && <T b c={FIXED.white} numberOfLines={2}>{named(e.location)}</T>}{!!e.clientName && <T c={FIXED.onDarkSoft}>{w.extra.from(named(e.clientName))}</T>}
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 18 }}>
        {!!e.location && <Btn title={w.extra.way} icon="navigate" onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(e.location ?? '')}`).catch(() => undefined)} />}
        {!!e.clientId && <Btn title={w.extra.write} icon="chatbubble-outline" tone="glass" onPress={() => go(`/conversation/${e.clientId}?name=${encodeURIComponent(e.clientName ?? '')}`)} />}
      </View>
    </View>
  );
}

const Holes = ({ n }: { n: number }) => <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', height: 20, alignItems: 'center' }}>{Array.from({ length: n * 6 }, (_, i) => <View key={i} style={{ width: 9, height: 7, borderRadius: 2, backgroundColor: FIXED.hole, opacity: 0.85 }} />)}</View>;

/** Two weeks on a strip of film. A day with a shoot is exposed, a free day closes at a press, a closed day is scratched out. */
function Week({ events, today, mayClose }: { events: EventItem[]; today: string; mayClose: boolean }) {
  const l = useLook(), w = useHomeWords(), k = w.week, go = useGo(), language = useLanguage((s) => s.language), shut = useAsync(useCallback(() => (mayClose ? listClosedDays(today, shiftDays(today, 27)) : Promise.resolve([])), [mayClose, today]));
  const [own, setOwn] = useState<{ of: string[] | null; days: Record<string, boolean> }>({ of: null, days: {} }), [wrong, setWrong] = useState(false), busy = useRef(new Set<string>()), { fontScale } = useWindowDimensions(), big = Math.min(1.6, Math.max(1, fontScale)), wide = Math.round(108 * (1 + (big - 1) * 0.7)), high = Math.round(124 * big), days = useMemo(() => Array.from({ length: 14 }, (_, i) => shiftDays(today, i)), [today]);
  // What was pressed here counts until the server has been read again.
  const mine = own.of === shut.data ? own.days : {}, setMine = (d: string, v: boolean) => setOwn((o) => ({ of: shut.data, days: { ...(o.of === shut.data ? o.days : {}), [d]: v } }));
  const isShut = (d: string) => mine[d] ?? !!shut.data?.includes(d);
  const press = async (d: string) => {
    if (busy.current.has(d)) return;
    const was = isShut(d); busy.current.add(d); feel('press'); setWrong(false); setMine(d, !was);
    try { await (was ? openDay(d) : closeDay(d)); } catch { setMine(d, was); setWrong(true); } finally { busy.current.delete(d); }
  };
  return (
    <Part><Head title={k.title} all={w.next.all} onAll={() => go('/events')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ backgroundColor: FIXED.film }} contentContainerStyle={{ paddingHorizontal: 14 }}>
        <View><Holes n={days.length} />
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {days.map((d) => {
              const on = events.filter((e) => eventDay(e) === d && bucketOf(e) !== 'cancelled'), first = on[0], closed = !first && isShut(d), date = dayOf(d), long = capital(date.toLocaleDateString(localeOf(language), { weekday: 'long', day: 'numeric', month: 'long' })), is = d === today, ink = is ? FIXED.amber : FIXED.white;
              return (
                <Pressable key={d} disabled={!first && !mayClose} accessibilityRole="button" accessibilityState={first ? undefined : { selected: closed }} accessibilityLabel={first ? `${long}, ${named(first.title)}, ${clock(first)}` : closed ? k.reopen(long) : k.close(long)} onPress={() => { if (first) { feel(); go(on.length > 1 ? '/events' : `/event/${first.id}`); } else void press(d); }}
                  style={{ width: wide, height: high, borderRadius: 3, overflow: 'hidden', backgroundColor: closed ? FIXED.black : FIXED.frame, padding: 8, justifyContent: 'space-between' }}>
                  {first?.coverImage && <><Image source={{ uri: first.coverImage }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" transition={180} /><LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.shade, FIXED.deep]} locations={[0, 0.36, 0.56, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} /></>}
                  {closed && <Svg width={wide} height={high} style={{ position: 'absolute' }}><Line x1={wide * 0.14} y1={high * 0.9} x2={wide * 0.88} y2={high * 0.1} stroke={FIXED.scratch} strokeWidth={2} /></Svg>}
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><T b c={ink} maxFontSizeMultiplier={1.6} style={{ fontSize: 23, lineHeight: 26 }}>{date.getDate()}</T><T k="fine" b c={ink} maxFontSizeMultiplier={1.6}>{is ? w.next.today : capital(date.toLocaleDateString(localeOf(language), { weekday: 'short' }))}</T></View>
                  <View><T b c={first ? FIXED.white : FIXED.onDarkSoft} numberOfLines={2} maxFontSizeMultiplier={1.6} style={{ fontSize: 16, lineHeight: 18 }}>{first ? named(first.title) : closed ? k.off : k.free}</T>{first && <T k="fine" c={bucketOf(first) === 'pending' ? FIXED.amber : FIXED.onDark} numberOfLines={1} maxFontSizeMultiplier={1.6}>{[clock(first), on.length > 1 ? w.more(on.length - 1) : ''].filter(Boolean).join(', ')}</T>}</View>
                </Pressable>
              );
            })}
          </View><Holes n={days.length} /></View>
      </ScrollView>
      {wrong ? <T c={l.red} accessibilityRole="alert" style={{ paddingHorizontal: 20 }}>{w.extra.saved}</T> : mayClose ? <T c={l.soft} style={{ paddingHorizontal: 20 }}>{k.line}</T> : null}
    </Part>
  );
}
