/** The cash book: what the wallet, the payments and the transactions share. A line says the day, what for, and the sum. */
import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/store/language';
import { Btn, feel, T, useLook } from '../kit';
import { localeOf } from '../locale';
import { capital, dayOf } from '../things';

export type Tone = 'good' | 'wait' | 'bad' | 'plain';
/** Money that came in has a plus, money that went out a minus, as on a bank statement. */
export const signed = (direction: 'in' | 'out', sum: string) => `${direction === 'in' ? '+' : '−'} ${sum}`;

/** "Tue 3 Dec". Nothing when nobody knows the day. */
export function useShortDay() {
  const loc = localeOf(useLanguage((s) => s.language));
  return (d?: string, long = false) => { const at = d ? dayOf(d) : null; return at && !Number.isNaN(at.getTime()) ? capital(at.toLocaleDateString(loc, long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', ...(at.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })) : ''; };
}

export function Entry({ day, name, what, sum, state, tone = 'plain', deed, onDeed, busy, onPress, top = true }: { day: string; name: string; what?: string; sum?: string; state?: string; tone?: Tone; deed?: string; onDeed?: () => void; busy?: boolean; onPress?: () => void; top?: boolean }) {
  const l = useLook(), ink = tone === 'good' ? l.good : tone === 'wait' ? l.wait : tone === 'bad' ? l.red : l.soft;
  return (
    <View style={{ borderTopWidth: top ? 1 : 0, borderColor: l.rule, paddingVertical: 13, gap: 8 }}>
      <Pressable disabled={!onPress} accessible accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={[day, name, what, sum, state].filter(Boolean).join(', ')} onPress={() => { feel(); onPress?.(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'flex-start', gap: 14, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flex: 1, gap: 1 }}><T b style={{ fontSize: 18 }} numberOfLines={3}>{name}</T><T c={l.soft}>{[day, what].filter(Boolean).join(' · ')}</T></View>
        <View style={{ alignItems: 'flex-end', maxWidth: '48%', gap: 1 }}>{!!sum && <T b style={{ fontSize: 18, fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit>{sum}</T>}{!!state && <T b={tone !== 'plain'} c={ink}>{state}</T>}</View>
        {onPress && <Ionicons name="chevron-forward" size={18} color={l.mute} style={{ marginTop: 4 }} />}
      </Pressable>
      {!!deed && <Btn title={deed} tone={tone === 'bad' ? 'line' : 'pink'} small busy={busy} onPress={onDeed} />}
    </View>
  );
}

/** Figures beside each other, each with its name. Never a card around each. */
export function Figures({ list }: { list: ([string, string] | false | undefined)[] }) {
  const l = useLook(), all = list.filter(Boolean) as [string, string][];
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 14 }}>{all.map(([name, v]) => <View key={name} accessible accessibilityLabel={`${name}: ${v}`} style={{ flexGrow: 1, flexBasis: 130 }}><T c={l.soft}>{name}</T><T b numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] }}>{v}</T></View>)}</View>;
}

/** Something to be read before the sums are believed. */
export function Heed({ children }: { children: ReactNode }) {
  const l = useLook();
  return <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: l.wait }}><Ionicons name="alert-circle-outline" size={23} color={l.wait} /><View style={{ flex: 1 }}>{typeof children === 'string' ? <T>{children}</T> : children}</View></View>;
}
