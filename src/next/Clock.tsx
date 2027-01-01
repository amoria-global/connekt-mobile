/** Setting a time, as on an alarm clock: the hour and the minutes each turn up and down under the thumb. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/store/language';
import { Btn, F, feel, FIXED, Sheet } from './kit';

const W = { en: ['hour', 'minutes', 'later', 'earlier', 'Take this time', 'No time', 'Close'], fr: ['heure', 'minutes', 'plus tard', 'plus tôt', 'Prendre cette heure', 'Sans heure', 'Fermer'], es: ['hora', 'minutos', 'más tarde', 'más temprano', 'Tomar esta hora', 'Sin hora', 'Cerrar'] };
const two = (n: number) => String(n).padStart(2, '0');
/** `HH:MM` turned by some minutes, around the clock. */
export const turnTime = (t: string, by: number) => { const [h, m] = t.split(':').map(Number), x = (((h * 60 + m + by) % 1440) + 1440) % 1440; return `${two(Math.floor(x / 60))}:${two(x % 60)}`; };

export function Clock({ value, onChange, step = 15 }: { value: string; onChange: (t: string) => void; step?: number }) {
  const w = W[useLanguage((s) => s.language)], [h, m] = value.split(':');
  const wheel = (digits: string, by: number, name: string) => {
    const key = (dir: 1 | -1) => <Pressable accessible={false} importantForAccessibility="no" hitSlop={4} onPress={() => { feel(); onChange(turnTime(value, dir * by)); }} style={({ pressed }) => ({ width: 84, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}><Ionicons name={dir > 0 ? 'chevron-up' : 'chevron-down'} size={28} color={FIXED.paperInk} /></Pressable>;
    return (
      <View accessible accessibilityRole="adjustable" accessibilityLabel={name} accessibilityValue={{ text: digits }} accessibilityActions={[{ name: 'increment', label: w[2] }, { name: 'decrement', label: w[3] }]} onAccessibilityAction={(e) => onChange(turnTime(value, e.nativeEvent.actionName === 'increment' ? by : -by))} style={{ alignItems: 'center' }}>
        {key(1)}<Text maxFontSizeMultiplier={1.6} style={{ fontFamily: F.bold, fontSize: 58, lineHeight: 66, color: FIXED.paperInk, fontVariant: ['tabular-nums'] }}>{digits}</Text>{key(-1)}
      </View>
    );
  };
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 4, backgroundColor: FIXED.paper, boxShadow: '0 16px 30px -16px rgba(0,0,0,0.6)' }}>{wheel(h, 60, w[0])}<Text accessible={false} style={{ fontFamily: F.bold, fontSize: 50, lineHeight: 58, color: FIXED.paperSoft }}>:</Text>{wheel(m, step, w[1])}</View>;
}

/** The same clock in a sheet of its own. It begins at `start` when nothing is set yet. */
export function ClockSheet({ open, title, value, start = '15:00', none, onPick, onClose }: { open: boolean; title: string; value: string; start?: string; /** The time may also be left open. */ none?: boolean; onPick: (t: string) => void; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title={title} closeLabel={W[useLanguage((s) => s.language)][6]} fit>{open ? <Inner value={value || start} none={none} onPick={onPick} onClose={onClose} /> : null}</Sheet>;
}
function Inner({ value, none, onPick, onClose }: { value: string; none?: boolean; onPick: (t: string) => void; onClose: () => void }) {
  const w = W[useLanguage((s) => s.language)], [t, setT] = useState(value.slice(0, 5));
  return <View style={{ paddingHorizontal: 20, paddingBottom: 18, gap: 16 }}><Clock value={t} onChange={setT} /><Btn title={w[4]} wide onPress={() => { onPick(t); onClose(); }} />{none && <Btn title={w[5]} tone="text" style={{ alignSelf: 'center' }} onPress={() => { onPick(''); onClose(); }} />}</View>;
}
