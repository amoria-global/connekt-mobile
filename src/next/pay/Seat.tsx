/** Taking a pass for one event. The ticket stays on top while the page under it goes from who you are to how you pay to your seat. The steps themselves are run by (public)/events/pay.tsx and join.tsx. */
import { useState, type ComponentProps, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HELP_HREF } from '@/components/help/GlobalHelpButton';
import type { PublicEvent } from '@/features/events/types';
import type { PaymentMethodPicker } from '@/features/payments/PaymentMethodPicker';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { named, useGo } from '../home/parts';
import { Btn, Field, FIXED, Missing, Pen, Round, Shape, T, useLook } from '../kit';
import { useWhen } from '../page';
import { usePassWords } from '../words/pass';
import { useSeatWords } from '../words/seat';
import { NumberField, Paid, Unsure, useTill, Waiting, Ways, Wrong } from './Till';

const W = {
  en: { one: 'Your {seat}.', oneLine: 'One pass is for one person. It opens on the phone, the computer or the TV you choose.', here: 'It is also your ticket at the door, and if you cannot come you watch it live.', on: 'Continue', change: 'Change name or email', in: 'Your seat is {ready}', inLine: 'Your pass is saved on this phone, and it went to your email as well.', tv: 'Your TV has the pass now and starts by itself in a moment.', sit: 'Take my seat', two: 'Coming with {others}?', twoLine: 'From two people on everybody pays less, and you get one code to share.', group: 'Get a group pass', have: 'Somebody gave me a code', yours: 'The code for your {group}', left: (n: number) => (n === 1 ? 'One more person can use it.' : `${n} more people can use it.`), until: (d: string) => `It works until ${d}.`, name: 'The name others see' },
  fr: { one: 'Votre {place}.', oneLine: 'Un pass vaut pour une personne. Il s’ouvre sur le téléphone, l’ordinateur ou la télé de votre choix.', here: 'C’est aussi votre billet à l’entrée, et si vous ne pouvez pas venir, vous regardez en direct.', on: 'Continuer', change: 'Changer le nom ou l’e-mail', in: 'Votre place est {prête}', inLine: 'Votre pass est enregistré sur ce téléphone et envoyé à votre e-mail.', tv: 'Votre télé a le pass et démarre toute seule dans un instant.', sit: 'Prendre ma place', two: 'Vous venez à {plusieurs} ?', twoLine: 'Dès deux personnes, chacun paie moins et vous recevez un code à partager.', group: 'Prendre un pass de groupe', have: 'On m’a donné un code', yours: 'Le code de votre {groupe}', left: (n: number) => (n === 1 ? 'Encore une personne peut l’utiliser.' : `Encore ${n} personnes peuvent l’utiliser.`), until: (d: string) => `Il marche jusqu’au ${d}.`, name: 'Le nom que les autres voient' },
  es: { one: 'Tu {asiento}.', oneLine: 'Un pase es para una persona. Se abre en el móvil, el ordenador o la tele que elijas.', here: 'También es tu entrada en la puerta, y si no puedes ir lo ves en directo.', on: 'Continuar', change: 'Cambiar nombre o correo', in: 'Tu asiento está {listo}', inLine: 'Tu pase está guardado en este teléfono y también en tu correo.', tv: 'Tu tele ya tiene el pase y empieza sola en un momento.', sit: 'Ocupar mi asiento', two: '¿Venís {varios}?', twoLine: 'Desde dos personas cada una paga menos, y recibes un código para compartir.', group: 'Tomar un pase de grupo', have: 'Me dieron un código', yours: 'El código de tu {grupo}', left: (n: number) => (n === 1 ? 'Una persona más puede usarlo.' : `${n} personas más pueden usarlo.`), until: (d: string) => `Funciona hasta el ${d}.`, name: 'El nombre que ven los demás' },
};
const useW = () => W[useLanguage((s) => s.language)];

