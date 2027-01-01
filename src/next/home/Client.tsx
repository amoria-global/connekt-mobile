/** The client's table: what has just arrived lies on top, then what waits for them, then the day that comes next. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { env } from '@/config/env';
import { getCustomerPendingPayments, type PendingPayment } from '@/features/analytics/api';
import { BookingModeSelector, type BookingStep } from '@/features/booking/BookingModeSelector';
import { DUE_CURRENCY, isLiveNow, totalDue } from '@/features/client/homeModel';
import { dealOrNothing } from '@/features/deal/api';
import { listEvents } from '@/features/events/api';
import { listAlbums, type GalleryItem } from '@/features/gallery/api';
import { ExploreChoiceSheet } from '@/features/hybrid/ExploreChoiceSheet';
import { pendingPostEvent } from '@/features/hybrid/postEventIntent';
import { PayNowSheet } from '@/features/payments/PayNowSheet';
import { listPhotobooks, type Photobook } from '@/features/photobooks/api';
import { searchPhotographers, type Photographer } from '@/features/photographers/api';
import { getWallet } from '@/features/wallet/api';
import { selectWalletStats } from '@/features/wallet/moneyView';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/store/auth';
import { useCurrency } from '@/store/currency';
import { formatPrice } from '@/utils/format';
import { Btn, feel, FIXED, Nothing, Pen, Print, Shape, T, useLook } from '../kit';
import { Pile } from '../things';
import { useCounts } from '../shell/counts';
import { Covered, Failed, First, Head, Later, named, Part, Pass, Room, Top, useGo, useToday, WaitsFor } from './parts';
import { comingUp, liveAt, waitingFor } from './waiting';
import { useHomeWords } from './words';

const TABLE = { night: require('../../../assets/next/table-night.webp'), day: require('../../../assets/next/table-day.webp') };
const TURN = [-3, 4, -6], NONE: never[] = [], FORTNIGHT = 12096e5;
const isFresh = (a: GalleryItem) => !!a.receivedDate && Date.now() - Date.parse(a.receivedDate) < FORTNIGHT;

export default function Client() {
  useCurrency((s) => s.currency);
  const w = useHomeWords(), go = useGo(), today = useToday(), me = useAuth((s) => s.user), counts = useCounts();
  const events = useAsync(useCallback(() => listEvents(), [])), albums = useAsync(useCallback(() => listAlbums('Client'), [])), books = useAsync(useCallback(() => listPhotobooks(), [])), pending = useAsync(useCallback(() => getCustomerPendingPayments(), [])), wallet = useAsync(useCallback(() => getWallet(), []));
  const people = useAsync(useCallback(() => searchPhotographers({ size: 6 }).then((p) => p.items), []));
  const list = events.data ?? NONE, mine = albums.data ?? NONE, shelf = books.data ?? NONE, coming = useMemo(() => comingUp(list, today), [list, today]), next = coming[0], nextId = next ? String(next.id) : '';
  const deal = useAsync(useCallback(() => (nextId ? dealOrNothing(nextId) : Promise.resolve(null)), [nextId]));
  const [pay, setPay] = useState<PendingPayment | null>(null), [booking, setBooking] = useState<BookingStep | null>(null), [around, setAround] = useState(false), [seen, setSeen] = useState(false);
  // A guest who chose to post an event before signing in lands here; the wizard opens for them.
  useEffect(() => { if (env.hybridBookingEnabled && pendingPostEvent.take()) setBooking('session'); }, []);
  const book = () => (env.hybridBookingEnabled ? setBooking('select') : go('/photographers'));

  const waits = waitingFor({ who: 'client', today, events: list, books: shelf, dues: pending.data ?? undefined, deal: deal.data, letters: counts.letters, kyc: me?.customerId ? me.kycStatus ?? 'NONE' : undefined });
  const settled = !!events.data && !!albums.data && !books.loading, first = settled && !list.length && !mine.length && !shelf.length, open = mine.filter((a) => !a.locked);
  const openEvent = (id: string, live: boolean) => go(live ? liveAt(id) : `/event/${id}`);

  return (
    <View style={{ flex: 1 }}>
      <Room photo={false} sources={[events, albums, books, pending, wallet, people, deal]}>
        <Table albums={open} loading={albums.loading && !albums.data} name={named(me?.firstName)} first={first} />
        {first && <First title={w.first.client[0]} line={w.first.client[1]} deed={w.first.client[2]} onDeed={() => go('/find-my-photos')} others={[[w.first.book as string, book], [w.first.watch as string, () => setAround(true)]]} />}
        <WaitsFor list={waits} ready={!events.loading || !!events.data} first={first} onPay={setPay} />
        {events.error && !events.data ? <Failed onAgain={events.refresh} /> : null}
        {next && (
          <Part><Head title={w.next.title} all={w.next.all} onAll={() => go('/events')} />
            <View style={{ paddingHorizontal: 20 }}><Pass event={next} today={today} who={next.photographerName ? w.extra.from(named(next.photographerName)) : undefined} onPress={() => openEvent(String(next.id), isLiveNow(next))} /></View>
            {coming.length > 1 && <Later events={coming.slice(1, 4)} today={today} />}
          </Part>
        )}
        {!first && <View style={{ paddingHorizontal: 20, paddingTop: next ? 16 : 28 }}><Btn title={w.client.book} tone="line" icon="camera-outline" wide onPress={book} /></View>}
        {albums.error && !albums.data ? <Failed onAgain={albums.refresh} /> : !first && <Albums albums={mine} loading={albums.loading && !albums.data} />}
        <WhatsOn onPress={() => (env.hybridBookingEnabled ? setAround(true) : go('/explore-events'))} />
        {shelf.length > 0 && <Shelf books={shelf} />}
        <People people={people.data ?? NONE} />
        {!first && !!wallet.data && (
          <Part><Head title={w.money.title} all={seen ? w.extra.hide : w.extra.show} onAll={() => setSeen(!seen)} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: 20 }}><Covered name={w.extra.paid} value={formatPrice(selectWalletStats(wallet.data, 'client').hero.value, wallet.data.currency)} seen={seen} />{!!pending.data && <Covered name={w.extra.due} value={formatPrice(totalDue(pending.data), DUE_CURRENCY)} seen={seen} />}</View>
            <View style={{ paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}><Btn title={w.money.history} tone="text" small onPress={() => go('/payments')} /><Btn title={w.extra.figures} tone="text" small onPress={() => go('/analytics')} /></View>
          </Part>
        )}
      </Room>
      <PayNowSheet payment={pay} visible={!!pay} onClose={() => setPay(null)} onSuccess={() => { void pending.refresh(); void events.refresh(); void wallet.refresh(); }} />
      <BookingModeSelector visible={booking !== null} initialStep={booking ?? 'select'} onClose={() => setBooking(null)} />
      <ExploreChoiceSheet visible={around} onClose={() => setAround(false)} signedIn onPostEvent={() => setBooking('session')} />
    </View>
  );
}

type Sheet = { src: string; album: GalleryItem };
/** The prints that came last, on the wood. The top one is pulled aside and goes under the others. */
function Table({ albums, loading, name, first }: { albums: GalleryItem[]; loading: boolean; name: string; first: boolean }) {
  const l = useLook(), w = useHomeWords(), go = useGo(), safe = useSafeAreaInsets(), ink = l.dark ? FIXED.onDark : l.ink, [at, setAt] = useState(0);
  // What came last lies on top.
  const prints = useMemo<Sheet[]>(() => [...albums].sort((a, b) => (b.receivedDate ?? '').localeCompare(a.receivedDate ?? '')).flatMap((album, i) => (album.previews ?? (album.coverPhoto ? [album.coverPhoto] : [])).slice(0, i === 0 ? 4 : 1).map((src) => ({ src, album }))).slice(0, 7), [albums]);
  const top = prints.length ? prints[at % prints.length].album : undefined, fresh = !!top && isFresh(top);
  return (
    <ImageBackground source={l.dark ? TABLE.night : TABLE.day} resizeMode="cover" style={{ paddingTop: safe.top + 6, paddingBottom: 20, overflow: 'hidden' }} imageStyle={{ opacity: l.dark ? 0.95 : 0.75 }}>
      <Top name={name} c={ink} />
      {first ? <Strip /> : (
        <>
          <View style={{ paddingHorizontal: 20, paddingTop: 2, paddingBottom: 12 }}><Pen text={fresh ? w.extra.fresh : w.client.title} plain={ink} /></View>
          {loading ? <View style={{ height: 330, alignItems: 'center', justifyContent: 'center' }}><Shape h={290} w="66%" r={3} /></View>
            : prints.length ? <Prints prints={prints} at={at} onNext={() => setAt(at + 1)} onOpen={(a) => go(`/album/${a.id}`)} /> : <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}><T c={ink}>{w.albums.noneLine}</T></View>}
          {top ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, gap: 12 }}>
              <T b c={ink} style={{ flex: 1 }} numberOfLines={2}>{[top.photoCount ? w.albums.photos(top.photoCount) : '', top.photographer ? w.albums.by(named(top.photographer)) : ''].filter(Boolean).join(', ')}</T><Btn title={w.extra.openAlbum} small onPress={() => go(`/album/${top.id}`)} />
            </View>
          ) : !loading && <View style={{ paddingHorizontal: 20 }}><Btn title={w.albums.find} wide icon="scan-outline" onPress={() => go('/find-my-photos')} /></View>}
        </>
      )}
    </ImageBackground>
  );
}

