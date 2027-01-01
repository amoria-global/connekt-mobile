/** What the pages share beyond the kit: the menu behind three dots, a page that scrolls, facts, the way to a day in stamps, and rows that lead on. */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useLanguage } from '@/store/language';
import { penned } from './door/words';
import { Btn, feel, FIXED, Pen, Round, Sheet, T, useLook, type Icon } from './kit';
import { capital, dayOf, Leaf } from './things';
import { localeOf } from './locale';

const MORE = { en: { more: (n: string) => `More for ${n}`, close: 'Close' }, fr: { more: (n: string) => `Autres actions pour ${n}`, close: 'Fermer' }, es: { more: (n: string) => `Más para ${n}`, close: 'Cerrar' } };
const useMore = () => MORE[useLanguage((s) => s.language)];

/** Something that can be done. */
export type Deed = { word: string; icon?: Icon; go: () => void; off?: boolean; bad?: boolean; /** On air. */ hot?: boolean };
type Open = { title: string; line?: string; deeds: Deed[] };
const useOpen = create<{ now: Open | null }>(() => ({ now: null }));
/** Shows everything that can be done with one thing. */
export const showDeeds = (title: string, deeds: (Deed | false | null | undefined)[], line?: string) => useOpen.setState({ now: { title, line, deeds: deeds.filter(Boolean) as Deed[] } });

/** Hangs once in the root of the app, over every page and every head. */
export function DeedsHost() {
  const l = useLook(), w = useMore(), now = useOpen((s) => s.now), [last, setLast] = useState<Open | null>(null), close = () => useOpen.setState({ now: null });
  useEffect(() => { if (now) setLast(now); }, [now]);
  const it = now ?? last;
  if (!it) return null;
  return (
    <Sheet open={!!now} onClose={close} title={penned(it.title)} closeLabel={w.close} fit>
      <ScrollView bounces={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 18 }}>
        {!!it.line && <T c={l.soft} style={{ marginBottom: 8 }}>{it.line}</T>}
        {it.deeds.map((d, i) => { const ink = d.bad ? l.red : l.ink; return (
          <Pressable key={d.word} disabled={d.off} accessibilityRole="button" accessibilityLabel={d.word} accessibilityState={{ disabled: !!d.off }} onPress={() => { feel(); close(); setTimeout(d.go, 240); }} style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: i ? 1 : 0, borderColor: l.rule, opacity: d.off ? 0.5 : pressed ? 0.6 : 1 })}>
            <Ionicons name={d.icon ?? 'arrow-forward'} size={22} color={d.bad || d.hot ? l.red : l.navy} /><T b c={ink} style={{ flex: 1, fontSize: 18 }}>{d.word}</T>
          </Pressable>); })}
      </ScrollView>
    </Sheet>
  );
}

/** Three dots. Nothing behind them, no dots. */
export function Dots({ name, line, deeds, dark }: { name: string; line?: string; deeds: (Deed | false | null | undefined)[]; dark?: boolean }) {
  const w = useMore();
  return deeds.some(Boolean) ? <Round icon="ellipsis-horizontal" label={w.more(name)} dark={dark} onPress={() => showDeeds(name, deeds, line)} /> : null;
}

/** The most pressing deed as a button, the others behind the dots. */
export function Acts({ name, deeds, also = [], show = 1, plain, tone = 'navy' }: { name: string; deeds: (Deed | false | null | undefined)[]; /** Only ever behind the dots. */ also?: (Deed | false | null | undefined)[]; show?: number; /** Instead of a button when nothing is pressing. */ plain?: Deed; tone?: 'navy' | 'pink' }) {
  const all = deeds.filter(Boolean) as Deed[], front = all.slice(0, show), back = [...all.slice(show), ...also];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
      {front.length ? front.map((d, i) => (d.hot ? <Red key={d.word} title={d.word} onPress={d.go} /> : <Btn key={d.word} title={d.word} small tone={i ? 'line' : tone} busy={d.off} onPress={d.off ? undefined : d.go} />)) : plain && <Btn title={plain.word} small tone="line" onPress={plain.go} />}
      <Dots name={name} deeds={back} />
    </View>
  );
}

