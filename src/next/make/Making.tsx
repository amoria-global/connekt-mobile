/**
 * Where something is made or changed: an event, an album, a book, a package. The thing itself hangs at the top and grows with every answer;
 * under it stands one question at a time. What is missing is said in its own place, and nothing written is lost without asking.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip } from '../bridge';
import { Clock } from '../Clock';
import { Ask as Sure, feel, FIXED, Pen, Round, T, useLook, type Icon } from '../kit';
import { Leaf } from '../things';
import { useMakeWords } from '../words/make';

type Spots = { current: Map<string, { y: number; bad: boolean }> };
const Places = createContext<Spots | null>(null);

type Props = {
  /** What is made, in two or three words. */ label: string;
  /** The thing itself, across the whole width. `top` is the height of the clock of the phone. */ thing: (top: number) => ReactNode;
  steps: string[]; step: number; onStep: (n: number) => void;
  /** Something that exists already: every step can be opened. */ open?: boolean; /** Steps where something is missing, from 1. */ wrong?: number[];
  title: string; line?: string; onClose: () => void; busy?: boolean; /** Something was written that would be lost. */ dirty?: boolean;
  error?: string | null; /** Goes up when something is missing: the first of it comes into sight. */ nudge?: number; foot: ReactNode; children: ReactNode;
};

export default function Making({ label, thing, steps, step, onStep, open, wrong = [], title, line, onClose, busy, dirty, error, nudge = 0, foot, children }: Props) {
  const w = useMakeWords(), l = useLook(), safe = useSafeAreaInsets(), room = useRef<ScrollView>(null), spots = useRef<Spots['current']>(new Map()), body = useRef(0), [leaving, setLeaving] = useState(false), top = Platform.OS === 'ios' ? 12 : safe.top;
  const leave = () => { if (busy) return; if (dirty) setLeaving(true); else onClose(); }, back = () => { if (!busy) onStep(step - 1); };
  const pressed = useRef<() => boolean>(() => false);
  useEffect(() => { pressed.current = () => { if (!open && step > 1) back(); else leave(); return true; }; });
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => pressed.current()); return () => s.remove(); }, []);
  useEffect(() => { room.current?.scrollTo({ y: 0, animated: false }); }, [step]);
  useEffect(() => {
    if (!nudge) return;
    const t = setTimeout(() => { const first = [...spots.current.values()].filter((x) => x.bad).sort((a, b) => a.y - b.y)[0]; if (first) room.current?.scrollTo({ y: Math.max(0, body.current + first.y - 16), animated: true }); }, 90);
    return () => clearTimeout(t);
  }, [nudge]);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: l.page }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !dirty && !busy }} />
      <ScrollView ref={room} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
        <View>
          {thing(top)}
          <View style={{ position: 'absolute', left: 8, right: 8, top, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {!open && step > 1 ? <Round dark icon="chevron-back" label={w.back} onPress={back} /> : <View style={{ width: 46 }} />}
            <View accessible accessibilityRole="text" accessibilityLabel={open ? label : w.at(step, steps.length, steps[step - 1])} style={{ flex: 1, alignItems: 'center' }}>{steps.length > 1 && !open && <View style={{ paddingHorizontal: 13, paddingVertical: 4, borderRadius: 16, backgroundColor: FIXED.glass }}><T b c={FIXED.white}>{`${step} / ${steps.length}  ${steps[step - 1]}`}</T></View>}</View>
            <Round dark icon="close" label={w.close} onPress={leave} />
          </View>
        </View>
        {open && steps.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={w.parts} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 16 }}>{steps.map((s, i) => <Chip key={s} label={wrong.includes(i + 1) ? `${s} !` : s} selected={i + 1 === step} onPress={() => onStep(i + 1)} />)}</ScrollView>}
        <Places.Provider value={spots}>
          <View key={step} onLayout={(e) => { body.current = e.nativeEvent.layout.y; }} style={{ paddingHorizontal: 20, paddingTop: 22, gap: 24 }}>
            <View style={{ gap: 4 }}><Pen text={title} />{!!line && <T c={l.soft}>{line}</T>}</View>
            {children}
          </View>
        </Places.Provider>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: safe.bottom + 12, gap: 10, borderTopWidth: 1, borderColor: l.rule, backgroundColor: l.page }}>{!!error && <T accessibilityRole="alert" c={l.red}>{error}</T>}{foot}</View>
      <Sure open={leaving} title={w.leave} line={w.leaveLine} yes={w.leaveYes} no={w.stay} onYes={() => { setLeaving(false); onClose(); }} onClose={() => setLeaving(false)} />
    </KeyboardAvoidingView>
  );
}

