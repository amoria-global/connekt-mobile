/** What every payment shares: the ways to pay, the number, and how it ended. Which ways exist, and every rule about sending and waiting, stays in features/payments. */
import { useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { flagEmoji } from '@/components/ui/PhoneInput';
import { PAYMENT_COUNTRY_LIST, paymentCountryName } from '@/features/payments/countries';
import { dialCodeFor, phoneHintForCountry } from '@/features/payments/formatPhone';
import { CARDS_LOGO, operatorLogo } from '@/features/payments/operatorLogos';
import type { PaymentMethodPicker } from '@/features/payments/PaymentMethodPicker';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { Btn, feel, Field, FIXED, Pen, Shape, Sheet, T, useLook, type Icon } from '../kit';
import { usePayCopy } from '../words/pay';

const MORE = {
  en: { again: 'Look again', need: 'Choose how you want to pay', badNumber: 'This number does not look right for the country you pay from.', note: 'A few words', sealed: 'You see everything again on your phone before any money moves.', still: 'This payment is still open', leave: 'You can close this. It goes on by itself, and it shows here when you come back.', none: 'We found no pass for this phone. Write the email you paid with and carry on, it is found by that.', lost: 'We could not look right now. Please try again in a moment.' },
  fr: { again: 'Vérifier encore', need: 'Choisissez comment payer', badNumber: 'Ce numéro ne semble pas correct pour le pays choisi.', note: 'Quelques mots', sealed: 'Vous revoyez tout sur votre téléphone avant que l’argent ne parte.', still: 'Ce paiement est encore ouvert', leave: 'Vous pouvez fermer. Il continue tout seul et s’affiche ici à votre retour.', none: 'Aucun pass trouvé pour ce téléphone. Écrivez l’e-mail utilisé pour payer et continuez, c’est lui qui le retrouve.', lost: 'Impossible de vérifier maintenant. Réessayez dans un instant.' },
  es: { again: 'Mirar otra vez', need: 'Elige cómo quieres pagar', badNumber: 'Este número no parece correcto para el país elegido.', note: 'Unas palabras', sealed: 'Lo ves todo otra vez en tu teléfono antes de que salga el dinero.', still: 'Este pago sigue abierto', leave: 'Puedes cerrar. Sigue solo y se muestra aquí cuando vuelvas.', none: 'No encontramos un pase para este teléfono. Escribe el correo con el que pagaste y continúa, con él se encuentra.', lost: 'Ahora no podemos mirar. Inténtalo en un momento.' },
};
export const useTill = () => { const p = usePayCopy(), m = MORE[useLanguage((s) => s.language)]; return { ...p, more: m }; };

/** The country, then each network and the card, one under the other. One touch chooses, nothing is chosen beforehand. */
export function Ways({ operators, supportsCard, selectedId, onSelect, country, onCountryChange, mobileMoneyState, onRetry, disableMobileMoney, disableCards, disabled }: ComponentProps<typeof PaymentMethodPicker>) {
  const w = useTill(), l = useLook(), [pick, setPick] = useState(false), momo = disableMobileMoney ? [] : operators, waiting = mobileMoneyState === 'loading';
  const way = (id: string, name: string, line: string, logo: ComponentProps<typeof Image>['source'] | null) => { const on = selectedId === id; return (
    <Pressable key={id} disabled={disabled} accessibilityRole="radio" accessibilityState={{ selected: on, disabled }} accessibilityLabel={`${name}, ${line}`} onPress={() => { feel(); onSelect(id); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 8, borderTopWidth: 1, borderColor: l.rule, opacity: disabled || pressed ? 0.6 : 1 })}>
      <View style={{ width: 54, height: 38, borderRadius: 5, overflow: 'hidden', backgroundColor: FIXED.white, alignItems: 'center', justifyContent: 'center' }}>{logo ? <Image source={logo} accessible={false} resizeMode="contain" style={{ width: 48, height: 32 }} /> : <T b c={FIXED.paperInk}>{name.slice(0, 2).toUpperCase()}</T>}</View>
      <View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{name}</T><T k="fine" c={l.soft}>{line}</T></View><Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={25} color={on ? l.navy : l.mute} />
    </Pressable>); };
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={w.how}>
      {!!onCountryChange && <Pressable disabled={disabled} accessibilityRole="button" accessibilityLabel={`${w.from} ${country ? paymentCountryName(country) : w.pickCountry}, ${w.change}`} onPress={() => { feel(); setPick(true); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}><T c={l.soft}>{w.from}</T><T b numberOfLines={1} style={{ flex: 1, fontSize: 18 }}>{country ? `${flagEmoji(country)} ${paymentCountryName(country)}` : w.pickCountry}</T><T b c={l.navy} style={{ textDecorationLine: 'underline' }}>{w.change}</T></Pressable>}
      {waiting && <View accessibilityLabel={w.checking} style={{ gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: l.rule }}><Shape h={44} /><Shape h={44} /></View>}
      {momo.map((o) => way(o.id.toLowerCase(), o.name, w.momo, operatorLogo(o.id)))}
      {supportsCard && !disableCards && way('card', w.card, w.cards, CARDS_LOGO)}
      {!waiting && !momo.length && <View style={{ paddingVertical: 12, gap: 4, borderTopWidth: 1, borderColor: l.rule }}><T c={l.soft}>{!supportsCard || disableCards ? w.none : disableMobileMoney ? w.regionCard : country ? w.noMomo(paymentCountryName(country)) : w.unsure}</T>{!!onRetry && <Btn small tone="text" title={w.more.again} onPress={onRetry} />}</View>}
      {!!onCountryChange && <Countries open={pick} chosen={country} onClose={() => setPick(false)} onPick={(x) => { setPick(false); if (x !== (country ?? '').toUpperCase()) onCountryChange(x); }} />}
    </View>
  );
}

