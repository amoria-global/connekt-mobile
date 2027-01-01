/** Weave a gift: the basket grows round by round with the sum, as on the website. Creating the donation and waiting for the money stays in (public)/donate.tsx. */
import { memo, useEffect, useRef, useState, type ComponentProps } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { HELP_HREF } from '@/components/help/GlobalHelpButton';
import { MoneyInput } from '@/components/ui/MoneyInput';
import type { PaymentMethodPicker } from '@/features/payments/PaymentMethodPicker';
import { useSharedT } from '@/i18n/sharedStrings';
import { SISAL } from '@/theme/look';
import { named, useGo } from '../home/parts';
import { Btn, Choice, feel, Field, FIXED, Pen, Round, T, useLook } from '../kit';
import { Block } from '../page';
import { useBasketWords } from '../words/basket';
import { NumberField, Paid, Unsure, useTill, Waiting, Ways, Wrong } from './Till';

const ROUNDS = 19, saw = (x: number) => Math.abs((x % 1) - 0.5) * 2;
/** Which thread a stitch gets: `r` is its round from the foot, `a` how far around it is, 0 to 1. Family, education, food, disability. */
const AT: ((r: number, a: number) => number)[] = [
  (r, a) => { const d = (r - saw(a * 9) * 6 + 24) % 10; return d < 2 ? 1 : d >= 3 && d < 4.4 ? 2 : 0; },
  (r, a) => { const s = (Math.floor(a * 50) / 5) % 1, k = (r + 20) % 11, up = Math.floor(s * 5) * 2; return k < 1 ? 3 : k <= up + 0.5 && k > 1 ? (Math.floor(a * 10) % 2 ? 1 : 2) : 0; },
  (r, a) => { const k = (r + 21) % 9; if (k < 2) return 3; if (k >= 5 && k < 6) return 2; const w = Math.floor(a * 36 + (k > 5 ? 0.5 : 0)) % 2; return (k >= 3 && k < 5) || (k >= 6 && k < 8) ? (w ? 1 : 0) : 0; },
  (r, a) => { const u = saw(a * 8), v = Math.abs(((r + 23) % 14) - 7) / 7, d = u + v; return Math.abs(d - 1) < 0.13 ? 3 : d < 0.5 ? 1 : d > 1.55 ? 2 : 0; },
];
const LAY = 8.2, FLAT = 0.2, CX = 150, FOOT = 214, wide = (r: number) => 84 + 34 * Math.pow(r / ROUNDS, 0.8), high = (r: number) => FOOT - r * LAY;
/** One round of the coil as the eye sees it: the stitches of its front half, short and slanted, sorted by thread. */
const weave = (kind: number, r: number) => {
  const by: string[] = [], n = 62, R = wide(r), y = high(r);
  for (let i = 0; i < n; i++) { const t = (Math.PI * (i + 0.5)) / n, x = CX - Math.cos(t) * R, h = y + Math.sin(t) * R * FLAT, k = AT[kind](r, i / n / 2); by[k] = `${by[k] ?? ''}M${(x - 0.8).toFixed(1)} ${(h + 3.6).toFixed(1)}L${(x + 1.2).toFixed(1)} ${(h - 3.6).toFixed(1)}`; }
  return by;
};
const Coil = memo(function Coil({ kind, r }: { kind: number; r: number }) {
  const R = wide(r), y = high(r);
  return <><Path d={`M${CX - R} ${y}A${R} ${R * FLAT} 0 0 0 ${CX + R} ${y}`} stroke={FIXED.wood[0]} strokeWidth={LAY + 0.6} fill="none" />{weave(kind, r).map((d, k) => d && <Path key={k} d={d} stroke={SISAL[kind][k]} strokeWidth={Math.max(3.2, R / 24)} strokeLinecap="round" />)}</>;
});
/** The basket from its foot to as many rounds as the gift has woven. It weaves towards a new sum, it does not jump. */
export function Basket({ far, kind, lid, label }: { far: number; kind: number; lid?: boolean; label: string }) {
  const to = Math.round(far * ROUNDS), [at, setAt] = useState(to), calm = useReducedMotion();
  useEffect(() => { if (at === to) return undefined; const t = setTimeout(() => setAt(calm ? to : at + Math.sign(to - at)), calm ? 0 : 45); return () => clearTimeout(t); }, [at, to, calm]);
  const R = wide(at), y = high(at), cap = Array.from({ length: 15 }, (_, i) => i);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ alignItems: 'center' }}><Svg width={300} height={264} viewBox="0 -14 300 264">
      <Ellipse cx={CX} cy={FOOT + 20} rx={104} ry={15} fill={FIXED.shade} opacity={0.5} /><Ellipse cx={CX} cy={FOOT + 4} rx={84} ry={17} fill={FIXED.wood[1]} />
      {/* The inside of the far wall, seen over the edge. */}
      <Ellipse cx={CX} cy={y} rx={R} ry={R * FLAT} fill={FIXED.wood[2]} /><Path d={`M${CX - R} ${y}A${R} ${R * FLAT} 0 0 1 ${CX + R} ${y}`} stroke={SISAL[kind][0]} strokeWidth={5} fill="none" opacity={0.75} />
      {Array.from({ length: at + 1 }, (_, r) => <Coil key={r} kind={kind} r={r} />)}
      {lid && at >= ROUNDS - 1 && cap.map((i) => { const u = 1 - i / cap.length, w = (R + 9) * (0.52 * u + 0.48 * Math.pow(u, 2.5)) + 3, h = y - 4 - 58 * Math.pow(1 - u, 1.2); return <Path key={i} d={`M${CX - w} ${h}A${w} ${w * FLAT} 0 0 0 ${CX + w} ${h}`} stroke={i % 5 === 2 ? SISAL[kind][1] : SISAL[kind][0]} strokeWidth={6.4} strokeDasharray="4.6 0.7" fill="none" />; })}
    </Svg></View>
  );
}

