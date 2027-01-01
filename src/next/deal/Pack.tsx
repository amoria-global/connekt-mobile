/** A package as a card of metal, and the way to ask for one of one's own. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { askForOwnPackage, type PhotographerPackage } from '@/features/photographers/api';
import { useLanguage } from '@/store/language';
import { Btn, Field, feel, FIXED, Round, T, useLook } from '../kit';
import { metalOf, type Metal } from '../things';
import type { useBookingWords } from '../words/booking';
import { real } from './draft';

export type Words = ReturnType<typeof useBookingWords>;

/** The metal its name speaks of. Names that say nothing go from silver to diamond with the price. */
export const metalIn = (name: string, at: number, of: number): Metal => { const m = metalOf(name); return m !== 'steel' || of < 2 ? m : at === 0 ? 'silver' : at === of - 1 && of > 2 ? 'diamond' : 'gold'; };

/** The chosen one opens and shows everything in it. Without `radio` it is a button that leads on. */
export function Pack({ p, metal = metalOf(p.name), on, c, onPress, button }: { p: PhotographerPackage; metal?: Metal; on?: boolean; c: Words; onPress: () => void; button?: boolean }) {
  const l = useLook(), list = p.features ?? [], see = on ? list : list.slice(0, 4), ink = metal === 'steel' ? FIXED.white : FIXED.metalInk;
  const facts = [p.durationHours ? c.hours(p.durationHours) : '', p.includedPhotos ? c.photos(p.includedPhotos) : '', p.includedVideos ? c.videos(p.includedVideos) : '', p.hasLiveStream ? c.live : '', p.deliveryDays ? c.ready(p.deliveryDays) : ''].filter(Boolean).join(' · ');
  return (
    <Pressable accessibilityRole={button ? 'button' : 'radio'} accessibilityState={button ? undefined : { checked: !!on }} accessibilityLabel={[p.name, p.price ? real(p.price, p.currency) : '', facts].filter(Boolean).join(', ')} onPress={onPress} style={({ pressed }) => ({ borderRadius: 16, padding: on ? 3 : 0, backgroundColor: on ? l.pink : undefined, transform: [{ scale: pressed ? 0.985 : 1 }], boxShadow: '0 10px 20px -12px rgba(0,0,0,0.55)' })}>
      <LinearGradient colors={[...FIXED[metal]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.8 }} style={{ borderRadius: on ? 13 : 16, paddingHorizontal: 18, paddingVertical: 15, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}><T k="h3" part c={ink} style={{ flex: 1 }}>{p.name}</T>{!!p.price && <T k="h3" part c={ink}>{real(p.price, p.currency)}</T>}{on && <Ionicons name="checkmark-circle" size={24} color={ink} />}</View>
        {!!facts && <T c={ink}>{facts}</T>}
        {see.length > 0 && <View style={{ gap: 4 }}>{see.map((f, i) => <View key={i} style={{ flexDirection: 'row', gap: 8 }}><Ionicons name={f.included ? 'checkmark' : 'close'} size={18} color={ink} /><T c={ink} style={{ flex: 1, textDecorationLine: f.included ? 'none' : 'line-through' }}>{f.name}</T></View>)}{!on && list.length > 4 && <T c={ink}>{c.andMore(list.length - 4)}</T>}</View>}
      </LinearGradient>
    </Pressable>
  );
}

const OWN = {
  en: { asked: 'Your question is on its way. The answer comes to your messages.', open: 'Open the talk', price: 'Say what you can pay.' },
  fr: { asked: 'Votre question est partie. La réponse arrive dans vos messages.', open: 'Ouvrir la discussion', price: 'Dites ce que vous pouvez payer.' },
  es: { asked: 'Tu pregunta va en camino. La respuesta llega a tus mensajes.', open: 'Abrir la conversación', price: 'Di cuánto puedes pagar.' },
};
/** None of the packages fits: say what you need and what you can pay, and the talk goes on in the messages. */
export function Own({ id, cur = 'RWF', c, onTalk }: { id: string; cur?: string; c: Words; onTalk: () => void }) {
  const l = useLook(), m = OWN[useLanguage((s) => s.language)], [open, setOpen] = useState(false), [sum, setSum] = useState(''), [photos, setPhotos] = useState(50), [videos, setVideos] = useState(0), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState<string | null>(null), [sent, setSent] = useState(false);
  const ask = async () => {
    const n = Number(sum.replace(/\D/g, ''));
    if (!n) { setWrong(m.price); return; }
    setBusy(true); setWrong(null);
    try { await askForOwnPackage({ photographerId: id, proposedPrice: n, currencyCode: cur, photoCount: photos, videoCount: videos, notes: note.trim() || undefined }); setSent(true); feel('done'); } catch (e) { setWrong((e as { message?: string }).message || c.lost); } finally { setBusy(false); }
  };
  return (
    <View style={{ borderTopWidth: 1, borderColor: l.rule, paddingTop: 6 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => { feel(); setOpen(!open); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, opacity: pressed ? 0.6 : 1 })}><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{c.own}</T><T c={l.soft}>{c.ownLine}</T></View><Ionicons name={open ? 'remove' : 'add'} size={26} color={l.navy} /></Pressable>
      {open && (sent ? <View style={{ gap: 12, paddingTop: 8 }}><T accessibilityRole="alert">{m.asked}</T><Btn title={m.open} tone="navy" onPress={onTalk} /></View> : (
        <View style={{ gap: 14, paddingTop: 10 }}>
          <Field label={c.ownBudget(cur)} hint="250,000" value={sum} onChange={(v) => { const x = Number(v.replace(/\D/g, '')); setSum(x ? x.toLocaleString('en-US') : ''); }} keyboardType="number-pad" wrong={wrong ?? undefined} />
          <Count name={c.photosWord} value={photos} by={10} onChange={setPhotos} c={c} /><Count name={c.videosWord} value={videos} by={1} onChange={setVideos} c={c} />
          <Field label={c.ownNotes} hint={c.ownHint} value={note} onChange={setNote} multiline maxLength={1000} />
          <Btn title={busy ? c.sending : c.ownGo} tone="navy" wide busy={busy} onPress={() => void ask()} />
        </View>
      ))}
    </View>
  );
}

export function Count({ name, value, by = 1, min = 0, max = 99999, onChange, c }: { name: string; value: number; by?: number; min?: number; max?: number; onChange: (v: number) => void; c: Pick<Words, 'less' | 'more'> }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T b style={{ flex: 1 }}>{name}</T><Round icon="remove" label={c.less(name)} onPress={() => onChange(Math.max(min, value - by))} /><T k="h3" accessibilityRole="none" accessibilityLiveRegion="polite" style={{ minWidth: 46, textAlign: 'center' }}>{value}</T><Round icon="add" label={c.more(name)} onPress={() => onChange(Math.min(max, value + by))} /></View>;
}
