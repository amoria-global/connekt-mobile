/** The wall calendar: a month or a single week on paper. Days with something on them carry a dot; a chosen day is circled by hand. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dayKey, monthGrid, parseDayKey, shiftDays, shiftMonth, weekOf } from '@/features/photographer/schedule';
import { useLanguage } from '@/store/language';
import { usePhoneWords } from './words/phone';
import { feel, FIXED, Pen, T } from './kit';
import { capital } from './things';
import { localeOf } from './locale';

const NAV = { en: ['Before', 'After', 'events', 'Closed', 'Taken'], fr: ['Avant', 'Après', 'événements', 'Fermé', 'Pris'], es: ['Antes', 'Después', 'eventos', 'Cerrado', 'Ocupado'] };

export default function Calendar({ marks, value, onChange, shut, start, from, taken, onMonth, one }: { /** How many things there are on a day. */ marks: Map<string, number>; value: string | null; onChange: (day: string | null) => void; /** Days that are closed for work. */ shut?: Set<string>; start?: string; /** Days before this one are over and cannot be chosen. */ from?: string; /** Days that cannot be chosen because somebody has them already. */ taken?: Set<string>; /** The month that is open, as YYYY-MM. */ onMonth?: (month: string) => void; /** Only the month, without the choice of a week. */ one?: boolean }) {
  const language = useLanguage((s) => s.language), w = usePhoneWords(), n = NAV[language], today = dayKey(new Date()), [at, setAt] = useState(value ?? start ?? today), [week, setWeek] = useState(false);
  const days = useMemo(() => (week ? weekOf(at) : monthGrid(at).flat()), [at, week]), month = at.slice(0, 7), names = useMemo(() => weekOf(today).map((d) => capital(parseDayKey(d).toLocaleDateString(localeOf(language), { weekday: 'short' }).replace('.', ''))), [today, language]);
  const title = capital(parseDayKey(at).toLocaleDateString(localeOf(language), { month: 'long', year: 'numeric' })), turn = (by: number) => { feel(); const to = week ? shiftDays(at, by * 7) : shiftMonth(at, by); setAt(to); onMonth?.(to.slice(0, 7)); };
  const arrow = (by: number) => <Pressable disabled={by < 0 && !!from && !week && month <= from.slice(0, 7)} accessibilityRole="button" accessibilityLabel={n[by < 0 ? 0 : 1]} onPress={() => turn(by)} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={by < 0 ? 'chevron-back' : 'chevron-forward'} size={24} color={FIXED.paperInk} /></Pressable>;
  return (
    <View style={{ borderRadius: 4, backgroundColor: FIXED.paper, paddingBottom: 12, boxShadow: '0 16px 30px -16px rgba(0,0,0,0.6)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingHorizontal: 4 }}>{arrow(-1)}<View accessibilityLiveRegion="polite" style={{ flex: 1, alignItems: 'center' }}><Pen text={title} k="h3" plain={FIXED.paperInk} center /></View>{arrow(1)}</View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', paddingHorizontal: 8 }}>{names.map((d, i) => <View key={i} style={{ flex: 1, alignItems: 'center' }}><T k="fine" c={FIXED.paperSoft}>{d}</T></View>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8 }}>
        {days.map((d) => { const out = !week && !d.startsWith(month), on = d === value, c = marks.get(d) ?? 0, closed = shut?.has(d), now = d === today, no = !!taken?.has(d), off = no || (!!from && d < from); return (
          <Pressable key={d} disabled={off} accessibilityRole="button" accessibilityState={{ selected: on, disabled: off }} accessibilityLabel={[capital(parseDayKey(d).toLocaleDateString(localeOf(language), { weekday: 'long', day: 'numeric', month: 'long' })), c ? `${c} ${n[2]}` : '', closed ? n[3] : '', no ? n[4] : ''].filter(Boolean).join(', ')} onPress={() => { feel(); onChange(on ? null : d); if (out) setAt(d); }} style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.42 : 1 }}>
            <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 2.5 : 0, borderColor: FIXED.live, backgroundColor: now ? FIXED.steel[2] : closed ? FIXED.hole : undefined }}><T b={!out} c={now ? FIXED.white : out ? FIXED.paperSoft : FIXED.paperInk} style={{ fontSize: 17, lineHeight: 20, textDecorationLine: closed || no ? 'line-through' : 'none' }}>{Number(d.slice(8))}</T></View>
            {c > 0 && <View style={{ position: 'absolute', bottom: 2, flexDirection: 'row', gap: 2 }}>{Array.from({ length: Math.min(3, c) }, (_, i) => <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: FIXED.live }} />)}</View>}
          </Pressable>); })}
      </View>
      {!one && <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 22 }}>{([false, true] as const).map((x) => <Pressable key={String(x)} accessibilityRole="radio" accessibilityState={{ checked: week === x }} onPress={() => { feel(); setWeek(x); }} style={{ minHeight: 44, justifyContent: 'center' }}><T b c={week === x ? FIXED.paperInk : FIXED.paperSoft} style={{ textDecorationLine: week === x ? 'underline' : 'none' }}>{x ? w.views.week : w.views.month}</T></Pressable>)}</View>}
    </View>
  );
}
