/** Every event there is: the big screen on top, tickets for what is on or coming, posters for what has been. What is loaded and sorted into which tab is decided in (public)/explore-events.tsx. */
import { useEffect, useMemo, useState, type RefObject } from 'react';
import { FlatList, Keyboard, Pressable, RefreshControl, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HELP_HREF } from '@/components/help/GlobalHelpButton';
import { getPublicEventDetailed } from '@/features/events/api';
import { eventStartMs, getEventStatus, isStartingSoon } from '@/features/events/eventStatus';
import type { PublicEvent, PublicEventsTab } from '@/features/events/types';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { displayName } from '@/utils/publicName';
import { named, useGo } from '../home/parts';
import { Btn, Choice, F, feel, Field, FIXED, Missing, Nothing, Pen, Round, Shape, Sheet, T, useLook } from '../kit';
import { useWhen } from '../page';
import { Leaf } from '../things';
import { useHallWords } from '../words/hall';
import { Until } from './One';

type Order = 'newest' | 'oldest' | 'date_asc' | 'title_asc';
export type HallList = {
  list: PublicEvent[]; pool: PublicEvent[]; loading: boolean; bad: boolean; refresh: () => void; listRef: RefObject<FlatList<PublicEvent> | null>; back: () => void; inside: boolean; enter: () => void;
  tab: PublicEventsTab; setTab: (t: PublicEventsTab) => void; text: string; setText: (v: string) => void; kind: string; kinds: string[]; setKind: (v: string) => void; place: string; places: string[]; setPlace: (v: string) => void;
  when: string; setWhen: (v: string) => void; order: Order; setOrder: (v: Order) => void; page: number; pages: number; turn: (n: number) => void; total: number; kept: string[]; keep: (id: string) => void; cost: (e: PublicEvent) => string;
};
const ORDER: Record<string, [string, Record<Order, string>, string, string, (a: number, b: number) => string, string, string]> = {
  en: ['Order', { newest: 'Newest first', oldest: 'Oldest first', date_asc: 'By day', title_asc: 'By name' }, 'Choose what you see', 'Show events', (a, b) => `${a} of ${b}`, 'Page before', 'Next page'],
  fr: ['Ordre', { newest: 'Récents d’abord', oldest: 'Anciens d’abord', date_asc: 'Par jour', title_asc: 'Par nom' }, 'Choisir ce que vous voyez', 'Voir les événements', (a, b) => `${a} sur ${b}`, 'Page précédente', 'Page suivante'],
  es: ['Orden', { newest: 'Nuevos primero', oldest: 'Antiguos primero', date_asc: 'Por día', title_asc: 'Por nombre' }, 'Elige lo que ves', 'Ver eventos', (a, b) => `${a} de ${b}`, 'Página anterior', 'Página siguiente'],
};
const stateOf = (e: PublicEvent, now?: number) => ((e.eventStatus ?? '').toUpperCase().startsWith('CANCEL') ? 'CANCELLED' as const : getEventStatus(e, now));
const hostOf = (e: PublicEvent) => (e.creator ? displayName(e.creator) : '') || e.eventOrganizer || '';