/** On air is red, everywhere, and nothing else is. */
export function Red({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => { feel('press'); onPress(); }} style={({ pressed }) => ({ minHeight: 44, borderRadius: 22, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: FIXED.live, transform: [{ scale: pressed ? 0.97 : 1 }] })}><View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: FIXED.white }} /><T k="label" c={FIXED.white}>{title}</T></Pressable>;
}

/** A page under the head of the phone. Pull it down to ask again. */
export function Page({ children, onRefresh, pad = true, foot, style }: { children: ReactNode; onRefresh?: () => Promise<unknown> | void; pad?: boolean; /** Stays at the bottom, within reach of the thumb. */ foot?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const l = useLook(), safe = useSafeAreaInsets(), [pulled, setPulled] = useState(false);
  const pull = async () => { setPulled(true); try { await onRefresh?.(); } finally { setPulled(false); } };
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={[{ paddingHorizontal: pad ? 20 : 0, paddingTop: 6, paddingBottom: (foot ? 24 : safe.bottom) + 40 }, style]} refreshControl={onRefresh ? <RefreshControl refreshing={pulled} onRefresh={() => void pull()} tintColor={l.pink} colors={[l.pink]} /> : undefined}>{children}</ScrollView>
      {foot && <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: safe.bottom + 12, borderTopWidth: 1, borderColor: l.rule, backgroundColor: l.page }}>{foot}</View>}
    </View>
  );
}

/** A part of a page with its name over it. */
export function Block({ title, right, children, gap = 12, style }: { title?: string; right?: ReactNode; children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ paddingTop: 30, gap }, style]}>{!!title && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><View style={{ flexShrink: 1 }}><Pen text={title} k="h2" /></View>{right}</View>}{children}</View>;
}

/** What is known, one line each. */
export function Facts({ list }: { list: ([string, ReactNode] | false | null | undefined | '')[] }) {
  const l = useLook(), rows = list.filter((x): x is [string, ReactNode] => !!x && !!x[1]);
  return <View>{rows.map(([k, v], i) => <View key={k} accessible={typeof v === 'string'} style={{ flexDirection: 'row', gap: 14, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: l.rule }}><T c={l.soft} style={{ width: 112 }}>{k}</T><View style={{ flex: 1 }}>{typeof v === 'string' ? <T b>{v}</T> : v}</View></View>)}</View>;
}

/** The way to the day. What is done carries the stamp of the studio; the step that is next is open. */
export function Stamps({ steps, done }: { steps: { label: string; note?: string }[]; /** How many are behind us. */ done: number }) {
  const l = useLook(), { width } = useWindowDimensions(), sides = [-5, 4, -3, 6, -4, 3, -6], few = steps.length <= 4, size = few ? Math.min(96, Math.floor((width - 40 - 8 * (steps.length - 1)) / steps.length)) : 96;
  const all = steps.map((s, i) => { const past = i < done, now = i === done, ink = past ? l.pinkInk : now ? l.navy : l.mute; return (
    <View key={s.label} accessible accessibilityLabel={`${i + 1}. ${s.label}${past ? ' ✓' : ''}`} accessibilityState={{ checked: past }} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: past ? 2.5 : 1.5, borderStyle: past || now ? 'solid' : 'dashed', borderColor: ink, alignItems: 'center', justifyContent: 'center', padding: 6, transform: [{ rotate: past ? `${sides[i % 7]}deg` : '0deg' }] }}>
      {past && <Ionicons name="checkmark" size={17} color={ink} />}<T k="fine" b c={ink} numberOfLines={3} style={{ textAlign: 'center', lineHeight: 18 }}>{s.label}</T>{!!s.note && <T k="fine" c={l.soft} numberOfLines={1}>{s.note}</T>}
    </View>); });
  if (few) return <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 8 }}>{all}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 8, gap: 12 }} contentOffset={{ x: Math.max(0, (done - 1) * 104), y: 0 }}>{all}</ScrollView>;
}