export function Countries({ open, chosen, onClose, onPick }: { open: boolean; chosen?: string | null; onClose: () => void; onPick: (iso2: string) => void }) {
  const w = useTill(), l = useLook(), [q, setQ] = useState(''), safe = useSafeAreaInsets();
  useEffect(() => { if (!open) setQ(''); }, [open]);
  const list = useMemo(() => { const x = q.trim().toLowerCase(); return PAYMENT_COUNTRY_LIST.filter((c) => !x || c.name.toLowerCase().includes(x) || c.iso2.toLowerCase() === x || c.dial.includes(x.replace(/^\+/, ''))); }, [q]);
  return (
    <Sheet over open={open} onClose={onClose} title={w.pickCountry} closeLabel={w.close} high={0.88}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}><Field label={w.searchCountry} icon="search" value={q} onChange={setQ} autoCapitalize="none" autoCorrect={false} /></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 24 }}>{list.length ? list.map((c) => { const on = c.iso2 === (chosen ?? '').toUpperCase(); return <Pressable key={c.iso2} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${c.name}, +${c.dial}`} onPress={() => { feel(); onPick(c.iso2); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, borderBottomWidth: 1, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}><T style={{ fontSize: 24, lineHeight: 30 }}>{flagEmoji(c.iso2)}</T><T b={on} style={{ flex: 1, fontSize: 18 }}>{c.name}</T><T c={l.soft}>+{c.dial}</T>{on && <Ionicons name="checkmark" size={22} color={l.navy} />}</Pressable>; }) : <T c={l.soft} style={{ paddingVertical: 16 }}>{w.noCountry}</T>}</ScrollView>
    </Sheet>
  );
}

/** The number that gets the question. What is typed goes on untouched. */
export function NumberField({ country, value, onChange, disabled, wrong }: { country: string; value: string; onChange: (v: string) => void; disabled?: boolean; wrong?: boolean }) {
  const w = useTill(), l = useLook();
  return <View style={{ gap: 6 }} pointerEvents={disabled ? 'none' : 'auto'}><Field label={country ? `${w.number} (+${dialCodeFor(country)})` : w.number} hint={phoneHintForCountry(country)} icon="call-outline" value={value} onChange={onChange} keyboardType="phone-pad" autoComplete="tel" wrong={wrong ? w.more.badNumber : undefined} /><T k="fine" c={l.soft}>{w.numberNote}</T></View>;
}

/** The question is on its way: where to look, and that this window goes on by itself. */
export function Waiting({ card, number, children }: { card: boolean; number?: string; children?: ReactNode }) {
  const w = useTill(), l = useLook(), digits = (number ?? '').replace(/\D/g, '');
  return <View accessibilityLiveRegion="polite" style={{ gap: 14, paddingVertical: 14 }}><View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}><View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: l.hollow }}><Ionicons name={card ? 'card' : 'phone-portrait'} size={29} color={l.navy} /></View><T k="h2" style={{ flex: 1 }}>{card ? w.onCard : w.onPhone}</T></View><T style={{ fontSize: 18, lineHeight: 26 }}>{card ? w.onCardLine.replace(/^[^.]*\.\s*/, '') : w.onPhoneLine(digits.length > 3 ? digits.slice(-3) : '')}</T><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><ActivityIndicator color={l.pink} /><T c={l.soft}>{w.waiting}</T></View>{children}</View>;
}
/** Nobody answered in time. Never a button that pays again: the money may be gone already. */
export function Unsure({ onClose }: { onClose: () => void }) {
  const w = useTill(), l = useLook();
  return <View accessibilityRole="alert" style={{ gap: 14, paddingVertical: 14 }}><T k="h2">{w.unsureEnd}</T><T style={{ fontSize: 18, lineHeight: 26 }}>{w.unsureEndLine}</T><View style={{ gap: 10, padding: 16, borderRadius: 12, backgroundColor: l.dark ? l.hollow : l.pale }}><T b>{w.first}</T>{w.firstSteps.slice(0, 2).map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 10 }}><T b c={l.navy}>{i + 1}</T><T style={{ flex: 1 }}>{x}</T></View>)}</View><Btn wide tone="line" title={w.look} onPress={onClose} /></View>;
}
/** It is paid. The stamp comes down on the ticket. */
export function Paid({ title, line, children }: { title?: string; line?: string; children?: ReactNode }) {
  const w = useTill(), l = useLook();
  useEffect(() => { feel('done'); }, []);
  return <View accessibilityLiveRegion="polite" style={{ gap: 16, paddingVertical: 14 }}><View style={{ alignSelf: 'flex-start', borderWidth: 3, borderColor: l.good, borderRadius: 6, paddingHorizontal: 14, paddingVertical: 5, transform: [{ rotate: '-4deg' }] }}><T b c={l.good} style={{ fontSize: 25, lineHeight: 31 }}>{w.paid}</T></View><Pen k="h2" text={title ?? w.thanks} />{!!line && <T style={{ fontSize: 18, lineHeight: 26 }}>{line}</T>}{children}</View>;
}
export const Wrong = ({ say }: { say: string }) => { const l = useLook(), { tr } = useSharedT(); return <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10 }}><Ionicons name={'alert-circle' as Icon} size={22} color={l.red} /><T c={l.red} style={{ flex: 1 }}>{tr(say)}</T></View>; };
/** What is paid and how much, on top of every payment. */
export function Due({ title, line, sum }: { title: string; line?: string; sum?: string }) {
  const l = useLook(), w = useTill();
  return <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, padding: 18, borderRadius: 12, backgroundColor: l.dark ? l.hollow : l.pale }}><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{title}</T>{!!line && <T c={l.soft}>{line}</T>}</View>{!!sum && <View style={{ maxWidth: '55%', alignItems: 'flex-end' }}><T k="fine" c={l.soft}>{w.toPay}</T><T b numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 28, lineHeight: 33 }}>{sum}</T></View>}</View>;
}

export type TillView = {
  open: boolean; close: () => void; heading?: string; title: string; line?: string; sum?: string; stage: 'form' | 'starting' | 'awaiting' | 'success' | 'failed' | 'unknown';
  ways: ComponentProps<typeof PaymentMethodPicker>; card: boolean; country: string; phone: string; setPhone: (v: string) => void; may: boolean; words?: { label: string; hint: string; value: string; set: (v: string) => void }; bad: string | null; pay: () => void; again: () => void;
};
/** The window every booking, gift and unlocking is paid in. */
export function TillSheet({ s }: { s: TillView }) {
  const w = useTill(), l = useLook(), { tr } = useSharedT(), safe = useSafeAreaInsets(), [tried, setTried] = useState(false), busy = s.stage === 'starting', chosen = !!s.ways.selectedId;
  useEffect(() => { setTried(false); }, [s.open, s.ways.selectedId]);
  return (
    <Sheet over open={s.open} onClose={busy ? () => {} : s.close} title={s.heading ? tr(s.heading) : w.payment} closeLabel={w.close} high={0.92}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 24, gap: 18 }}>
        <Due title={s.title} line={s.line} sum={s.sum} />
        {s.stage === 'success' ? <Paid line={s.sum ? w.link.paidLine(s.sum).split('. ')[0].replace(/\.?$/, '.') : undefined}><Btn wide title={w.after.done} onPress={s.close} /></Paid> : s.stage === 'unknown' ? <Unsure onClose={s.close} /> : s.stage === 'awaiting' ? <Waiting card={s.card} number={s.phone}><T c={l.soft}>{w.more.leave}</T></Waiting>
          : s.stage === 'failed' ? <View accessibilityRole="alert" style={{ gap: 12, paddingVertical: 10 }}><T k="h2">{w.declined}</T><T style={{ fontSize: 18, lineHeight: 26 }}>{w.declinedLine}</T><Btn wide title={w.again} onPress={s.again} /></View>
          : <><View><T k="h3">{w.how}</T><Ways {...s.ways} /></View>
            {chosen && !s.card && <NumberField country={s.country} value={s.phone} onChange={s.setPhone} disabled={busy} wrong={tried && !s.may} />}{chosen && s.card && <T c={l.soft}>{w.cardNote}</T>}
            {chosen && !!s.words && <Field label={tr(s.words.label)} hint={tr(s.words.hint)} value={s.words.value} onChange={s.words.set} multiline maxLength={500} />}
            {!!s.bad && <Wrong say={s.bad} />}{tried && !chosen && <T c={l.red} accessibilityRole="alert">{w.more.need}</T>}
            <Btn wide busy={busy} title={s.sum ? (chosen && s.card ? w.toCard(s.sum) : w.pay(s.sum)) : w.goOn('').replace(/[,\s]+$/, '')} onPress={() => { if (s.may) s.pay(); else setTried(true); }} /><T k="fine" c={l.soft} style={{ textAlign: 'center' }}>{s.card ? w.sealed : w.more.sealed}</T></>}
      </ScrollView></KeyboardAvoidingView>
    </Sheet>
  );
}