/** The room: the picture of the evening behind, the ticket in front. */
export function Foyer({ e, sum, state, back, children }: { e?: Pick<PublicEvent, 'title' | 'eventPhoto' | 'eventDate' | 'startTime' | 'location'> | null; sum?: string; state?: 'wait' | 'lost'; back: () => void; children?: ReactNode }) {
  const l = useLook(), safe = useSafeAreaInsets(), when = useWhen(), c = useSeatWords(), p = usePassWords(), go = useGo(), { tr } = useSharedT();
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: safe.bottom + 50 }}>
        <View style={{ backgroundColor: FIXED.steel[2], paddingTop: safe.top + 74, paddingBottom: 54 }}>
          {!!e?.eventPhoto && <Image source={{ uri: e.eventPhoto }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition={{ left: '50%', top: '20%' }} blurRadius={6} transition={200} />}
          <LinearGradient colors={[FIXED.shade, FIXED.shade, FIXED.deep]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ paddingHorizontal: 20, gap: 6 }}>{e ? <><T k="h1" c={FIXED.white} accessibilityRole="header" numberOfLines={3}>{named(e.title)}</T><T c={FIXED.onDark} style={{ fontSize: 18, lineHeight: 24 }}>{[when(e.eventDate, e.startTime, true), named(e.location)].filter(Boolean).join(', ')}</T></> : <View style={{ height: 90 }} />}</View>
        </View>
        {/* The ticket hangs over the edge of the picture. */}
        {!!sum && <View style={{ marginTop: -32, marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', borderRadius: 8, backgroundColor: FIXED.paper, paddingHorizontal: 20, paddingVertical: 14, boxShadow: '0 14px 28px -14px rgba(0,0,0,0.6)' }}><T c={FIXED.paperSoft} style={{ flex: 1 }}>{p.only}</T><View style={{ width: 2, alignSelf: 'stretch', borderLeftWidth: 2, borderStyle: 'dashed', borderColor: FIXED.paperSoft, marginRight: 18, opacity: 0.45 }} /><T b c={FIXED.paperInk} numberOfLines={1} adjustsFontSizeToFit style={{ maxWidth: '65%', fontSize: 30, lineHeight: 36 }}>{sum}</T></View>}
        <View style={{ paddingHorizontal: 20, paddingTop: 28, gap: 18 }}>{state === 'wait' ? <><Shape h={32} w="60%" /><Shape h={58} r={29} /><Shape h={58} r={29} /></> : state === 'lost' ? <Missing say={c.miss.offline.join('. ')} again={c.back} onAgain={back} /> : children}</View>
      </ScrollView></KeyboardAvoidingView>
      <View style={{ position: 'absolute', top: safe.top + 10, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between' }} pointerEvents="box-none"><Round dark icon="arrow-back" label={p.back} onPress={back} /><Round dark icon="help-circle-outline" label={tr('Help')} onPress={() => go(HELP_HREF)} /></View>
    </View>
  );
}

export type SeatView = {
  e?: PublicEvent | null; state?: 'wait' | 'lost'; back: () => void; sum: string; here: boolean; tv: boolean; stage: 'contact' | 'payment' | 'awaiting' | 'success' | 'unconfirmed'; signed: boolean; name: string; setName: (v: string) => void; mail: string; setMail: (v: string) => void; busy: boolean; bad: string | null;
  on: () => void; had: () => void; ways: ComponentProps<typeof PaymentMethodPicker>; card: boolean; country: string; phone: string; setPhone: (v: string) => void; numberOk: boolean; pay: () => void; edit: () => void; sit: () => void; many?: () => void;
};
export default function Seat({ s }: { s: SeatView }) {
  const w = useW(), p = usePassWords(), t = useTill(), c = useSeatWords(), l = useLook(), [tried, setTried] = useState(false), chosen = !!s.ways.selectedId, mailOk = /\S+@\S+\.\S+/.test(s.mail), nameOk = s.name.trim().length > 1;
  return (
    <Foyer e={s.e} state={s.state} back={s.back} sum={s.state ? undefined : s.sum}>
      {s.stage === 'contact' ? <>
        <Pen k="h2" text={w.one} /><T style={{ fontSize: 18, lineHeight: 26 }}>{w.oneLine}{s.here ? ` ${w.here}` : ''}</T>
        {s.signed && nameOk && mailOk ? <View style={{ paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: l.rule }}><T b style={{ fontSize: 18 }}>{named(s.name)}</T><T c={l.soft}>{s.mail}</T></View> : <><Field label={p.name} value={s.name} onChange={s.setName} autoCapitalize="words" autoComplete="name" wrong={tried && !nameOk ? p.needName : undefined} /><Field label={p.mail} value={s.mail} onChange={s.setMail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" wrong={tried && !mailOk ? p.badMail : undefined} /><T k="fine" c={l.soft}>{p.mailWhy}</T></>}
        {!!s.bad && <Wrong say={s.bad} />}<Btn wide title={w.on} busy={s.busy} onPress={() => { setTried(true); if (nameOk && mailOk) { setTried(false); s.on(); } }} /><Btn tone="text" title={c.had} onPress={s.busy ? undefined : s.had} />
        {!!s.many && <View style={{ gap: 8, paddingTop: 18, borderTopWidth: 1, borderColor: l.rule }}><Pen k="h3" text={w.two} /><T>{w.twoLine}</T><Btn tone="line" title={w.group} onPress={s.many} /></View>}
      </> : s.stage === 'payment' ? <>
        <View><T k="h2" accessibilityRole="header">{t.how}</T><Ways {...s.ways} /></View>
        {chosen && !s.card && <NumberField country={s.country} value={s.phone} onChange={s.setPhone} disabled={s.busy} wrong={tried && !s.numberOk} />}{chosen && s.card && <T c={l.soft}>{t.cardNote}</T>}
        {!!s.bad && <Wrong say={s.bad} />}{tried && !chosen && <T c={l.red} accessibilityRole="alert">{t.more.need}</T>}
        <Btn wide busy={s.busy} title={chosen && s.card ? t.toCard(s.sum) : t.pay(s.sum)} onPress={() => { setTried(true); if (chosen && (s.card || s.numberOk)) s.pay(); }} /><Btn tone="text" title={w.change} onPress={s.busy ? undefined : s.edit} />
      </> : s.stage === 'awaiting' ? <Waiting card={s.card} number={s.phone} /> : s.stage === 'unconfirmed' ? <Unsure onClose={s.back} /> : <Paid title={w.in} line={s.tv ? w.tv : w.inLine}>{!s.tv && <Btn wide title={w.sit} onPress={s.sit} />}</Paid>}
    </Foyer>
  );
}

export type DoorView = { e?: PublicEvent | null; state?: 'wait' | 'lost'; back: () => void; sum: string; sells: boolean; buy: () => void; many: () => void; enter: () => void; mine: { code: string; left: number; until?: string } | null; code: string; setCode: (v: string) => void; name: string; setName: (v: string) => void; busy: boolean; bad: string | null; redeem: () => void };
export function Door({ s }: { s: DoorView }) {
  const w = useW(), p = usePassWords(), c = useSeatWords(), l = useLook(), when = useWhen(), [tried, setTried] = useState(false);
  return (
    <Foyer e={s.e} state={s.state} back={s.back} sum={s.sells && !s.state ? s.sum : undefined}>
      {!!s.mine && <View style={{ gap: 10, paddingBottom: 14 }}><Pen k="h2" text={w.yours} /><View style={{ backgroundColor: FIXED.paper, borderRadius: 8, padding: 18 }}><T b c={FIXED.paperInk} selectable style={{ fontSize: 30, lineHeight: 38, letterSpacing: 2 }}>{s.mine.code}</T></View><T>{[w.left(s.mine.left), s.mine.until && w.until(when(s.mine.until, undefined, true))].filter(Boolean).join(' ')}</T><Btn wide title={w.sit} onPress={s.enter} /></View>}
      {s.sells && <><Pen k="h2" text={w.one} /><T style={{ fontSize: 18, lineHeight: 26 }}>{w.oneLine}</T><Btn wide title={p.pay(s.sum)} onPress={s.buy} /><View style={{ gap: 8, paddingTop: 18, borderTopWidth: 1, borderColor: l.rule }}><Pen k="h3" text={w.two} /><T>{w.twoLine}</T><Btn tone="line" title={w.group} onPress={s.many} /></View></>}
      <View style={{ gap: 14, paddingTop: 18, borderTopWidth: s.sells || s.mine ? 1 : 0, borderColor: l.rule }}><T k="h3" accessibilityRole="header">{w.have}</T><Field label={c.codeW.label} value={s.code} onChange={s.setCode} autoCapitalize="none" autoCorrect={false} wrong={tried && !s.code.trim() ? p.door.label : undefined} /><Field label={w.name} value={s.name} onChange={s.setName} autoCapitalize="words" wrong={tried && !s.name.trim() ? p.needName : undefined} />{!!s.bad && <Wrong say={s.bad} />}<Btn wide tone="line" title={p.door.go} busy={s.busy} onPress={() => { setTried(true); if (s.code.trim() && s.name.trim()) s.redeem(); }} /></View>
    </Foyer>
  );
}
