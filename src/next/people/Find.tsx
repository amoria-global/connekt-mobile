/** Finding the person for the day. One sentence asks for them; the people stand below with their face and their work beside it. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookmarkPhotographer, inviteCoordinatorPhotographer, listBookmarkedPhotographers, listSpecialties, photographerFilterOptions, searchPhotographers, unbookmarkPhotographer, type Photographer } from '@/features/photographers/api';
import { DirectBookingMapView } from '@/features/photographers/DirectBookingMapView';
import { dayKey } from '@/features/photographer/schedule';
import { useAsync } from '@/hooks/useAsync';
import { useSharedT } from '@/i18n/sharedStrings';
import { useCurrency } from '@/store/currency';
import { formatPrice } from '@/utils/format';
import { PHOTOGRAPHER_COVER_PLACEHOLDER } from '@/utils/placeholders';
import Calendar from '../Calendar';
import { Chip } from '../bridge';
import { Chips } from '../events/parts';
import { named, useGo } from '../home/parts';
import { Btn, Choice, Field, feel, FIXED, Missing, Nothing, Pen, Round, Shape, Sheet, T, useLook } from '../kit';
import { dayOf } from '../things';
import { useFindWords } from '../words/find';
import { useWhoWords } from '../words/who';
import { useLanguage } from '@/store/language';
import { ANYBODY, askOf, BUDGETS, inTurn, ORDERS, PAGES, RATINGS, saturdays, SIZE, type Wish } from './ask';
import { localeOf } from '../locale';

const STEP = 8;
/** Everybody who fits, up to two hundred: the order of the day is only fair when nobody waits on a later page. */
async function everybody(w: Wish, q: string) {
  const one = (page: number) => searchPhotographers({ ...askOf(w, q), page, size: SIZE });
  const first = await one(0), rest = await Promise.all(Array.from({ length: Math.min(PAGES, first.totalPages) - 1 }, (_, i) => one(i + 1).catch(() => ({ items: [] as Photographer[] }))));
  const all = [first, ...rest].flatMap((r) => r.items), once = all.filter((p, i) => all.findIndex((x) => x.id === p.id) === i);
  return w.order === 'turn' ? inTurn(once, Math.floor(Date.now() / 864e5)) : once;
}