/** A poster on the wall. The photo carries the name, the leaf of the calendar says when. */
export function Poster({ src, name, small, line, date, height = 300, onPress, label, live }: { src?: string; name: string; small?: string; line?: string; date?: string; height?: number; /** Nowhere to go: the poster is only looked at. */ onPress?: () => void; label: string; live?: string }) {
  return (
    <Pressable disabled={!onPress} accessible accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={[label, live, small, line].filter(Boolean).join(', ')} onPress={() => { feel(); onPress?.(); }} style={({ pressed }) => ({ minHeight: height, borderRadius: 14, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: FIXED.steel[2], transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      {src ? <Image source={{ uri: src }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" transition={200} /> : null}
      <LinearGradient colors={[FIXED.veil, FIXED.veil, FIXED.shade, FIXED.deep]} locations={[0, 0.35, 0.58, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ position: 'absolute', left: 14, right: 14, top: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>{date ? <Leaf date={date} small /> : <View />}{!!live && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 3, backgroundColor: FIXED.live }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: FIXED.white }} /><T k="fine" b c={FIXED.white}>{live}</T></View>}</View>
      <View style={{ padding: 16, paddingTop: 90, gap: 1 }}>{!!small && <T k="fine" b c={FIXED.onDark}>{small}</T>}<T k="h2" part c={FIXED.white} numberOfLines={3}>{name}</T>{!!line && <T c={FIXED.onDark} numberOfLines={2}>{line}</T>}</View>
    </Pressable>
  );
}

/** One line of a list: a photo or a leaf, what it is, and what stands at its end. */
export function Line({ src, date, icon, title, line, more, end, onPress, label, top = true }: { src?: string; date?: string; icon?: Icon; title: string; line?: string; more?: ReactNode; end?: ReactNode; onPress?: () => void; label?: string; top?: boolean }) {
  const l = useLook();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: top ? 1 : 0, borderColor: l.rule }}>
      <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label ?? [title, line].filter(Boolean).join(', ')} onPress={() => { feel(); onPress?.(); }} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, minHeight: 64, opacity: pressed ? 0.6 : 1 })}>
        {src ? <Image source={{ uri: src }} style={{ width: 58, height: 66, borderRadius: 3, backgroundColor: l.hollow }} contentFit="cover" contentPosition="top" transition={160} /> : date ? <Leaf date={date} small /> : icon ? <Ionicons name={icon} size={24} color={l.navy} /> : null}
        <View style={{ flex: 1, gap: 1 }}><T b numberOfLines={2} style={{ fontSize: 18 }}>{title}</T>{!!line && <T c={l.soft} numberOfLines={2}>{line}</T>}{more}</View>
      </Pressable>
      {end}
    </View>
  );
}

/** The name of a main room, and what stands beside it. */
export function RoomHead({ title, line, children }: { title: string; line?: string; children?: ReactNode }) {
  const l = useLook(), safe = useSafeAreaInsets();
  return <View style={{ paddingTop: safe.top + 14, paddingHorizontal: 20, gap: 4 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><View style={{ flex: 1 }}><Pen text={title} /></View>{children}</View>{!!line && <T c={l.soft}>{line}</T>}</View>;
}

/** "Saturday 14 February, 16:00" in the words of the person. */
export function useWhen() {
  const language = useLanguage((s) => s.language);
  return (d?: string | null, time?: string, long = false) => [d ? capital(dayOf(d.slice(0, 10)).toLocaleDateString(localeOf(language), { weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short' })) : '', (time ?? '').slice(0, 5)].filter(Boolean).join(', ');
}