export type GiveView = {
  event?: string | null; back: () => void; stage: 'form' | 'awaiting' | 'success' | 'unconfirmed'; raw: string; amount: number; setRaw: (v: string) => void; code: string; setCode: (v: string) => void; codes: { id: string; code: string; name: string }[]; offers: number[]; pick: (n: number) => void; say: (n: number) => string;
  cause: number; setCause: (n: number) => void; anon: boolean; setAnon: (on: boolean) => void; name: string; setName: (v: string) => void; mail: string; setMail: (v: string) => void; words: string; setWords: (v: string) => void;
  ways: ComponentProps<typeof PaymentMethodPicker>; card: boolean; country: string; phone: string; setPhone: (v: string) => void; numberOk: boolean; busy: boolean; bad: string | null; pay: () => void; home: () => void; ask: () => void;
};
export default function Give({ s }: { s: GiveView }) {
  const c = useBasketWords(), t = useTill(), l = useLook(), safe = useSafeAreaInsets(), go = useGo(), { tr } = useSharedT(), [who, setWho] = useState(false), [tried, setTried] = useState(false), [open, setOpen] = useState(-1), roll = useRef<ScrollView>(null);
  const low = (s.offers[0] || 1000) * 0.3, top = Math.max(s.offers[s.offers.length - 1] || 50000, low * 10), far = s.amount > 0 ? Math.min(1, Math.max(0.12, 0.14 + (0.86 * Math.log10(s.amount / low)) / Math.log10(top / low))) : 0;
  const form = s.stage === 'form', nameOk = s.name.trim().length > 1, mailOk = /\S+@\S+\.\S+/.test(s.mail), chosen = !!s.ways.selectedId;
  useEffect(() => { roll.current?.scrollTo({ y: 0, animated: false }); }, [who, s.stage]);
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <StatusBar style={l.dark ? 'light' : 'dark'} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView ref={roll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: safe.top + 66, paddingBottom: safe.bottom + 50, gap: 18 }}>
        {form && !who && <View style={{ gap: 8 }}><Pen text={s.event ? c.eventTitle : c.title} /><T style={{ fontSize: 18, lineHeight: 26 }}>{s.event ? c.eventLine(named(s.event)) : c.line}</T></View>}
        <Basket far={form ? far : 1} kind={s.event ? 0 : s.cause} lid={!form || who} label={c.basket(Math.round(far * ROUNDS))} />
        {form && !who && <>
          <MoneyInput label={c.much} value={s.raw} onChangeText={s.setRaw} currencyId={s.code} onCurrencyChange={s.setCode} currencies={s.codes} placeholder="0" showLimits={false} showQuickPick={false} wholeNumbersOnly keepAmountOnCurrencyChange={false} testID="donate-amount" />
          {s.offers.length > 0 && <Choice label={c.much} value={String(s.amount)} onChange={(v) => s.pick(Number(v))} options={s.offers.map((n) => [String(n), s.say(n)])} />}
          {!s.event && <View accessibilityRole="radiogroup" accessibilityLabel={c.what} style={{ paddingTop: 10 }}><T k="h3" style={{ paddingBottom: 8 }}>{c.what}</T>{c.causes.map((x, i) => <Pressable key={x.name} accessibilityRole="radio" accessibilityState={{ selected: s.cause === i }} accessibilityLabel={`${x.name}. ${x.line}`} onPress={() => { feel(); s.setCause(i); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, borderTopWidth: 1, borderColor: l.rule, paddingVertical: 8 }}><View style={{ width: 34, height: 34, borderRadius: 17, overflow: 'hidden', flexDirection: 'row' }}>{SISAL[i].slice(1).map((k) => <View key={k} style={{ flex: 1, backgroundColor: k }} />)}</View><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{x.name}</T><T c={l.soft}>{x.line}</T></View><Ionicons name={s.cause === i ? 'radio-button-on' : 'radio-button-off'} size={25} color={s.cause === i ? l.navy : l.mute} /></Pressable>)}</View>}
          {tried && s.amount <= 0 && <T c={l.red} accessibilityRole="alert">{c.miss.amount}</T>}<Btn wide title={s.amount > 0 ? c.on(s.say(s.amount)) : t.goOn('').replace(/[,\s]+$/, '')} onPress={() => { if (s.amount > 0) { setTried(false); setWho(true); } else setTried(true); }} /><T k="fine" c={l.soft} style={{ textAlign: 'center' }}>{c.once}</T>
          <Block title={c.facts}>{c.list.map((x, i) => <View key={x.q} style={{ borderTopWidth: 1, borderColor: l.rule }}><Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => { feel(); setOpen(open === i ? -1 : i); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingVertical: 8 }}><T b style={{ flex: 1, fontSize: 18 }}>{x.q}</T><Ionicons name={open === i ? 'remove' : 'add'} size={24} color={l.navy} /></Pressable>{open === i && <T style={{ paddingBottom: 16 }}>{x.a}</T>}</View>)}<View style={{ paddingTop: 14, gap: 8, borderTopWidth: 1, borderColor: l.rule }}><T b style={{ fontSize: 18 }}>{c.ask}</T><T>{c.askLine}</T><Btn tone="line" title={c.askGo} onPress={s.ask} /></View></Block>
        </>}
        {form && who && <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}><T b style={{ flex: 1, fontSize: 32, lineHeight: 38 }}>{s.say(s.amount)}</T><Btn small tone="text" title={c.back} onPress={() => setWho(false)} /></View>
          <T k="h3" accessibilityRole="header">{c.who}</T>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: s.anon }} accessibilityLabel={`${c.anon}. ${c.anonLine}`} onPress={() => { feel(); s.setAnon(!s.anon); }} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48 }}><Ionicons name={s.anon ? 'checkbox' : 'square-outline'} size={27} color={s.anon ? l.navy : l.mute} /><View style={{ flex: 1 }}><T b>{c.anon}</T>{s.anon && <T k="fine" c={l.soft}>{c.anonLine}</T>}</View></Pressable>
          {!s.anon && <><Field label={`${c.first}, ${c.last.toLowerCase()}`} value={s.name} onChange={s.setName} autoCapitalize="words" autoComplete="name" wrong={tried && !nameOk ? c.miss.first : undefined} /><Field label={c.email} value={s.mail} onChange={s.setMail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" wrong={tried && !mailOk ? c.miss.email : undefined} /><T k="fine" c={l.soft}>{c.receipt}</T></>}
          <Field label={c.words} hint={s.event ? undefined : c.wordsHint} value={s.words} onChange={s.setWords} multiline maxLength={400} />
          <View style={{ paddingTop: 10 }}><T k="h3" accessibilityRole="header">{t.how}</T><Ways {...s.ways} /></View>
          {chosen && !s.card && <NumberField country={s.country} value={s.phone} onChange={s.setPhone} disabled={s.busy} wrong={tried && !s.numberOk} />}{chosen && s.card && <T c={l.soft}>{t.cardNote}</T>}
          {!!s.bad && <Wrong say={s.bad} />}{tried && !chosen && <T c={l.red} accessibilityRole="alert">{t.more.need}</T>}
          <Btn wide busy={s.busy} title={c.pay(s.say(s.amount))} onPress={() => { setTried(true); if ((s.anon || (nameOk && mailOk)) && chosen && (s.card || s.numberOk)) s.pay(); }} />
        </>}
        {s.stage === 'awaiting' ? <Waiting card={s.card} number={s.phone} /> : s.stage === 'unconfirmed' ? <Unsure onClose={s.back} /> : s.stage === 'success' ? <Paid title={c.done} line={c.doneLine}><Btn wide title={c.doneMore} onPress={() => { setWho(false); setTried(false); s.home(); }} /><Btn tone="text" title={t.after.done} onPress={s.back} /></Paid> : null}
      </ScrollView></KeyboardAvoidingView>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: safe.top + 6, paddingHorizontal: 14, paddingBottom: 4, flexDirection: 'row', justifyContent: 'space-between', backgroundColor: l.page }}><Round icon="arrow-back" label={t.back} onPress={() => (form && who ? setWho(false) : s.back())} /><Round icon="help-circle-outline" label={tr('Help')} onPress={() => go(HELP_HREF)} /></View>
    </View>
  );
}