export default function Find({ organizer }: { organizer: boolean }) {
  const c = useFindWords(), w = useWhoWords(), l = useLook(), go = useGo(), { tr } = useSharedT(), language = useLanguage((s) => s.language), safe = useSafeAreaInsets();
  useCurrency((s) => s.currency);
  const [wish, setWish] = useState<Wish>(ANYBODY), [typed, setTyped] = useState(''), [q, setQ] = useState(''), [finding, setFinding] = useState(false), [map, setMap] = useState(false), [only, setOnly] = useState(false), [shown, setShown] = useState(STEP);
  const [open, setOpen] = useState<'kind' | 'city' | 'day' | 'more' | 'invite' | null>(null);
  useEffect(() => { const h = setTimeout(() => setQ(typed.trim()), 320); return () => clearTimeout(h); }, [typed]);
  const ask = useCallback((p: Partial<Wish>) => { setShown(STEP); setWish((was) => ({ ...was, ...p })); }, []);

  // The list. An answer that comes late never replaces a newer one.
  const [people, setPeople] = useState<Photographer[] | null>(null), [busy, setBusy] = useState(true), [failed, setFailed] = useState(false), run = useRef(0);
  const read = useCallback(async () => { const mine = ++run.current; setBusy(true); setFailed(false); try { const got = await everybody(wish, q); if (mine === run.current) setPeople(got); } catch { if (mine === run.current) setFailed(true); } finally { if (mine === run.current) setBusy(false); } }, [wish, q]);
  useEffect(() => { void read(); }, [read]);
  const options = useAsync(useCallback(() => photographerFilterOptions(), [])), special = useAsync(useCallback(() => listSpecialties(), []));
  const kinds = useMemo(() => { const seen = new Set<string>(); return [...(options.data?.categories ?? []), ...(special.data ?? [])].filter((k) => { const s = k.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, ''); return !!s && !seen.has(s) && !!seen.add(s); }); }, [options.data, special.data]);

  const [kept, setKept] = useState<Set<string>>(new Set()), [say, setSay] = useState<string | null>(null), onWay = useRef(new Set<string>());
  useEffect(() => { let here = true; listBookmarkedPhotographers().then((r) => { if (here) setKept(new Set(r.map((p) => p.id))); }).catch(() => {}); return () => { here = false; }; }, []);
  const keep = async (id: string) => {
    if (onWay.current.has(id)) return;
    onWay.current.add(id); setSay(null);
    const was = kept.has(id), turn = (on: boolean) => setKept((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
    turn(!was);
    try { await (was ? unbookmarkPhotographer(id) : bookmarkPhotographer(id)); } catch { turn(was); setSay(w.keepFail); } finally { onWay.current.delete(id); }
  };

  const list = (people ?? []).filter((p) => !only || kept.has(p.id)), extra = [wish.budget !== 'all', !!wish.rating, wish.order !== 'turn'].filter(Boolean).length, asked = !!(wish.category || wish.city || wish.on || q || extra || only);
  const kindWord = (k: string) => (k in c.kind ? c.kind[k] : c.kind[k.toLowerCase()] ?? (c.kindName(k) !== k ? c.kindName(k) : tr(k)).toLowerCase());
  const day = (d: string) => dayOf(d).toLocaleDateString(localeOf(language), { day: 'numeric', month: 'long' });
  const clear = () => { setWish(ANYBODY); setTyped(''); setQ(''); setOnly(false); setShown(STEP); }, [sat, next] = useMemo(() => saturdays(new Date()), []);

  const head = (
    <View style={{ paddingTop: 2, paddingBottom: 6 }}>
      <View style={{ paddingHorizontal: 20, gap: 10 }}>
        <Pen text={c.title} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 7 }}>
          {c.need.split(' ').map((x, i) => <T key={i} k="h3" part accessible={false}>{x}</T>)}
          <Slot word={kindWord(wish.category)} label={c.pickKind} onPress={() => setOpen('kind')} />
          <Slot word={c.where(wish.city ? named(wish.city) : '')} label={c.pickCity} onPress={() => setOpen('city')} />
          <Slot word={c.when(wish.on ? day(wish.on) : '')} label={c.pickDay} onPress={() => setOpen('day')} />
        </View>
      </View>
      {finding && <View style={{ paddingHorizontal: 20, paddingTop: 10 }}><Field label="" hint={c.search} value={typed} onChange={(v) => { setTyped(v); setShown(STEP); }} icon="search" autoFocus returnKeyType="search" /></View>}
      <Chips label={c.filters}>
        <Chip label={c.search} selected={finding} onPress={() => { setFinding(!finding); setTyped(''); }} />
        <Chip label={c.filters} selected={extra > 0} count={extra || undefined} onPress={() => setOpen('more')} />
        <Chip label={c.saved} selected={only} count={kept.size || undefined} onPress={() => { setOnly(!only); setShown(STEP); }} />
        <Chip label={c.map} selected={false} onPress={() => setMap(true)} />
        {organizer && <Chip label={w.invite} selected={false} onPress={() => setOpen('invite')} />}
        {asked && <Chip label={c.clear} selected={false} onPress={clear} />}
      </Chips>
      {say && <T accessibilityRole="alert" c={l.red} style={{ paddingHorizontal: 20, paddingTop: 12 }}>{say}</T>}
      {failed && <View style={{ paddingHorizontal: 20, paddingTop: 10 }}><Missing say={c.broken} again={c.retry} onAgain={() => void read()} /></View>}
    </View>
  );
  const none = busy ? <View accessible accessibilityLabel={c.looking} style={{ padding: 20, gap: 22 }}><Shape h={300} r={4} /><Shape h={300} r={4} /></View>
    : failed ? null : only && !kept.size ? <Nothing title={c.noneSaved} line={c.noneSavedLine} /> : <Nothing title={c.none} line={c.noneLine}><View style={{ gap: 10, alignItems: 'center' }}>{asked && <Btn title={c.clear} onPress={clear} />}<Btn title={c.postGo} tone="line" onPress={() => go('/event/new')} /></View></Nothing>;

  if (map) return <View style={{ flex: 1, backgroundColor: l.page }}><View style={{ flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 10 }}><Btn title={c.grid} icon="people-outline" tone="line" small onPress={() => setMap(false)} /></View><DirectBookingMapView style={{ flex: 1 }} /></View>;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <FlatList data={list.slice(0, shown)} keyExtractor={(p) => p.id} ListHeaderComponent={head} ListEmptyComponent={none} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} initialNumToRender={3} windowSize={7}
        contentContainerStyle={{ paddingBottom: safe.bottom + 50 }} style={{ opacity: busy && people ? 0.6 : 1 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void read()} tintColor={l.pink} colors={[l.pink]} />}
        renderItem={({ item }) => <Person p={item} kept={kept.has(item.id)} onKeep={() => void keep(item.id)} free={wish.on ? c.free(day(wish.on)) : undefined} onOpen={() => go(`/photographer/${item.id}`)} />}
        ListFooterComponent={list.length ? <View style={{ paddingHorizontal: 20, paddingTop: 26, gap: 34 }}>{list.length > shown && <Btn title={c.more} tone="navy" wide onPress={() => setShown(shown + STEP)} />}
          <View style={{ gap: 8, paddingTop: 22, borderTopWidth: 1, borderColor: l.rule }}><Pen text={c.post} k="h2" /><T c={l.soft}>{c.postLine}</T><Btn title={c.postGo} tone="line" style={{ marginTop: 6 }} onPress={() => go('/event/new')} /></View></View> : null} />

      <Sheet open={open === 'kind'} onClose={() => setOpen(null)} title={c.pickKind} closeLabel={w.close} fit><Options all={c.kind['']} value={wish.category} list={kinds.map((k) => [k, c.kindName(k) !== k ? c.kindName(k) : tr(k)])} onPick={(v) => { ask({ category: v }); setOpen(null); }} /></Sheet>
      <Sheet open={open === 'city'} onClose={() => setOpen(null)} title={c.pickCity} closeLabel={w.close} fit><Options all={c.where('')} value={wish.city} list={(options.data?.locations ?? []).map((k) => [k, named(k)])} onPick={(v) => { ask({ city: v }); setOpen(null); }} /></Sheet>
      <Sheet open={open === 'day'} onClose={() => setOpen(null)} title={c.pickDay} closeLabel={w.close} fit>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 16 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{([['', c.any], [dayKey(sat), c.saturday], [dayKey(next), c.nextSaturday]] as const).map(([d, name]) => <Chip key={name} label={name} selected={wish.on === d} onPress={() => { ask({ on: d }); setOpen(null); }} />)}</View>
          <Calendar one marks={NO_MARKS} value={wish.on || null} from={dayKey(new Date())} onChange={(d) => { if (d) { ask({ on: d }); setOpen(null); } }} />
        </ScrollView>
      </Sheet>
      <Sheet open={open === 'more'} onClose={() => setOpen(null)} title={c.filters} closeLabel={w.close} fit>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 22 }}>
          <View style={{ gap: 10 }}><T k="label">{c.budget}</T><Choice label={c.budget} value={wish.budget} onChange={(budget) => ask({ budget })} options={BUDGETS.map((b) => [b, c.budgets[b]])} /></View>
          <View style={{ gap: 10 }}><T k="label">{c.rating}</T><Choice label={c.rating} value={wish.rating} onChange={(rating) => ask({ rating })} options={RATINGS.map((r) => [r, c.ratings(language === 'en' ? r : r.replace('.', ','))])} /></View>
          <View style={{ gap: 10 }}><T k="label">{c.order}</T><Choice label={c.order} value={wish.order} onChange={(order) => ask({ order })} options={ORDERS.map((o) => [o, c.orders[o]])} /></View>
          <Btn title={c.apply} wide onPress={() => setOpen(null)} />
        </ScrollView>
      </Sheet>
      <Invite open={open === 'invite'} onClose={() => setOpen(null)} />
    </View>
  );
}
const NO_MARKS = new Map<string, number>();

