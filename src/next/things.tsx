/**
 * Things one could hold: a leaf of the calendar, a strip of film, a card of metal, a pile of prints. Drawn once, after the dashboards
 * (app/look/kit.css, metal.css), and used by every room that needs them.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Line } from 'react-native-svg';
import { useLanguage } from '@/store/language';
import { Btn, feel, FIXED, T, useLook, type Icon } from './kit';
import { localeOf } from './locale';

/** A day said in the language of the app. Dates without an hour are that day everywhere in the world. */
export const dayOf = (s: string) => new Date(s.length === 10 ? `${s}T12:00` : s);
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A leaf torn from a wall calendar. */
export function Leaf({ date, small }: { date: string; small?: boolean }) {
  const language = useLanguage((s) => s.language), d = dayOf(date), say = (o: Intl.DateTimeFormatOptions) => capital(d.toLocaleDateString(localeOf(language), o));
  return (
    <View accessible accessibilityLabel={say({ weekday: 'long', day: 'numeric', month: 'long' })} style={{ minWidth: small ? 46 : 76, paddingHorizontal: small ? 7 : 10, paddingVertical: small ? 5 : 8, alignItems: 'center', borderRadius: 3, backgroundColor: FIXED.paper }}>
      {!small && <T k="fine" c={FIXED.paperSoft}>{say({ weekday: 'long' })}</T>}
      <T b c={FIXED.paperInk} style={{ fontSize: small ? 22 : 38, lineHeight: small ? 24 : 42 }}>{d.getDate()}</T>
      <T k="fine" b={small} c={small ? FIXED.paperInk : FIXED.paperSoft}>{say({ month: small ? 'short' : 'long' })}</T>
    </View>
  );
}

/** How much of something is left or done. A ring, never a bar. */
export function Ring({ part, size = 64, thick = 7, color, back, children }: { part: number; size?: number; thick?: number; color?: string; back?: string; children?: ReactNode }) {
  const l = useLook(), r = (size - thick) / 2, round = 2 * Math.PI * r, p = Math.max(0, Math.min(1, part));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}><Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={back ?? l.hollow} strokeWidth={thick} />{p > 0 && <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color ?? l.pink} strokeWidth={thick} strokeLinecap="round" strokeDasharray={`${round * p} ${round}`} />}</Svg>
      {children}
    </View>
  );
}

const W = {
  en: { left: 'left to answer', late: 'Too late to answer', h: 'h', m: 'min', s: 's', today: 'Today' },
  fr: { left: 'pour répondre', late: 'Trop tard pour répondre', h: 'h', m: 'min', s: 's', today: 'Aujourd’hui' },
  es: { left: 'para responder', late: 'Ya es tarde para responder', h: 'h', m: 'min', s: 's', today: 'Hoy' },
};
export const THING_WORDS = W;
const useW = () => W[useLanguage((s) => s.language) as keyof typeof W] ?? W.en;
/** "2 h 05 min", "41 min 55 s": hours hide the seconds, they would only make somebody nervous. */
export const spell = (ms: number, w: (typeof W)['en']) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), two = (n: number) => String(n).padStart(2, '0'); return h ? `${h} ${w.h} ${two(m)} ${w.m}` : m ? `${m} ${w.m} ${two(s % 60)} ${w.s}` : `${s} ${w.s}`; };

