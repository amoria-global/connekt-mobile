/** What the three homes share: the room itself, its head, what waits, the ticket for the next day, and money that stays covered until asked. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import type { PendingPayment } from '@/features/analytics/api';
import { DUE_CURRENCY, isLiveNow } from '@/features/client/homeModel';
import type { EventItem } from '@/features/events/types';
import { bucketOf, dayKey, eventDay } from '@/features/photographer/schedule';
import { formatPrice } from '@/utils/format';
import { useCurrency } from '@/store/currency';
import { useLanguage } from '@/store/language';
import { useTheme } from '@/theme';
import { DIAL } from '../Dial';
import { Btn, F, feel, FIXED, LookProvider, Missing, Pen, Round, Shape, T, useLook, type Icon } from '../kit';
import { useCounts } from '../shell/counts';
import Find from '../shell/Find';
import { capital, Card, dayOf, Waiting } from '../things';
import { named } from './named';
import { daysTo, type Kind, type Waits } from './waiting';
import { useHomeWords } from './words';
import { localeOf } from '../locale';

export { named } from './named';
export const clock = (e: EventItem) => (e.startTime ?? '').slice(0, 5);
/** Sends the person anywhere in the app. */
export function useGo() { const router = useRouter(); return useCallback((to: string) => router.push(to as Href), [router]); }
/** A day in the words of the person: "Friday 12 January". */
export function useDay() {
  const language = useLanguage((s) => s.language);
  return useCallback((d: string, weekday: 'long' | 'short' | 'none' = 'none') => capital(dayOf(d).toLocaleDateString(localeOf(language), { ...(weekday === 'none' ? {} : { weekday }), day: 'numeric', month: 'long' })), [language]);
}
/** Today by this phone's calendar. It changes when the app is opened again the next morning. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey(new Date()));
  useFocusEffect(useCallback(() => { setToday(dayKey(new Date())); }, []));
  return today;
}

/** The search lies over the room, so the room draws it and the glass in the head only opens it. */
const useFinding = create<{ open: boolean }>(() => ({ open: false }));

type Source = { refresh: () => Promise<void>; refreshQuietly: () => Promise<void> };
/** The room: pull to ask again, and it asks again by itself when somebody comes back to it, at most twice a minute. */
export function Room({ sources, children, photo }: { sources: Source[]; children: ReactNode; /** A photo stands behind the clock of the phone. */ photo?: boolean }) {
  const { isDark } = useTheme();
  return <LookProvider day={!isDark}><StatusBar style={isDark || photo ? 'light' : 'dark'} /><Floor sources={sources}>{children}</Floor></LookProvider>;
}
function Floor({ sources, children }: { sources: Source[]; children: ReactNode }) {
  const l = useLook(), safe = useSafeAreaInsets(), finding = useFinding((s) => s.open), [pulled, setPulled] = useState(false), all = useRef(sources), last = useRef(0);
  useEffect(() => { all.current = sources; });
  useEffect(() => { last.current = Date.now(); }, []);
  useFocusEffect(useCallback(() => {
    if (!last.current || Date.now() - last.current < 30_000) return;
    last.current = Date.now(); all.current.forEach((s) => void s.refreshQuietly());
  }, []));
  const pull = async () => { setPulled(true); last.current = Date.now(); try { await Promise.all(all.current.map((s) => s.refresh())); } finally { setPulled(false); } };
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: DIAL + safe.bottom + 50 }} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={pulled} onRefresh={() => void pull()} tintColor={l.pink} colors={[l.pink]} progressViewOffset={safe.top} />}>{children}</ScrollView>
      <Find open={finding} onClose={() => useFinding.setState({ open: false })} />
    </View>
  );
}

/** Good evening, search and letters. */
export function Top({ name, c, dark }: { name: string; c?: string; dark?: boolean }) {
  const w = useHomeWords(), go = useGo(), counts = useCounts(), [hour, setHour] = useState(() => new Date().getHours());
  useFocusEffect(useCallback(() => { setHour(new Date().getHours()); }, []));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 20, paddingRight: 12 }}>
      <T k="label" c={c} style={{ flex: 1 }}>{w.hello(hour, name)}</T><Round icon="search" label={w.extra.search} dark={dark} onPress={() => useFinding.setState({ open: true })} /><Round icon="chatbubble-outline" label={w.extra.letters} badge={counts.letters} dark={dark} onPress={() => go('/inbox')} />
    </View>
  );
}

/** The name of a part of the room, and the way to all of it. */
export function Head({ title, all, onAll }: { title: string; all?: string; onAll?: () => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20 }}><View style={{ flexShrink: 1 }}><Pen text={title} k="h2" /></View>{all && <Btn title={all} tone="text" small onPress={onAll} />}</View>;
}
export const Part = ({ children }: { children: ReactNode }) => <View style={{ paddingTop: 30, gap: 14 }}>{children}</View>;

