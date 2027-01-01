/** Backstage. The next show decides what the room says and what the big button does. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { env } from '@/config/env';
import { getCoordinatorAnalytics, getCoordinatorPendingPayments, type PendingPayment } from '@/features/analytics/api';
import { BookingModeSelector, type BookingStep } from '@/features/booking/BookingModeSelector';
import { DUE_CURRENCY, isLiveNow, totalDue } from '@/features/client/homeModel';
import { listCoordinatorEvents } from '@/features/events/api';
import type { EventItem } from '@/features/events/types';
import { getHostingEligibility } from '@/features/hosting/api';
import { pendingPostEvent } from '@/features/hybrid/postEventIntent';
import { PayNowSheet } from '@/features/payments/PayNowSheet';
import { eventDay } from '@/features/photographer/schedule';
import { getWallet } from '@/features/wallet/api';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/store/auth';
import { useCurrency } from '@/store/currency';
import { formatPrice } from '@/utils/format';
import { Btn, feel, FIXED, Pen, Shape, T } from '../kit';
import { useCounts } from '../shell/counts';
import { clock, Failed, First, Head, Later, named, Part, Purse, Room, Top, useDay, useGo, useToday, WaitsFor } from './parts';
import { comingUp, daysTo, waitingFor } from './waiting';
import { useHomeWords } from './words';

const ROOM = require('../../../assets/next/rooms/backstage.webp'), NONE: never[] = [];

export default function Organizer() {
  useCurrency((s) => s.currency);
  const w = useHomeWords(), go = useGo(), today = useToday(), me = useAuth((s) => s.user), counts = useCounts();
  const events = useAsync(useCallback(() => listCoordinatorEvents(), [])), pending = useAsync(useCallback(() => getCoordinatorPendingPayments(), [])), figures = useAsync(useCallback(() => getCoordinatorAnalytics(), [])), wallet = useAsync(useCallback(() => getWallet(), [])), host = useAsync(getHostingEligibility);
  const list = events.data ?? NONE, coming = useMemo(() => comingUp(list, today), [list, today]), next = coming[0];
  const [pay, setPay] = useState<PendingPayment | null>(null), [booking, setBooking] = useState<BookingStep | null>(null), [seen, setSeen] = useState(false);
  useEffect(() => { if (env.hybridBookingEnabled && pendingPostEvent.take()) setBooking('session'); }, []);
  const plan = () => (env.hybridBookingEnabled ? setBooking('select') : go('/event/new'));
  const waits = waitingFor({ who: 'organizer', today, events: list, dues: pending.data ?? undefined, letters: counts.letters, kyc: me?.customerId ? me.kycStatus ?? 'NONE' : undefined, walletHeld: wallet.data?.status === 'SUSPENDED' });
  const first = !!events.data && !list.length, hello = w.first['event-coordinator'] as string[];
  return (
    <View style={{ flex: 1 }}>
      <Room photo sources={[events, pending, figures, wallet]}>
        <Stage next={next} today={today} loading={events.loading && !events.data} name={named(me?.firstName || me?.organizationName)} mayHost={!!host.data?.canHostFree} first={first} onPlan={plan} />
        {first && <First title={hello[0]} line={hello[1]} deed={hello[2]} onDeed={plan} others={[[w.first.book as string, () => go('/photographers')], [w.first.watch as string, () => go('/streams')]]} />}
        <WaitsFor list={waits} ready={!events.loading || !!events.data} first={first} onPay={setPay} />
        {events.error && !events.data ? <Failed onAgain={events.refresh} /> : null}
        {coming.length > 1 && <Part><Head title={w.next.title} all={w.next.all} onAll={() => go('/events')} /><Later events={coming.slice(1, 5)} today={today} /></Part>}
        {!first && <View style={{ paddingHorizontal: 20, paddingTop: 26 }}><Btn title={w.organizer.book} tone="line" icon="camera-outline" wide onPress={() => go('/photographers')} /></View>}
        {!!wallet.data && (
          <Part><Head title={w.money.title} all={w.extra.figures} onAll={() => go('/analytics')} />
            <Purse value={formatPrice(wallet.data.balanceAvailable, wallet.data.currency)} seen={seen} onSeen={() => setSeen(!seen)} more={[...(figures.data ? [[w.extra.taken, formatPrice(figures.data.totalRevenue, wallet.data.currency)] as [string, string]] : []), ...(pending.data ? [[w.extra.due, formatPrice(totalDue(pending.data), DUE_CURRENCY)] as [string, string]] : [])]}><Btn title={w.money.withdraw} small onPress={() => go('/withdraw')} /><Btn title={w.extra.pay} small tone="glass" onPress={() => go('/payroll')} /><Btn title={w.money.history} small tone="glass" onPress={() => go('/payments')} /></Purse>
          </Part>
        )}
      </Room>
      <PayNowSheet payment={pay} visible={!!pay} onClose={() => setPay(null)} onSuccess={() => { void pending.refresh(); void events.refresh(); }} />
      <BookingModeSelector visible={booking !== null} initialStep={booking ?? 'select'} onClose={() => setBooking(null)} />
    </View>
  );
}

function Stage({ next, today, loading, name, mayHost, first, onPlan }: { /** Nothing planned yet: the welcome below asks, so the stage does not ask too. */ first: boolean; next?: EventItem; today: string; loading: boolean; name: string; mayHost: boolean; onPlan: () => void }) {
  const w = useHomeWords(), o = w.organizer, go = useGo(), safe = useSafeAreaInsets(), { height: H } = useWindowDimensions(), n = next ? daysTo(eventDay(next) ?? today, today) : 0, live = !!next && isLiveNow(next);
  const title = !next ? o.none : live ? o.live : n <= 0 ? o.today : n === 1 ? o.tomorrow : o.days(n), at = next ? `/event/${next.id}` : '';
  return (
    <View style={{ minHeight: Math.max(430, H * 0.56), justifyContent: 'flex-end', paddingTop: safe.top + 6, backgroundColor: FIXED.black }}>
      <Image source={ROOM} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.max(430, H * 0.56) }} contentFit="cover" contentPosition="top" />
      <LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.deep, FIXED.black]} locations={[0, 0.16, 0.4, 0.8]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: safe.top + 6 }}><Top name={name} c={FIXED.white} dark /></View>
      <View style={{ paddingHorizontal: 20, paddingTop: 190, paddingBottom: 20, gap: 10 }}>
        {loading ? <><Shape h={44} w="80%" /><Shape h={24} w="55%" /></> : <><Pen text={title} plain={FIXED.white} /><T b c={FIXED.onDark} style={{ fontSize: 20, lineHeight: 25 }}>{next ? named(next.title) : o.noneLine}</T></>}
        {!loading && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
            {first ? null : !next ? <Btn title={o.plan} icon="add" onPress={onPlan} /> : live || (n <= 0 && next.hasLiveStream) ? <Red title={live ? o.back : o.golive} onPress={() => go(at)} /> : <Btn title={o.open} onPress={() => go(at)} />}
            {next ? <Btn title={o.plan} tone="glass" icon="add" onPress={onPlan} /> : mayHost && <Btn title={o.golive} tone="glass" icon="radio-outline" onPress={() => go('/host/new')} />}
          </View>
        )}
        {next && <CallSheet event={next} onOpen={() => go(at)} />}
      </View>
    </View>
  );
}