/** A word of the sentence one can change. It is underlined by hand and as high as a thumb. */
function Slot({ word, label, onPress }: { word: string; label: string; onPress: () => void }) {
  const l = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${word}`} onPress={() => { feel(); onPress(); }} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.6 : 1 })}><View style={{ borderBottomWidth: 2.5, borderColor: l.pink }}><T k="h3" part c={l.pinkInk}>{word}</T></View><Ionicons name="chevron-down" size={16} color={l.pinkInk} /></Pressable>;
}

/** One of many, as a list one scrolls. */
function Options({ all, value, list, onPick }: { all: string; value: string; list: [string, string][]; onPick: (v: string) => void }) {
  const l = useLook();
  return (
    <ScrollView accessibilityRole="radiogroup" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}>
      {[['', all] as [string, string], ...list].map(([v, name], i) => { const on = v === value; return (
        <Pressable key={v || 'all'} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { feel(); onPick(v); }} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: i ? 1 : 0, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}><T b={on} c={on ? l.pinkInk : l.ink} style={{ fontSize: 20, flexShrink: 1 }}>{i ? name : name.charAt(0).toUpperCase() + name.slice(1)}</T>{on && <Ionicons name="checkmark" size={22} color={l.pinkInk} />}</Pressable>); })}
    </ScrollView>
  );
}

/** One photographer: the face, large, and three of their photos beside it. What the platform does not know is not hinted at. */
function Person({ p, kept, onKeep, onOpen, free }: { p: Photographer; kept: boolean; onKeep: () => void; onOpen: () => void; free?: string }) {
  const c = useFindWords(), w = useWhoWords(), l = useLook(), { tr } = useSharedT(), language = useLanguage((s) => s.language), name = named(p.name);
  const work = (p.images ?? []).filter((x) => x && x !== p.avatar), face = p.avatar ?? p.coverImage ?? work[0] ?? PHOTOGRAPHER_COVER_PLACEHOLDER, side = work.filter((x) => x !== face).slice(0, 3);
  const r = p.rating && p.rating > 0 ? p.rating.toFixed(1) : '', price = p.startingPrice && p.startingPrice > 0 ? w.from(formatPrice(p.startingPrice, p.startingPriceCurrency)) : w.ask;
  const kinds = (p.specialties ?? []).slice(0, 3).map((k) => (c.kindName(k) !== k ? c.kindName(k) : tr(k))).join(', '), line = [p.location && named(p.location), kinds].filter(Boolean).join(' · ');
  return (
    <View style={{ marginTop: 26, paddingHorizontal: 20, gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={[c.open(name), line, r && c.rated(language === 'en' ? r : r.replace('.', ','), p.reviewCount ?? 0), price, free].filter(Boolean).join(', ')} onPress={() => { feel(); onOpen(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}>
        <View style={{ flexDirection: 'row', gap: 5, height: 292, padding: 7, borderRadius: 3, backgroundColor: FIXED.paper, boxShadow: '0 14px 26px -12px rgba(0,0,0,0.6)' }}>
          <Image source={typeof face === 'string' ? { uri: face } : face} style={{ flex: 2.1, backgroundColor: FIXED.hole }} contentFit="cover" contentPosition="top" transition={180} recyclingKey={p.id} />
          {side.length > 0 && <View style={{ flex: 1, gap: 5 }}>{side.map((src) => <Image key={src} source={{ uri: src }} style={{ flex: 1, backgroundColor: FIXED.hole }} contentFit="cover" contentPosition="top" transition={180} />)}</View>}
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <Pressable accessible={false} importantForAccessibility="no" onPress={onOpen} style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T k="h3" part style={{ flexShrink: 1 }}>{name}</T>{p.isVerified && <Ionicons name="checkmark-circle" size={18} color={l.navy} accessibilityLabel={c.verified} />}</View>
          {!!line && <T c={l.soft}>{line}</T>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 }}><T b>{price}</T>{!!r && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name="star" size={15} color={l.wait} /><T b>{language === 'en' ? r : r.replace('.', ',')}</T></View>}{!!free && <T b c={l.good}>{free}</T>}</View>
        </Pressable>
        <Round icon={kept ? 'heart' : 'heart-outline'} label={kept ? c.unkeep(name) : c.keep(name)} onPress={onKeep} />
      </View>
    </View>
  );
}

function Invite({ open, onClose }: { open: boolean; onClose: () => void }) {
  const w = useWhoWords(), l = useLook(), [email, setEmail] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState<string | null>(null), [done, setDone] = useState<string | null>(null);
  const shut = () => { setDone(null); setWrong(null); onClose(); };
  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setWrong(w.emailBad); return; }
    setBusy(true); setWrong(null);
    try { await inviteCoordinatorPhotographer(email.trim(), note); setDone(email.trim()); setEmail(''); setNote(''); } catch (e) { setWrong((e as { message?: string }).message || w.failed); } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onClose={shut} title={w.inviteTitle} closeLabel={w.close} fit>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 16 }}>
        {done ? <><T accessibilityRole="alert">{w.invited(done)}</T><Btn title={w.close} wide tone="navy" onPress={shut} /></> : <><T c={l.soft}>{w.inviteLine}</T>
          <Field label={w.email} value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" wrong={wrong ?? undefined} /><Field label={w.note} value={note} onChange={setNote} multiline /><Btn title={w.inviteGo} wide busy={busy} onPress={() => void send()} /></>}
      </ScrollView>
    </Sheet>
  );
}