/** The time that is left to answer, counted by the clock of the server when its time is known. */
export function Countdown({ until, of, ahead = 0, onOver }: { until: string; /** The whole time in milliseconds, for the ring. */ of: number; /** How far the server's clock is ahead of this phone. */ ahead?: number; onOver?: () => void }) {
  const w = useW(), [now, setNow] = useState(() => Date.now() + ahead), left = new Date(until).getTime() - now, over = left <= 0;
  useEffect(() => {
    if (over) { onOver?.(); return undefined; }
    const t = setInterval(() => setNow(Date.now() + ahead), 1000);
    return () => clearInterval(t);
  }, [over, ahead, onOver]);
  return (
    <View accessible accessibilityLabel={over ? w.late : `${spell(left, w)} ${w.left}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Ring part={left / of} size={40} thick={6} color={left < 3_600_000 ? FIXED.live : FIXED.steel[2]} back={FIXED.hole} />
      <View style={{ flex: 1 }}>{over ? <T b c={FIXED.live}>{w.late}</T> : <><T b c={FIXED.paperInk} style={{ fontSize: 20, lineHeight: 23, fontVariant: ['tabular-nums'] }}>{spell(left, w)}</T><T k="fine" c={FIXED.paperSoft}>{w.left}</T></>}</View>
    </View>
  );
}

/** A request on paper: when, what, and one clear answer. */
export function Request({ date, title, lines, clock, yes, no, onYes, onNo, onPress }: { date: string; title: string; lines: string[]; clock?: ReactNode; yes: string; no: string; onYes: () => void; onNo: () => void; onPress?: () => void }) {
  return (
    <View style={{ padding: 14, gap: 14, borderRadius: 4, backgroundColor: FIXED.paper, boxShadow: '0 14px 30px -14px rgba(0,0,0,0.6)' }}>
      <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={{ flexDirection: 'row', gap: 14 }}>
        <Leaf date={date} /><View style={{ width: 1, backgroundColor: FIXED.hole }} />
        <View style={{ flex: 1, gap: 2 }}><T k="h3" c={FIXED.paperInk}>{title}</T>{lines.map((x) => <T key={x} c={FIXED.paperSoft}>{x}</T>)}</View>
      </Pressable>
      {clock}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><View style={{ flexGrow: 1, flexBasis: 130 }}><Btn title={yes} wide onPress={onYes} /></View><Pressable accessibilityRole="button" onPress={() => { feel(); onNo(); }} style={{ flexGrow: 1, flexBasis: 130, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: FIXED.steel[2], alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 }}><T k="label" c={FIXED.steel[2]}>{no}</T></Pressable></View>
    </View>
  );
}

export type Metal = 'steel' | 'silver' | 'gold' | 'diamond';
/** The metal a package is made of, read from its name as on the website. */
export const metalOf = (name: string): Metal => { const n = name.toLowerCase(); return /diamond|platin|premium|vip/.test(n) ? 'diamond' : /gold|or\b/.test(n) ? 'gold' : /silver|basic|bronze|argent/.test(n) ? 'silver' : 'steel'; };
/** A card of polished metal. Steel holds money; silver, gold and diamond are earned. */
export function Card({ metal = 'steel', children }: { metal?: Metal; children: ReactNode }) {
  return (
    <View style={{ borderRadius: 18, overflow: 'hidden', boxShadow: '0 18px 34px -18px rgba(0,0,0,0.7)' }}>
      <LinearGradient colors={FIXED[metal]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.75 }} style={{ padding: 20, gap: 12 }}>
        <LinearGradient colors={[FIXED.line, FIXED.veil]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 1.5 }} />{children}
      </LinearGradient>
    </View>
  );
}
/** What something comes to, with its name above it. */
export function Sum({ name, value, big, c }: { name: string; value: string; big?: boolean; c?: string }) {
  return <View accessible accessibilityLabel={`${name}: ${value}`} style={{ gap: 1 }}><T k="fine" c={c}>{name}</T><T b c={c} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: big ? 32 : 21, lineHeight: big ? 37 : 25, fontVariant: ['tabular-nums'] }}>{value}</T></View>;
}

export type Shot = { date: string; title?: string; src?: string };
/** Days as frames of a film. A day without anything was never exposed. */
export function Film({ days, onPress }: { days: Shot[]; onPress?: (d: Shot) => void }) {
  const w = useW(), language = useLanguage((s) => s.language), { fontScale } = useWindowDimensions(), wide = Math.round(124 * Math.min(1.35, Math.max(1, fontScale || 1))), high = 142, today = new Date().toDateString();
  const holes = <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, height: 15, alignItems: 'center' }}>{Array.from({ length: days.length * 7 }, (_, i) => <View key={i} style={{ width: 9, height: 7, borderRadius: 2, backgroundColor: FIXED.frame }} />)}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
      <View style={{ backgroundColor: FIXED.celluloid, borderRadius: 3 }}>{holes}
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 6 }}>
          {days.map((x) => { const d = dayOf(x.date), now = d.toDateString() === today, name = now ? w.today : capital(d.toLocaleDateString(localeOf(language), { weekday: 'short' })); return (
            <Pressable key={x.date + (x.title ?? '')} disabled={!x.title || !onPress} accessibilityRole={x.title ? 'button' : undefined} accessibilityLabel={`${capital(d.toLocaleDateString(localeOf(language), { weekday: 'long', day: 'numeric', month: 'long' }))}${x.title ? `, ${x.title}` : ''}`} onPress={() => { feel(); onPress?.(x); }} style={{ width: wide, height: high, borderRadius: 2, overflow: 'hidden', backgroundColor: FIXED.frame }}>
              {x.src ? <Image source={{ uri: x.src }} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" contentPosition="top" transition={180} /> : !x.title && <Svg width={wide} height={high} style={{ position: 'absolute' }}><Line x1={wide * 0.12} y1={2} x2={wide * 0.94} y2={high - 2} stroke={FIXED.scratch} strokeWidth={1.2} /></Svg>}
              {x.src && <LinearGradient colors={[FIXED.deep, FIXED.veil, FIXED.veil, FIXED.deep]} locations={[0, 0.42, 0.5, 1]} style={{ position: 'absolute', width: '100%', height: '100%' }} />}
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, padding: 8 }}><T b c={now ? FIXED.amber : FIXED.onDark} style={{ fontSize: 24, lineHeight: 26 }}>{d.getDate()}</T><T k="fine" c={now ? FIXED.amber : FIXED.onDarkSoft}>{name}</T></View>
              {!!x.title && <T b c={FIXED.white} numberOfLines={2} style={{ position: 'absolute', left: 8, right: 8, bottom: 6, fontSize: 16, lineHeight: 18 }}>{x.title}</T>}
            </Pressable>); })}
        </View>{holes}
      </View>
    </ScrollView>
  );
}

/** An album: a pile of prints, the last one on top. */
export function Pile({ src, title, line, fresh, size, onPress, room = 0 }: { src: string[]; title: string; line: string; /** The word on the flag of something one has not seen yet. */ fresh?: string; size: number; onPress: () => void; /** Kept free beside the words, for the three dots. */ room?: number }) {
  const l = useLook(), w = size - 18, h = Math.round(w * 1.08), sheet = (turn: number, x: number, y: number) => ({ position: 'absolute' as const, left: 9 + x, top: 8 + y, width: w, height: h, borderRadius: 2, padding: 6, backgroundColor: FIXED.paper, transform: [{ rotate: `${turn}deg` }], boxShadow: '0 2px 9px rgba(0,0,0,0.4)' });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, line, fresh].filter(Boolean).join(', ')} onPress={() => { feel(); onPress(); }} style={({ pressed }) => ({ width: size, gap: 2, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ height: h + 20 }}>{[src[2] ?? src[0], src[1] ?? src[0], src[0]].map((u, i) => <View key={i} style={sheet([-5, 4, -0.8][i], [-4, 4, 0][i], [3, 1, 0][i])}><Image source={{ uri: u }} style={{ flex: 1 }} contentFit="cover" contentPosition="top" transition={180} /></View>)}
        {!!fresh && <View style={{ position: 'absolute', left: 0, top: 12, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: l.pink, transform: [{ rotate: '-7deg' }], borderRadius: 2 }}><T b c={FIXED.white}>{fresh}</T></View>}
      </View>
      <View style={{ paddingRight: room, gap: 2 }}><T b numberOfLines={2} style={{ fontSize: 18 }}>{title}</T><T k="fine">{line}</T></View>
    </Pressable>
  );
}

/** Something that waits for this person, with the one deed that settles it. */
export function Waiting({ src, icon, title, line, time, hot, deed, onPress }: { src?: string; icon?: Icon; title: string; line: string; /** How long it can wait. */ time?: string; /** Less than an hour. */ hot?: boolean; deed: string; onPress: () => void }) {
  const l = useLook();
  return (
    <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderColor: l.rule }}>
      {src ? <Image source={{ uri: src }} style={{ width: 58, height: 66, borderRadius: 3, borderWidth: 3, borderColor: FIXED.paper }} contentFit="cover" contentPosition="top" /> : <View style={{ width: 58, height: 66, borderRadius: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: l.hollow }}><Ionicons name={icon ?? 'time-outline'} size={25} color={l.navy} /></View>}
      <View style={{ flex: 1, gap: 2 }}><T b style={{ fontSize: 18 }}>{title}</T><T c={l.soft}>{line}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>{time ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="time-outline" size={17} color={hot ? l.red : l.wait} /><T b c={hot ? l.red : l.wait}>{time}</T></View> : <View />}<Btn title={deed} tone="navy" small onPress={onPress} /></View></View>
    </View>
  );
}