/** A question inside the question, with what is wrong right under it. A single `Field` brings its own name, so `name` stays empty there. */
export function Ask({ id, name, free, hint, wrong, children }: { id: string; name?: string; free?: boolean; hint?: string; wrong?: string | null; children: ReactNode }) {
  const w = useMakeWords(), l = useLook(), spots = useContext(Places), y = useRef(0);
  useEffect(() => { spots?.current.set(id, { y: y.current, bad: !!wrong }); return () => { spots?.current.delete(id); }; }, [id, spots, wrong]);
  return (
    <View onLayout={(e) => { y.current = e.nativeEvent.layout.y; spots?.current.set(id, { y: y.current, bad: !!wrong }); }} style={{ gap: 10 }}>
      {!!name && <T k="label">{name}{free ? <T k="fine">{`  ${w.free}`}</T> : null}</T>}
      {children}
      {name && wrong ? <T k="fine" c={l.red} accessibilityRole="alert">{wrong}</T> : !!hint && <T k="fine">{hint}</T>}
    </View>
  );
}

/** One of a few answers, each with a word of explanation. */
export function Few<V extends string>({ label, value, options, onPick, disabled }: { label: string; value: V | null; options: { value: V; label: string; note?: string; icon?: Icon }[]; onPick: (v: V) => void; disabled?: boolean }) {
  const l = useLook();
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 10 }}>{options.map((o) => { const on = o.value === value; return (
    <Pressable key={o.value} disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !!disabled }} accessibilityLabel={[o.label, o.note].filter(Boolean).join('. ')} onPress={() => { feel(); onPick(o.value); }} style={({ pressed }) => ({ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: l.card, borderWidth: on ? 2 : 1, borderColor: on ? l.pink : l.edge, opacity: disabled ? 0.55 : pressed ? 0.8 : 1 })}>
      {o.icon && <Ionicons name={o.icon} size={26} color={on ? l.pinkInk : l.navy} />}<View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{o.label}</T>{!!o.note && <T c={l.soft}>{o.note}</T>}</View>{on && <Ionicons name="checkmark-circle" size={24} color={l.pinkInk} />}
    </Pressable>); })}</View>;
}

/** Short words to choose from. They stand beside each other and take a new line when there are many. */
export const Row = ({ label, children }: { label?: string; children: ReactNode }) => <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

const OTHER = { en: 'Another time', fr: 'Une autre heure', es: 'Otra hora' };
/** The hours people often choose, and a clock for every other one. */
export function Hours({ value, hours, onPick, language, first = '10:00' }: { value: string; hours: readonly string[]; onPick: (t: string) => void; language: 'en' | 'fr' | 'es'; first?: string }) {
  const [open, setOpen] = useState(false), odd = !!value && !hours.includes(value);
  return <View style={{ gap: 12 }}><Row>{hours.map((h) => <Chip key={h} label={h} selected={value === h} onPress={() => { setOpen(false); onPick(h); }} />)}<Chip label={odd ? value : OTHER[language]} accessibilityLabel={`${OTHER[language]}${odd ? `, ${value}` : ''}`} selected={odd || open} onPress={() => { if (!value) onPick(first); setOpen(!open); }} /></Row>{open && <Clock value={value || first} onChange={onPick} />}</View>;
}

/** The poster of an event: what is not known yet is simply not there. Without a picture it is a place to lay one down. */
export function Wall({ top, src, title, day, line, empty, other, note, onPick, disabled, wrong }: { top: number; src?: string | null; title?: string; day?: string; line?: string; empty: string; other: string; note?: string; onPick?: () => void; disabled?: boolean; wrong?: string | null }) {
  const l = useLook(), { width } = useWindowDimensions(), h = top + Math.min(330, width * 0.72), fill = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const;
  return (
    <Pressable disabled={disabled || !onPick} accessibilityRole={onPick ? 'button' : 'image'} accessibilityLabel={src ? other : empty} onPress={() => { feel(); onPick?.(); }} style={({ pressed }) => ({ height: h, justifyContent: src ? 'flex-end' : 'center', backgroundColor: src ? FIXED.steel[2] : l.hollow, opacity: pressed ? 0.9 : 1 })}>
      {src ? <><Image source={{ uri: src }} style={fill} contentFit="cover" contentPosition="top" transition={200} /><LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.veil, FIXED.deep]} locations={[0, 0.3, 0.45, 1]} style={fill} />
        <View style={{ paddingHorizontal: 20, paddingBottom: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>{!!day && <Leaf date={day} small />}<View style={{ flex: 1, gap: 1 }}>{!!title && <T k="h2" part c={FIXED.white} numberOfLines={2}>{title}</T>}{!!line && <T c={FIXED.onDark} numberOfLines={2}>{line}</T>}</View>{onPick && <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: FIXED.glass }}><Ionicons name="camera-outline" size={22} color={FIXED.white} /></View>}</View></>
        : <View style={{ alignItems: 'center', gap: 4, paddingHorizontal: 30, paddingTop: top + 18 }}><Ionicons name="image-outline" size={46} color={wrong ? l.red : l.navy} /><T b c={wrong ? l.red : l.ink} style={{ fontSize: 20, textAlign: 'center' }}>{empty}</T>{!!note && <T c={l.soft} style={{ textAlign: 'center' }}>{note}</T>}</View>}
    </Pressable>
  );
}

/** The one button at the bottom, with a word beside it. */
export const Foot = ({ say, children }: { say?: string; children: ReactNode }) => { const l = useLook(); return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ flex: 1 }}>{!!say && <T k="fine" c={l.soft} numberOfLines={2}>{say}</T>}</View>{children}</View>; };