/** On air is red, everywhere, and nothing else is. */
function Red({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => { feel('press'); onPress(); }} style={({ pressed }) => ({ minHeight: 50, borderRadius: 25, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: FIXED.live, transform: [{ scale: pressed ? 0.97 : 1 }] })}><View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: FIXED.white }} /><T k="label" c={FIXED.white}>{title}</T></Pressable>;
}

/** What everybody backstage has on a clipboard: when, where, who, and whether it goes out live. */
function CallSheet({ event: e, onOpen }: { event: EventItem; onOpen: () => void }) {
  const w = useHomeWords(), s = w.sheet, go = useGo(), day = useDay(), d = eventDay(e);
  const facts: [string, string][] = [[s.when, [d ? day(d, 'long') : '', clock(e)].filter(Boolean).join(', ') || w.next.none], [s.where, named(e.location) || '…'], [s.who, named(e.photographerName) || s.nobody], [s.stream, e.hasLiveStream ? s.planned : s.off], ...(e.maxGuests ? [[s.guests, w.next.guests(e.maxGuests)] as [string, string]] : [])];
  return (
    <View style={{ marginTop: 26 }}>
      <View style={{ paddingTop: 30, paddingHorizontal: 18, paddingBottom: 8, borderRadius: 4, backgroundColor: FIXED.paper, transform: [{ rotate: '-0.6deg' }], boxShadow: '0 18px 34px -14px rgba(0,0,0,0.8)' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${s.title}, ${named(e.title)}. ${facts.map(([a, b]) => `${a}: ${b}`).join('. ')}`} onPress={() => { feel(); onOpen(); }}>
          <T k="h3" part c={FIXED.paperInk} style={{ marginBottom: 6 }}>{s.title}</T>
          {facts.map(([k, v]) => <View key={k} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderColor: FIXED.hole }}><T c={FIXED.paperSoft} style={{ width: 104 }}>{k}</T><T b c={FIXED.paperInk} style={{ flex: 1 }}>{v}</T></View>)}
        </Pressable>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, borderTopWidth: 1, borderColor: FIXED.hole }}>{([[s.wishes, `/event/${e.id}`], [s.team, '/streams'], [s.sales, '/payments']] as const).map(([word, to]) => <Pressable key={word} accessibilityRole="link" onPress={() => { feel(); go(to); }} style={{ minHeight: 46, justifyContent: 'center' }}><T b c={FIXED.paperInk} style={{ textDecorationLine: 'underline' }}>{word}</T></Pressable>)}</View>
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', alignSelf: 'center', top: -13, width: 96, height: 30, borderRadius: 6, overflow: 'hidden', boxShadow: '0 4px 8px rgba(0,0,0,0.5)' }}><LinearGradient colors={FIXED.silver} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: FIXED.black }} /></LinearGradient></View>
    </View>
  );
}