const SIGN: Record<Kind, Icon> = { live: 'radio-outline', wallet: 'lock-closed-outline', pay: 'card-outline', request: 'hand-right-outline', booking: 'calendar-outline', sign: 'create-outline', bookPay: 'card-outline', bookLook: 'book-outline', bookEdit: 'book-outline', deliver: 'images-outline', publish: 'eye-off-outline', letters: 'chatbubble-outline', bookSend: 'book-outline', proofAgain: 'person-outline', proof: 'person-outline' };

/** What waits, before any number about the past. */
export function WaitsFor({ list, ready, first, onPay, onRequest }: { list: Waits[]; ready: boolean; /** Somebody's first visit: nothing to praise yet. */ first?: boolean; onPay?: (p: PendingPayment) => void; onRequest?: (id: string) => void }) {
  const l = useLook(), w = useHomeWords(), go = useGo(), day = useDay(), [all, setAll] = useState(false), [now, setNow] = useState(() => Date.now()), clocks = list.some((x) => x.until);
  useCurrency((s) => s.currency);
  useEffect(() => { if (!clocks) return undefined; const i = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(i); }, [clocks]);
  if (!ready) return <Part><Head title={w.waits.title} /><View accessibilityState={{ busy: true }} style={{ paddingHorizontal: 20, gap: 12 }}><Shape h={74} /><Shape h={74} /></View></Part>;
  if (!list.length) return first ? null : <View style={{ paddingHorizontal: 20, paddingTop: 26 }}><T b>{w.waits.none}</T><T c={l.soft}>{w.waits.noneLine}</T></View>;
  return (
    <Part><Head title={w.waits.title} />
      <View style={{ paddingHorizontal: 20, marginTop: -8 }}>
        {(all ? list : list.slice(0, 4)).map((x) => {
          const [say, deed] = x.kind === 'sign' ? w.extra.sign : w.kinds[x.kind], left = x.until ? Math.max(0, Math.round((Date.parse(x.until) - now) / 6e4)) : null, name = x.kind === 'letters' ? w.letters(x.count ?? 0) : named(x.name);
          const line = [name ? say : '', x.amount !== undefined ? formatPrice(x.amount, DUE_CURRENCY) : '', x.kind === 'pay' && (x.count ?? 0) > 1 ? w.more(x.count! - 1) : '', x.date ? day(x.date) : ''].filter(Boolean).join(', ');
          return <Waiting key={x.kind + x.id} src={x.picture} icon={SIGN[x.kind]} title={name || say} line={line} time={left === null || Number.isNaN(left) ? undefined : w.left(left)} hot={left !== null && left < 60} deed={deed} onPress={() => { if (x.payment && onPay) onPay(x.payment); else { if (x.kind === 'request') onRequest?.(x.id); if (x.href) go(x.href); } }} />;
        })}
        {list.length > 4 && <Btn title={all ? w.waits.few : w.waits.all(list.length - 4)} tone="text" small onPress={() => setAll(!all)} style={{ alignSelf: 'flex-start', marginTop: 6 }} />}
      </View>
    </Part>
  );
}