function Prints({ prints, at, onNext, onOpen }: { prints: Sheet[]; at: number; onNext: () => void; onOpen: (a: GalleryItem) => void }) {
  const w = useHomeWords(), { width: W } = useWindowDimensions(), calm = useReducedMotion(), x = useSharedValue(0), pw = Math.min(W * 0.66, 290), ph = pw * 1.16, many = prints.length > 1;
  const pull = useMemo(() => Gesture.Pan().enabled(many).activeOffsetX([-10, 10]).failOffsetY([-14, 14]).onUpdate((e) => { x.set(e.translationX); }).onEnd((e) => {
    if (Math.abs(e.translationX) > 84 || Math.abs(e.velocityX) > 620) x.set(withTiming(Math.sign(e.translationX || e.velocityX) * W, { duration: calm ? 0 : 200 }, () => { runOnJS(feel)('tick'); runOnJS(onNext)(); x.set(0); }));
    else x.set(withSpring(0, { damping: 16 }));
  }), [W, x, many, onNext, calm]);
  const top = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${TURN[0] + x.value / 18}deg` }] })), under = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(Math.abs(x.value), [0, W], [0.96, 1], 'clamp') }] }));
  const of = (n: number) => prints[(at + n) % prints.length], lead = of(0);
  return (
    <GestureDetector gesture={pull}>
      <Pressable accessibilityRole="button" accessibilityLabel={[named(lead.album.name), lead.album.photoCount ? w.albums.photos(lead.album.photoCount) : '', w.extra.openAlbum].filter(Boolean).join('. ')} accessibilityHint={many ? w.extra.flick : undefined} onPress={() => { feel(); onOpen(lead.album); }} style={{ height: ph + 78, alignItems: 'center' }}>
        {prints.length > 2 && <View style={{ position: 'absolute', top: 16 }}><Print src={of(2).src} w={pw} h={ph} turn={TURN[2]} /></View>}
        {many && <Animated.View style={[{ position: 'absolute', top: 12 }, under]}><Print src={of(1).src} w={pw} h={ph} turn={TURN[1]} /></Animated.View>}
        <Animated.View key={at} style={[{ position: 'absolute', top: 8 }, top]}><Print src={lead.src} w={pw} h={ph} words={named(lead.album.name)} /></Animated.View>
      </Pressable>
    </GestureDetector>
  );
}

/** A first visit: three empty prints, ready to be filled. */
function Strip() {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 190, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>{[-7, 2, 8].map((turn, i) => <View key={turn} style={{ width: 112, height: 132, marginHorizontal: -8, zIndex: i === 1 ? 2 : 1, padding: 7, paddingBottom: 24, backgroundColor: FIXED.paper, borderRadius: 2, transform: [{ rotate: `${turn}deg` }, { translateY: i === 1 ? -8 : 6 }], boxShadow: '0 10px 20px -8px rgba(0,0,0,0.6)' }}><View style={{ flex: 1, backgroundColor: FIXED.hole }} /></View>)}</View>;
}

function Albums({ albums, loading }: { albums: GalleryItem[]; loading: boolean }) {
  const w = useHomeWords(), a = w.albums, go = useGo(), { width: W } = useWindowDimensions(), size = Math.min(210, (Math.min(W, 560) - 56) / 2);
  return (
    <Part><Head title={a.title} all={albums.length ? a.all : undefined} onAll={() => go('/photos')} />
      {loading ? <View style={{ flexDirection: 'row', gap: 16, paddingHorizontal: 20 }}>{[0, 1].map((i) => <View key={i} style={{ width: size }}><Shape h={size * 1.1} r={3} /></View>)}</View>
        : !albums.length ? <Nothing title={a.none} line={a.noneLine}><Btn title={a.find} tone="line" icon="scan-outline" onPress={() => go('/find-my-photos')} /></Nothing>
          : <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 22, paddingHorizontal: 20 }}>{albums.slice(0, 4).map((x) => <Pile key={String(x.id)} size={size} src={x.previews ?? (x.coverPhoto ? [x.coverPhoto] : [])} title={named(x.name)} line={x.locked ? a.locked : [a.photos(x.photoCount ?? 0), x.photographer ? a.by(named(x.photographer)) : ''].filter(Boolean).join(', ')} fresh={!x.locked && isFresh(x) ? a.fresh : undefined} onPress={() => go(`/album/${x.id}`)} />)}</View>}
    </Part>
  );
}

/** Events and live shows: a lit stage one can walk into. */
function WhatsOn({ onPress }: { onPress: () => void }) {
  const w = useHomeWords();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 30 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${w.extra.on.replace(/[{}]/g, '')}. ${w.extra.onLine}`} onPress={() => { feel(); onPress(); }} style={({ pressed }) => ({ minHeight: 176, borderRadius: 14, overflow: 'hidden', justifyContent: 'flex-end', padding: 16, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
        <Image source={require('../../../assets/next/party.webp')} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" /><LinearGradient colors={[FIXED.veil, FIXED.deep]} locations={[0.25, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <Pen text={w.extra.on} k="h2" plain={FIXED.white} /><T c={FIXED.onDark}>{w.extra.onLine}</T>
      </Pressable>
    </View>
  );
}

/** Photobooks standing on a walnut shelf. */
function Shelf({ books }: { books: Photobook[] }) {
  const w = useHomeWords(), go = useGo(), l = useLook();
  return (
    <Part><Head title={w.shelf.title} all={w.shelf.all} onAll={() => go('/photobooks')} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 16, alignItems: 'flex-end' }}>
          {books.slice(0, 12).map((b) => (
            <Pressable key={String(b.id)} accessibilityRole="button" accessibilityLabel={named(b.name)} onPress={() => { feel(); go(`/photobook/${b.id}`); }} style={{ width: 116, height: 144, borderRadius: 3, borderTopLeftRadius: 1, borderBottomLeftRadius: 1, overflow: 'hidden', backgroundColor: l.fill, boxShadow: '0 10px 18px -8px rgba(0,0,0,0.6)' }}>
              {(b.previews?.[0] ?? b.coverImage) && <Image source={{ uri: b.previews?.[0] ?? b.coverImage }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" transition={180} />}
              <LinearGradient colors={[FIXED.shade, FIXED.veil]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 13 }} /><LinearGradient colors={[FIXED.veil, FIXED.deep]} locations={[0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
              <T b numberOfLines={2} c={FIXED.white} style={{ position: 'absolute', left: 16, right: 6, bottom: 7, fontSize: 16, lineHeight: 18 }}>{named(b.name)}</T>
            </Pressable>
          ))}
        </ScrollView>
        <LinearGradient colors={FIXED.wood} style={{ height: 15, boxShadow: '0 8px 12px -5px rgba(0,0,0,0.55)' }} />
      </View>
    </Part>
  );
}

function People({ people }: { people: Photographer[] }) {
  const w = useHomeWords(), go = useGo(), l = useLook(), shown = people.filter((p) => p.avatar || p.coverImage);
  if (!shown.length) return null;
  return (
    <Part><Head title={w.extra.people} all={w.extra.allPeople} onAll={() => go('/photographers')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 12, gap: 18 }}>
        {shown.map((p, i) => (
          <Pressable key={String(p.id)} accessibilityRole="button" accessibilityLabel={[named(p.name), p.reviewCount ? `${(p.rating ?? 0).toFixed(1)} / 5` : w.extra.isNew, named(p.location)].filter(Boolean).join(', ')} onPress={() => { feel(); go(`/photographer/${p.id}`); }} style={{ width: 138 }}>
            <Print src={(p.avatar ?? p.coverImage)!} w={138} h={146} turn={[-1.6, 1.4, -0.8][i % 3]} />
            <T b numberOfLines={2} style={{ marginTop: 10 }}>{named(p.name)}</T><T k="fine" numberOfLines={1}>{[p.reviewCount ? `★ ${(p.rating ?? 0).toFixed(1)}` : w.extra.isNew, named(p.location?.split(',')[0])].filter(Boolean).join(', ')}</T>
          </Pressable>
        ))}
      </ScrollView><View style={{ height: 1, marginHorizontal: 20, backgroundColor: l.rule }} />
    </Part>
  );
}
