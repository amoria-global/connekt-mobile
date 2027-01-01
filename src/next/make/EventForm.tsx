/**
 * Making an event and changing one. The poster hangs at the top and fills with every answer. Fields, checks and sending are those of
 * event/new.tsx; this is the room around them.
 */
import { useState, type ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { REQUIRED_FIELD_ORDER, type AttendanceChoice, type EventFormErrors, type RequiredFieldKey } from '@/features/events/eventFormRules';
import { dayKey } from '@/features/photographer/schedule';
import type { Photographer, PhotographerPackage } from '@/features/photographers/api';
import { usePhotographerPages } from '@/features/photographers/usePhotographerPages';
import { isWedding } from '@/features/wishes/naming';
import { useDebounced } from '@/hooks/useDebounced';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { Chip } from '../bridge';
import Calendar from '../Calendar';
import { Clock, turnTime } from '../Clock';
import { Pack, metalIn } from '../deal/Pack';
import { named, useGo } from '../home/parts';
import { Btn, Field, feel, Shape, Sheet, T, useLook } from '../kit';
import { localeOf } from '../locale';
import { capital, dayOf } from '../things';
import { useBookingWords } from '../words/booking';
import { useMakeWords } from '../words/make';
import Making, { Ask, Few, Foot, Hours, Row, Wall } from './Making';

type Values = { title: string; category: string; eventDate: string; startTime: string; endTime?: string; venueName: string; address: string; city: string; country: string; maxGuests?: string; organizer?: string; description?: string };
export type EventFormView = {
  make: boolean; organizer: boolean; v: Values; set: (k: keyof Values, v: string) => void; cover?: string | null; pickCover: () => void; kinds: string[];
  come: AttendanceChoice | null; setCome: (v: AttendanceChoice) => void; wish: boolean | null; setWish: (v: boolean) => void; tags: string[]; setTags: (v: string[]) => void;
  /** What is missing, by eventFormRules. */ need: EventFormErrors; /** The field with the price and its currency; it exists where a price may be asked. */ fee: ReactNode; /** Other prices in some countries. */ places: ReactNode; /** Only on an older event one streams oneself. */ self?: { on: boolean; set: (v: boolean) => void };
  group: string; setGroup: (v: string) => void; groupSize: number;
  /** Nobody can be chosen for an event one streams oneself. */ mayWho: boolean; who: { id: string; name: string } | null; choose: (p: Photographer) => void; drop: () => void; packs: PhotographerPackage[]; packsWait: boolean; pack: PhotographerPackage | null; setPack: (p: PhotographerPackage) => void; escrow: '50' | '70' | '100'; setEscrow: (v: '50' | '70' | '100') => void;
  /** Sends it. True when nothing was missing. */ submit: () => void; busy: boolean; error: string | null; clear: () => void; close: () => void; dirty: boolean;
};
type Part = 'look' | 'day' | 'place' | 'guests' | 'price' | 'who';
const PART: Record<RequiredFieldKey, Part> = { cover: 'look', title: 'look', category: 'look', eventDate: 'day', startTime: 'day', attendance: 'place', venueName: 'place', city: 'place', price: 'price', wishInvites: 'guests' };
const HOURS = ['08:00', '10:00', '14:00', '16:00', '18:00', '20:00'] as const, LONG = [2, 3, 4, 6, 8], OFF = ['0', '10', '20', '30', '50'];
const lasts = (a: string, b?: string) => { if (!a || !b) return null; const m = (t: string) => { const [h, x] = t.split(':').map(Number); return h * 60 + x; }; return ((m(b) - m(a) + 1440) % 1440) / 60; };
const ASK = { en: { self: 'Who films it?', me: 'I stream it myself', meLine: 'Viewers pay to watch.', go: 'Look for somebody', none: 'Nobody, for now', line: 'Choose from everybody on Connekyt.', cover: 'Wide pictures look best.' }, fr: { self: 'Qui filme ?', me: 'Je le diffuse moi-même', meLine: 'Les spectateurs paient pour regarder.', go: 'Chercher quelqu’un', none: 'Personne pour le moment', line: 'Choisissez parmi tout le monde sur Connekyt.', cover: 'Les images larges vont le mieux.' }, es: { self: '¿Quién lo filma?', me: 'Lo transmito yo', meLine: 'Los espectadores pagan por ver.', go: 'Buscar a alguien', none: 'Nadie por ahora', line: 'Elige entre todos los que están en Connekyt.', cover: 'Las imágenes anchas quedan mejor.' } };

export default function EventForm(p: EventFormView) {
  const words = useMakeWords(), w = words.event, l = useLook(), go = useGo(), { tr } = useSharedT(), language = useLanguage((s) => s.language), a = ASK[language], b = useBookingWords(false), { v, set } = p;
  const parts: Part[] = ['look', 'day', 'place', 'guests', ...(p.fee || p.self ? ['price' as const] : []), ...(p.mayWho ? ['who' as const] : [])], [part, setPart] = useState<Part>('look'), step = Math.max(1, parts.indexOf(part) + 1), last = step === parts.length;
  const [seen, setSeen] = useState<Part[]>([]), [nudge, setNudge] = useState(0), [finding, setFinding] = useState(false), [tag, setTag] = useState(''), [today] = useState(() => dayKey(new Date()));
  const bad = (x: Part) => REQUIRED_FIELD_ORDER.some((k) => PART[k] === x && p.need[k]), say = (k: RequiredFieldKey): string | null => { const m = p.need[k]; if (!m || !seen.includes(PART[k])) return null; return k === 'price' ? m : k === 'venueName' && v.venueName.trim() ? w.realPlace : w.need[k]; };
  const to = (x: Part) => { feel(); p.clear(); setPart(x); }, miss = (x: Part[]) => { setSeen((s) => [...new Set([...s, ...x])]); setNudge((n) => n + 1); };
  const next = () => { if (bad(part)) miss([part]); else to(parts[step]); };
  const finish = () => { const first = parts.find(bad); if (first) { to(first); miss(parts); } else p.submit(); };
  const addTag = () => { const x = tag.replace(/^#+/, '').trim(); if (x && !p.tags.includes(x)) p.setTags([...p.tags, x]); setTag(''); };
  const start = (t: string) => { const n = lasts(v.startTime, v.endTime); set('startTime', t); if (n) set('endTime', turnTime(t, n * 60)); };
  const about = { title: v.title, tags: p.tags, category: v.category }, love = isWedding(about), invite = love ? w.wishes : w.moments, long = lasts(v.startTime, v.endTime), place = p.come === 'STREAM_ONLY' ? w.live : named([v.venueName, v.city].filter(Boolean).join(', '));
  const when = v.eventDate ? capital(dayOf(v.eventDate).toLocaleDateString(localeOf(language), { weekday: 'long', day: 'numeric', month: 'long' })) : '', kinds = v.category && !p.kinds.includes(v.category) ? [...p.kinds, v.category] : p.kinds;
  const head: Record<Part, [string, string]> = { look: [w.look, w.lookLine], day: [w.day, w.dayLine], place: [w.place, w.placeLine], guests: [w.guests, w.guestsLine], price: [w.price, w.priceLine], who: [w.who, w.whoLine] };
  const button = p.make && !last ? <Btn title={words.next} onPress={next} style={{ minWidth: 130 }} /> : <Btn title={p.busy ? (p.make ? w.creating : words.saving) : p.make ? w.create : words.save} busy={p.busy} onPress={finish} />;
  return (
    <>
      <Making label={p.make ? w.make : w.change} steps={parts.map((x) => w.steps[x])} step={step} onStep={(n) => to(parts[n - 1])} open={!p.make} wrong={parts.flatMap((x, i) => (bad(x) && seen.includes(x) ? [i + 1] : []))} title={head[part][0]} line={head[part][1]} onClose={p.close} busy={p.busy} dirty={p.dirty} error={p.error} nudge={nudge} foot={<Foot>{button}</Foot>}
        thing={(top) => <Wall top={top} src={p.cover} title={named(v.title)} day={v.eventDate} line={[v.startTime && [v.startTime, v.endTime].filter(Boolean).join(' – ').replace(' – ', ' · '), place].filter(Boolean).join(', ') || when} empty={w.picture} other={w.other} note={a.cover} onPick={p.pickCover} disabled={p.busy} wrong={say('cover')} />}>
        {part === 'look' && <>
          {say('cover') && <Ask id="cover" wrong={w.need.cover}><T c={l.red} accessibilityRole="alert">{w.need.cover}</T></Ask>}
          <Ask id="title" wrong={say('title')}><Field label={w.name} hint={w.nameLike} value={v.title} onChange={(x) => set('title', x)} maxLength={120} autoCapitalize="words" wrong={say('title') ?? undefined} editable={!p.busy} /></Ask>
          {kinds.length > 1 && <Ask id="category" name={w.kind} wrong={say('category')}><Row label={w.kind}>{kinds.map((k) => <Chip key={k} label={tr(k)} selected={v.category === k} onPress={() => set('category', k)} />)}</Row></Ask>}
        </>}
        {part === 'day' && <>
          <Ask id="eventDate" wrong={say('eventDate')}>{say('eventDate') && <T c={l.red} accessibilityRole="alert">{say('eventDate')}</T>}<Calendar key={v.eventDate.slice(0, 7)} one marks={new Map()} value={v.eventDate || null} from={p.make ? today : undefined} onChange={(d) => set('eventDate', d ?? '')} /></Ask>
          <Ask id="startTime" name={w.start} wrong={say('startTime')}><Hours value={v.startTime} hours={HOURS} onPick={start} language={language} /></Ask>
          {!!v.startTime && <Ask id="long" name={w.long} free><Row label={w.long}>{LONG.map((n) => <Chip key={n} label={w.hours(n)} selected={long === n} onPress={() => set('endTime', turnTime(v.startTime, n * 60))} />)}<Chip label={w.noEnd} selected={!v.endTime} onPress={() => set('endTime', '')} /></Row>{!!v.endTime && <View style={{ gap: 8, paddingTop: 6 }}><T k="label">{w.ends}</T><Clock value={v.endTime} onChange={(t) => set('endTime', t)} /></View>}</Ask>}
        </>}
        {part === 'place' && <>
          <Ask id="attendance" name={w.how} wrong={say('attendance')}><Few label={w.how} value={p.come} onPick={p.setCome} disabled={p.busy} options={[{ value: 'IN_PERSON', label: w.here, note: w.hereLine, icon: 'location-outline' }, { value: 'STREAM_ONLY', label: w.live, note: w.liveLine, icon: 'radio-outline' }]} /></Ask>
          {p.come === 'IN_PERSON' && <>
            <Ask id="venueName" wrong={say('venueName')}><Field label={w.venue} hint={w.venueLike} value={v.venueName} onChange={(x) => set('venueName', x)} autoCapitalize="words" wrong={say('venueName') ?? undefined} /></Ask>
            <Ask id="city" wrong={say('city')}><Field label={w.city} hint={w.cityLike} value={v.city} onChange={(x) => set('city', x)} autoCapitalize="words" wrong={say('city') ?? undefined} /></Ask>
            <Ask id="street" name={w.street} free><Field label="" hint={w.streetLike} value={v.address} onChange={(x) => set('address', x)} autoCapitalize="words" /></Ask>
            <Ask id="country" name={w.country} free><Field label="" hint={w.country} value={v.country} onChange={(x) => set('country', x)} autoCapitalize="words" /></Ask>
          </>}
        </>}
        {part === 'guests' && <>
          <Ask id="wishInvites" name={invite} wrong={say('wishInvites')}><Few label={invite} value={p.wish === null ? null : p.wish ? 'yes' : 'no'} onPick={(x) => p.setWish(x === 'yes')} disabled={p.busy} options={[{ value: 'yes', label: w.wishesYes, note: w.wishesYesLine, icon: love ? 'heart-outline' : 'chatbubbles-outline' }, { value: 'no', label: w.wishesNo }]} /></Ask>
          <Ask id="about" name={w.about} free><Field label="" hint={w.aboutLike} value={v.description ?? ''} onChange={(x) => set('description', x)} multiline /></Ask>
          <Ask id="limit" name={w.limit} free hint={w.limitLine}><Field label="" hint={w.noLimit} value={v.maxGuests === '0' ? '' : v.maxGuests ?? ''} onChange={(x) => set('maxGuests', x.replace(/\D/g, ''))} keyboardType="number-pad" /></Ask>
          <Ask id="host" name={w.host} free><Field label="" hint={w.hostLike} value={v.organizer ?? ''} onChange={(x) => set('organizer', x)} autoCapitalize="words" /></Ask>
          <Ask id="tags" name={w.tags} free>{p.tags.length > 0 && <Row>{p.tags.map((x) => <Chip key={x} label={`${x}  ×`} accessibilityLabel={w.drop(x)} selected={false} onPress={() => p.setTags(p.tags.filter((y) => y !== x))} />)}</Row>}<Field label="" hint={p.tags.length ? w.add : w.tagsLike} value={tag} onChange={(x) => { if (x.endsWith(',')) { const t = x.slice(0, -1).replace(/^#+/, '').trim(); if (t && !p.tags.includes(t)) p.setTags([...p.tags, t]); setTag(''); } else setTag(x); }} onSubmitEditing={addTag} onEndEditing={addTag} returnKeyType="done" autoCapitalize="none" /></Ask>
        </>}
        {part === 'price' && <>
          {p.self && <Ask id="self" name={a.self}><Few label={a.self} value={p.self.on ? 'me' : 'them'} onPick={(x) => p.self!.set(x === 'me')} options={[{ value: 'them', label: w.steps.who }, { value: 'me', label: a.me, note: a.meLine }]} /></Ask>}
          <Ask id="price" wrong={say('price')}>{p.fee}</Ask>
          {p.organizer && <Ask id="group" name={w.group} free hint={w.groupLine(p.groupSize)}><Row label={w.group}>{[...new Set([...OFF, p.group])].sort((x, y) => Number(x) - Number(y)).map((n) => <Chip key={n} label={n === '0' ? w.none : w.off(Number(n))} selected={p.group === n} onPress={() => p.setGroup(n)} />)}</Row></Ask>}
          {p.places}
        </>}
        {part === 'who' && (p.who ? <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Ionicons name="person-circle-outline" size={42} color={l.navy} /><T k="h3" part style={{ flex: 1 }}>{named(p.who.name)}</T><Btn title={w.another} tone="text" small onPress={() => setFinding(true)} /></View>
          <Ask id="pack" name={w.pack}>{p.packsWait ? <View accessibilityLabel={w.packsWait} style={{ gap: 12 }}><Shape h={110} /><Shape h={110} /></View> : p.packs.length ? <View accessibilityRole="radiogroup" accessibilityLabel={w.pack} style={{ gap: 12 }}>{p.packs.map((x, i) => <Pack key={x.id} p={x} metal={metalIn(x.name, i, p.packs.length)} c={b} on={p.pack?.id === x.id} onPress={() => { feel(); p.setPack(x); }} />)}</View> : <T c={l.soft}>{w.packsNone}</T>}</Ask>
          {p.pack && <Ask id="pay" name={w.pay}><Row label={w.pay}>{(['50', '70', '100'] as const).map((n) => <Chip key={n} label={n === '100' ? w.payAll : w.payPart(Number(n))} selected={p.escrow === n} onPress={() => p.setEscrow(n)} />)}</Row></Ask>}
          <Btn title={a.none} tone="text" style={{ alignSelf: 'flex-start' }} onPress={p.drop} />
        </> : <View style={{ gap: 10 }}>
          {p.make && <Door icon="megaphone-outline" title={w.ask} line={w.askLine} onPress={() => { p.close(); setTimeout(() => go('/event/hybrid-wizard'), 250); }} />}
          <Door icon="search" title={a.go} line={a.line} onPress={() => setFinding(true)} />
        </View>)}
      </Making>
      <Finder open={finding} title={a.go} onClose={() => setFinding(false)} onPick={(x) => { setFinding(false); p.choose(x); }} />
    </>
  );
}

/** A way that leads somewhere. */
export function Door({ icon, title, line, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; line?: string; onPress: () => void }) {
  const l = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={[title, line].filter(Boolean).join('. ')} onPress={() => { feel(); onPress(); }} style={({ pressed }) => ({ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: l.card, borderWidth: 1, borderColor: l.edge, opacity: pressed ? 0.75 : 1 })}><Ionicons name={icon} size={26} color={l.navy} /><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{title}</T>{!!line && <T c={l.soft}>{line}</T>}</View><Ionicons name="chevron-forward" size={20} color={l.soft} /></Pressable>;
}

/** Everybody on Connekyt, by name. */
export function Finder({ open, title, onClose, onPick }: { open: boolean; title: string; onClose: () => void; onPick: (p: Photographer) => void }) {
  const words = useMakeWords();
  return <Sheet open={open} onClose={onClose} title={title} closeLabel={words.close} high={0.88}>{open ? <List onPick={onPick} /> : null}</Sheet>;
}
function List({ onPick }: { onPick: (p: Photographer) => void }) {
  const w = useMakeWords().event, l = useLook(), { tr } = useSharedT(), [q, setQ] = useState(''), asked = usePhotographerPages(true, useDebounced(q.trim(), 300));
  return (
    <FlatList data={asked.items} keyExtractor={(p) => p.id} keyboardShouldPersistTaps="handled" onEndReached={() => void asked.loadMore()} onEndReachedThreshold={0.6} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}
      ListHeaderComponent={<View style={{ paddingBottom: 10 }}><Field label="" hint={w.search} icon="search" value={q} onChange={setQ} autoCorrect={false} /></View>}
      ListEmptyComponent={asked.loading ? <View style={{ gap: 12 }}><Shape h={64} /><Shape h={64} /><Shape h={64} /></View> : <T c={l.soft}>{w.nobody}</T>}
      renderItem={({ item: x }) => (
        <Pressable accessibilityRole="button" accessibilityLabel={named(x.name)} onPress={() => { feel(); onPick(x); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 8, borderTopWidth: 1, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}>
          {x.avatar ? <Image source={{ uri: x.avatar }} accessible={false} style={{ width: 50, height: 56, borderRadius: 3, backgroundColor: l.hollow }} contentFit="cover" contentPosition="top" /> : <Ionicons name="person-circle-outline" size={50} color={l.navy} />}
          <View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{named(x.name)}</T>{!!x.category && <T c={l.soft}>{tr(x.category)}</T>}</View>
        </Pressable>)} />
  );
}