/** The next day as an admission ticket: a photo, a perforation, and the days left on the stub. */
export function Pass({ event, today, who, onPress }: { event: EventItem; today: string; who?: string; onPress: () => void }) {
  const l = useLook(), w = useHomeWords(), day = useDay(), d = eventDay(event) ?? today, n = Math.max(0, daysTo(d, today)), live = isLiveNow(event), waits = bucketOf(event) === 'pending';
  const hole = (side: 'top' | 'bottom') => <View style={{ position: 'absolute', right: 88, [side]: -11, width: 20, height: 20, borderRadius: 10, backgroundColor: l.page, borderWidth: 1, borderColor: l.rule }} />;
  const where = [clock(event), named(event.location)].filter(Boolean).join(', '), stub = live ? w.next.live : n === 0 ? w.next.today : n === 1 ? w.next.tomorrow : `${n} ${w.extra.daysLeft(n)}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[named(event.title), day(d, 'long'), where, stub, waits ? w.next.pending : ''].filter(Boolean).join(', ')} onPress={() => { feel(); onPress(); }} style={({ pressed }) => ({ flexDirection: 'row', minHeight: 132, borderRadius: 12, overflow: 'hidden', backgroundColor: l.dark ? l.card : l.pale, borderWidth: 1, borderColor: l.rule, opacity: pressed ? 0.85 : 1 })}>
      {event.coverImage ? <Image source={{ uri: event.coverImage }} style={{ width: 92 }} contentFit="cover" contentPosition="top" transition={180} /> : null}
      <View style={{ flex: 1, padding: 13, gap: 2, justifyContent: 'center' }}><T k="h3" part numberOfLines={3}>{named(event.title)}</T><T b>{day(d, 'short')}</T>{!!where && <T c={l.soft} numberOfLines={2}>{where}</T>}{waits ? <T b c={l.wait}>{w.next.pending}</T> : who ? <T k="fine">{who}</T> : null}</View>
      <View style={{ width: 98, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: l.edge, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
        {live || n < 2 ? <>{live && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: FIXED.live, marginBottom: 6 }} />}<T b c={live ? l.red : l.pinkInk} style={{ textAlign: 'center', fontSize: 20, lineHeight: 23 }}>{stub}</T></> : <><Text maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.bold, fontSize: n > 99 ? 38 : 48, color: l.pinkInk }}>{n}</Text><T k="fine" style={{ textAlign: 'center' }}>{w.extra.daysLeft(n)}</T></>}
      </View>
      {hole('top')}{hole('bottom')}
    </Pressable>
  );
}

/** The days after the next one, one line each. */
export function Later({ events, today }: { events: EventItem[]; today: string }) {
  const l = useLook(), w = useHomeWords(), go = useGo(), day = useDay();
  return (
    <View style={{ paddingHorizontal: 20, marginTop: -4 }}>
      {events.map((e) => {
        const d = eventDay(e) ?? today, n = daysTo(d, today), line = [day(d, 'short'), clock(e), named(e.location)].filter(Boolean).join(', '), state = bucketOf(e) === 'pending' ? w.next.pending : e.published === false ? w.next.hidden : n <= 0 ? w.next.today : n === 1 ? w.next.tomorrow : w.next.days(n);
        return (
          <Pressable key={String(e.id)} accessibilityRole="button" accessibilityLabel={`${named(e.title)}, ${line}, ${state}`} onPress={() => { feel(); go(`/event/${e.id}`); }} style={({ pressed }) => ({ minHeight: 60, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ flex: 1 }}><T b numberOfLines={2}>{named(e.title)}</T><T c={l.soft} numberOfLines={2}>{line}</T></View><T b c={bucketOf(e) === 'pending' || e.published === false ? l.wait : l.navy}>{state}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The wallet as the steel card it is on the money page: what can be taken out, and what is on its way. Covered until its owner asks. */
export function Purse({ value, more, seen, onSeen, children }: { value: string; more: [string, string][]; seen: boolean; onSeen: () => void; children?: ReactNode }) {
  const w = useHomeWords();
  return (
    <View style={{ paddingHorizontal: 20 }}><Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View accessible accessibilityLabel={`${w.money.wallet}: ${seen ? value : w.extra.covered}`} style={{ flex: 1 }}><T c={FIXED.onDark}>{w.money.wallet}</T><Text maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.bold, fontSize: 38, lineHeight: 44, color: FIXED.white }}>{seen ? value : '••••••'}</Text></View>
        <Round icon={seen ? 'eye-off-outline' : 'eye-outline'} label={seen ? w.extra.hide : w.extra.show} dark onPress={onSeen} />
      </View>
      {more.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>{more.map(([name, v]) => <View key={name} accessible accessibilityLabel={`${name}: ${seen ? v : w.extra.covered}`} style={{ flexGrow: 1, flexBasis: 120 }}><T k="fine" c={FIXED.onDark}>{name}</T><T b c={FIXED.white} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 21, lineHeight: 25 }}>{seen ? v : '••••••'}</T></View>)}</View>}
      {children ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>{children}</View> : null}
    </Card></View>
  );
}

/** A figure of money: it stays covered until its owner asks. */
export function Covered({ name, value, seen, big }: { name: string; value?: string; seen: boolean; big?: boolean }) {
  const l = useLook(), w = useHomeWords();
  return <View accessible accessibilityLabel={`${name}: ${seen ? value ?? '' : w.extra.covered}`} style={{ flexGrow: 1, flexBasis: big ? '100%' : 130 }}><T c={l.soft}>{name}</T><Text maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.bold, fontSize: big ? 38 : 24, lineHeight: big ? 44 : 30, color: l.ink }}>{seen ? value ?? '…' : '••••••'}</Text></View>;
}

/** Somebody's first visit gets words of its own. */
export function First({ title, line, deed, onDeed, others }: { title: string; line: string; deed: string; onDeed: () => void; others: [string, () => void][] }) {
  const l = useLook(), w = useHomeWords();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 22, gap: 12 }}><Pen text={title} /><T c={l.soft}>{line}</T><Btn title={deed} wide onPress={onDeed} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16 }}><T c={l.soft}>{w.first.other as string}</T>{others.map(([word, go]) => <Btn key={word} title={word} tone="text" small onPress={go} />)}</View>
    </View>
  );
}

export function Failed({ onAgain }: { onAgain: () => void }) { const w = useHomeWords(); return <View style={{ paddingHorizontal: 20, paddingTop: 26 }}><Missing say={w.missing} again={w.again} onAgain={onAgain} /></View>; }