export default function HallAll({ s }: { s: HallList }) {
  const w = useHallWords(), o = ORDER[useLanguage((x) => x.language)], l = useLook(), safe = useSafeAreaInsets(), { width, height } = useWindowDimensions(), go = useGo(), when = useWhen(), { tr } = useSharedT();
  const [sieve, setSieve] = useState(false), [mine, setMine] = useState(false), [at, setAt] = useState(0), [far, setFar] = useState<PublicEvent[]>([]), now = Date.now();
  const all = useMemo(() => [...new Map([...s.list, ...s.pool, ...far].map((e) => [e.id, e])).values()], [s.list, s.pool, far]);
  // What was saved may be on a page nobody has opened yet, so those are fetched by themselves.
  useEffect(() => {
    if (!mine) return;
    let on = true; const gone = s.kept.filter((id) => !all.some((e) => e.id === id));
    if (gone.length) void Promise.allSettled(gone.map((id) => getPublicEventDetailed(id))).then((r) => { if (on) setFar((f) => [...f, ...r.flatMap((x) => (x.status === 'fulfilled' && x.value.id ? [x.value] : []))]); });
    return () => { on = false; };
  }, [mine]); // eslint-disable-line react-hooks/exhaustive-deps
  const state = (e: PublicEvent) => stateOf(e, now), rank = { LIVE: 0, UPCOMING: 1, ENDED: 2, CANCELLED: 3 } as Record<string, number>;
  const shows = useMemo(() => s.pool.filter((e) => e.eventPhoto && stateOf(e) !== 'CANCELLED').sort((a, b) => rank[stateOf(a)] - rank[stateOf(b)]).slice(0, 6), [s.pool]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = mine ? all.filter((e) => s.kept.includes(e.id)) : s.list, rows = s.tab === 'all' || mine ? [...shown].sort((a, b) => rank[state(a)] - rank[state(b)]) : shown;
  const wishes = [s.kind !== 'all', s.place !== 'all', s.when !== 'all'].filter(Boolean).length, asked = wishes > 0 || !!s.text.trim(), next = s.pool.find((e) => state(e) === 'UPCOMING');
  const clear = () => { s.setKind('all'); s.setPlace('all'); s.setWhen('all'); s.setText(''); }, open = (e: PublicEvent) => { feel(); Keyboard.dismiss(); go(`/(public)/event/${e.id}`); };
  const tabs: [string, string][] = [['all', w.tabs.all], ['live', w.tabs.live], ['upcoming', w.tabs.next], ['completed', w.tabs.past], ...(s.kept.length || mine ? [['kept', w.tabs.kept] as [string, string]] : [])];

  const slide = ({ item: e }: { item: PublicEvent }) => { const is = state(e), starts = is === 'UPCOMING' ? eventStartMs(e) : null; return (
    <Pressable accessibilityRole="button" accessibilityLabel={[named(e.title), w.state[is as 'LIVE'], is === 'LIVE' ? w.watch : w.see].join(', ')} onPress={() => open(e)} style={{ width, height: height * 0.56, justifyContent: 'flex-end', backgroundColor: FIXED.steel[2] }}>
      <Image source={{ uri: e.eventPhoto }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" transition={220} />
      <LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.shade, FIXED.deep]} locations={[0, 0.28, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ padding: 20, paddingBottom: 30, gap: 8 }}>{is === 'LIVE' ? <On word={w.state.LIVE} /> : <T b c={FIXED.white}>{w.state[is as 'ENDED']}</T>}<T k="h1" c={FIXED.white} numberOfLines={2}>{named(e.title)}</T><T c={FIXED.onDark} numberOfLines={1} style={{ fontSize: 18 }}>{[when(e.eventDate) || w.dateOpen, named(e.location)].filter(Boolean).join(', ')}</T>{starts != null && <Until at={starts} />}</View>
    </Pressable>
  ); };
  const head = (
    <View>
      {shows.length > 0 ? <View><FlatList horizontal pagingEnabled data={shows} keyExtractor={(e) => e.id} renderItem={slide} showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))} />
        {shows.length > 1 && <View pointerEvents="none" style={{ position: 'absolute', bottom: 12, left: 20, flexDirection: 'row', gap: 7 }}>{shows.map((e, i) => <View key={e.id} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i === at ? FIXED.white : FIXED.line }} />)}</View>}</View>
        : <View style={{ paddingTop: safe.top + 74, paddingHorizontal: 20 }}><Pen text={w.title} /></View>}
      <View style={{ paddingHorizontal: 20, paddingTop: 26, gap: 14 }}>
        {shows.length > 0 && <Pen k="h2" text={w.title} />}
        <Field label={w.search} value={s.text} onChange={(v) => { setMine(false); s.setText(v); }} icon="search" autoCapitalize="none" autoCorrect={false} returnKeyType="search" end={s.text ? <Round icon="close" label={w.wipe} onPress={() => s.setText('')} /> : undefined} />
        <Choice label={w.status} value={mine ? 'kept' : s.tab} options={tabs} onChange={(v) => { setMine(v === 'kept'); if (v !== 'kept') s.setTab(v as PublicEventsTab); }} />
        {!mine && <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 18 }}><Btn small tone="text" icon="options-outline" title={wishes ? `${o[2]} (${wishes})` : o[2]} onPress={() => setSieve(true)} />{asked && <Btn small tone="text" title={w.clear} onPress={clear} />}</View>}
        <T c={l.soft} accessibilityLiveRegion="polite">{s.loading && !mine ? w.looking : w.found(mine ? rows.length : s.total)}</T>
      </View>
    </View>
  );
  const none = s.bad && !mine ? <Missing say={`${w.broken}. ${w.brokenLine}`} again={w.retry} onAgain={s.refresh} /> : s.loading && !mine ? <View style={{ gap: 14 }}><Shape h={210} /><Shape h={210} /></View>
    : mine ? <Nothing title={w.noneKept} line={w.noneKeptLine} /> : asked ? <Nothing title={w.none} line={w.noneLine}><Btn title={w.clear} tone="line" onPress={clear} /></Nothing>
    : s.tab === 'live' ? <Nothing title={w.noneLive} line={next ? w.noneLiveLine(named(next.title)) : w.emptyLine}><Btn title={next ? w.tabs.next : w.tabs.all} tone="line" onPress={() => s.setTab(next ? 'upcoming' : 'all')} /></Nothing> : <Nothing title={w.empty.replace(/[{}]/g, '')} line={w.emptyLine} />;
  const row = ({ item: e }: { item: PublicEvent }) => {
    const is = state(e), past = is === 'ENDED' || is === 'CANCELLED', soon = isStartingSoon(e, now), kept = s.kept.includes(e.id), kind = e.eventCategory?.name, host = hostOf(e);
    const keep = <Round dark icon={kept ? 'bookmark' : 'bookmark-outline'} label={kept ? w.unkeep(named(e.title)) : w.keep(named(e.title))} onPress={() => s.keep(e.id)} />;
    return (
      <View style={{ marginHorizontal: 20, marginTop: 18, borderRadius: 12, overflow: 'hidden', backgroundColor: l.dark ? l.card : l.pale }}>
        <Pressable accessibilityRole="button" accessibilityLabel={[named(e.title), w.state[is as 'LIVE'], when(e.eventDate, e.startTime, true), named(e.location), past ? '' : s.cost(e)].filter(Boolean).join(', ')} onPress={() => open(e)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
          <View style={{ height: past ? 150 : 210, backgroundColor: FIXED.steel[2] }}>
            {!!e.eventPhoto && <Image source={{ uri: e.eventPhoto }} recyclingKey={e.id} style={{ width: '100%', height: '100%' }} contentFit="cover" contentPosition={{ left: '50%', top: '22%' }} transition={180} />}
            {!!e.eventDate && <View style={{ position: 'absolute', left: 12, top: 12 }}><Leaf small date={e.eventDate.slice(0, 10)} /></View>}
            {(is !== 'UPCOMING' || soon) && <View style={{ position: 'absolute', left: 12, bottom: 12 }}><On word={soon && is === 'UPCOMING' ? w.soon : w.state[is as 'LIVE']} calm={is !== 'LIVE'} /></View>}
          </View>
          <View style={{ padding: 16, gap: 4 }}>
            <T k="h3" numberOfLines={2}>{named(e.title)}</T>
            <T c={l.soft} numberOfLines={2}>{[!past && e.startTime?.slice(0, 5), named(e.location), kind && tr(kind)].filter(Boolean).join(', ')}</T>{!!host && <T c={l.soft} numberOfLines={1}>{w.from} {named(host)}</T>}
            {!past && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, gap: 12 }}><T style={{ fontFamily: F.bold, fontSize: 20 }}>{s.cost(e)}</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T b c={is === 'LIVE' ? l.pinkInk : l.navy}>{is === 'LIVE' ? w.watch : w.see}</T><Ionicons name="chevron-forward" size={18} color={is === 'LIVE' ? l.pinkInk : l.navy} /></View></View>}
          </View>
        </Pressable>
        {is === 'ENDED' && <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}><Btn small tone="line" icon="search" title={w.photos} onPress={() => go(`/find-photos?eventId=${e.id}&eventTitle=${encodeURIComponent(e.title)}`)} /></View>}
        <View style={{ position: 'absolute', right: 10, top: 10 }}>{keep}</View>
      </View>
    );
  };
  const foot = <View>{!mine && s.pages > 1 && rows.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, paddingTop: 26 }}>{s.page > 1 ? <Round icon="arrow-back" label={o[5]} onPress={() => s.turn(s.page - 1)} /> : <View style={{ width: 44 }} />}<T b>{o[4](s.page, s.pages)}</T>{s.page < s.pages ? <Round icon="arrow-forward" label={o[6]} onPress={() => s.turn(s.page + 1)} /> : <View style={{ width: 44 }} />}</View>}
    <View style={{ paddingHorizontal: 20, paddingTop: 46, gap: 10 }}><Pen k="h2" text={w.yours} /><T style={{ fontSize: 18, lineHeight: 26 }}>{w.yoursLine}</T><Btn title={w.yoursGo} style={{ marginTop: 6 }} onPress={() => go('/photographers')} /></View></View>;
  const pick = (name: string, value: string, set: (v: string) => void, first: string, list: string[], say = (x: string) => x) => <View style={{ gap: 10 }}><T b>{name}</T><Choice label={name} value={value} onChange={set} options={[['all', first], ...[...new Set(value === 'all' ? list : [...list, value])].map((x) => [x, say(x)] as [string, string])]} /></View>;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <StatusBar style={shows.length || l.dark ? 'light' : 'dark'} />
      <FlatList ref={s.listRef} data={rows} keyExtractor={(e) => e.id} renderItem={row} ListHeaderComponent={head} ListEmptyComponent={<View style={{ paddingHorizontal: 20, paddingTop: 18 }}>{none}</View>} ListFooterComponent={foot} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} initialNumToRender={4} windowSize={7} contentContainerStyle={{ paddingBottom: safe.bottom + 60 }} refreshControl={<RefreshControl refreshing={s.loading && s.list.length > 0} onRefresh={s.refresh} tintColor={l.pink} />} />
      <View style={{ position: 'absolute', top: safe.top + 10, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }} pointerEvents="box-none"><Round dark icon="arrow-back" label={tr('Back')} onPress={s.back} /><View style={{ flex: 1 }} pointerEvents="none" /><Round dark icon="help-circle-outline" label={tr('Help')} onPress={() => go(HELP_HREF)} /><Round dark icon={s.inside ? 'home-outline' : 'person-outline'} label={tr(s.inside ? 'Dashboard' : 'Sign In')} onPress={s.enter} /></View>
      <Sheet open={sieve} onClose={() => setSieve(false)} title={o[2]} closeLabel={w.ask.close}><View style={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 24, gap: 26 }}>
        {pick(w.whenLabel, s.when, s.setWhen, w.when.all, Object.keys(w.when).filter((x) => x !== 'all'), (x) => w.when[x])}{s.kinds.length > 0 && pick(w.kindLabel, s.kind, s.setKind, w.kind, s.kinds, (x) => tr(x))}{s.places.length > 0 && pick(w.placeLabel, s.place, s.setPlace, w.place, s.places, named)}
        <View style={{ gap: 10 }}><T b>{o[0]}</T><Choice label={o[0]} value={s.order} onChange={s.setOrder} options={Object.entries(o[1]) as [Order, string][]} /></View><Btn title={o[3]} wide onPress={() => setSieve(false)} /></View></Sheet>
    </View>
  );
}
export const On = ({ word, calm }: { word: string; calm?: boolean }) => <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 4, borderRadius: 3, backgroundColor: calm ? FIXED.film : FIXED.live }}>{!calm && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: FIXED.white }} />}<T b c={FIXED.white}>{word}</T></View>;
