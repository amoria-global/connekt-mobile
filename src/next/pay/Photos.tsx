/** Buying photos: one sheet from the sum to the photos themselves. Starting, waiting and the code of the server stay in features/photos/PhotoCheckoutSheet.tsx. */
import { useEffect, useState, type ComponentProps } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PaymentMethodPicker } from '@/features/payments/PaymentMethodPicker';
import { useLanguage } from '@/store/language';
import { Btn, Field, FIXED, Sheet, T, useLook } from '../kit';
import { usePassWords } from '../words/pass';
import { Due, NumberField, Paid, Unsure, useTill, Waiting, Ways, Wrong } from './Till';

const W = {
  en: { of: (n: number, p: number) => `${n === 1 ? '1 photo' : `${n} photos`}${p > 1 ? ` by ${p} photographers` : ''}`, mail: 'Your photos and the code go here.', code: 'Your code, to get them again on any device', sent: (e: string) => `We sent it to ${e || 'your email'} as well.`, late: (e: string) => `Your payment arrived. The code for your photos is on its way to ${e || 'your email'}. If it does not come, choose "Already paid" and write that email.`, open: 'Show my photos', share: 'Save the code', bill: 'Invoice as a PDF', own: 'You have some of these already', ownLine: 'No payment was taken. Open them from your purchases, or take them out of your choice and try again.', gone: 'This album is put away', goneLine: 'Its photos can no longer be bought, and no payment was taken.' },
  fr: { of: (n: number, p: number) => `${n === 1 ? '1 photo' : `${n} photos`}${p > 1 ? ` de ${p} photographes` : ''}`, mail: 'Vos photos et le code arrivent ici.', code: 'Votre code, pour les retrouver sur tout appareil', sent: (e: string) => `Nous l’avons aussi envoyé à ${e || 'votre e-mail'}.`, late: (e: string) => `Votre paiement est arrivé. Le code de vos photos part vers ${e || 'votre e-mail'}. S’il n’arrive pas, choisissez « Déjà payé » et écrivez cet e-mail.`, open: 'Voir mes photos', share: 'Garder le code', bill: 'Facture en PDF', own: 'Vous en avez déjà certaines', ownLine: 'Aucun paiement n’a été pris. Ouvrez-les depuis vos achats, ou retirez-les de votre choix et réessayez.', gone: 'Cet album est rangé', goneLine: 'Ses photos ne sont plus en vente, et aucun paiement n’a été pris.' },
  es: { of: (n: number, p: number) => `${n === 1 ? '1 foto' : `${n} fotos`}${p > 1 ? ` de ${p} fotógrafos` : ''}`, mail: 'Tus fotos y el código llegan aquí.', code: 'Tu código, para recuperarlas en cualquier dispositivo', sent: (e: string) => `También lo enviamos a ${e || 'tu correo'}.`, late: (e: string) => `Tu pago llegó. El código de tus fotos va camino a ${e || 'tu correo'}. Si no llega, elige "Ya pagué" y escribe ese correo.`, open: 'Ver mis fotos', share: 'Guardar el código', bill: 'Factura en PDF', own: 'Algunas ya son tuyas', ownLine: 'No se cobró nada. Ábrelas desde tus compras, o quítalas de tu selección e inténtalo otra vez.', gone: 'Este álbum está guardado', goneLine: 'Sus fotos ya no se venden, y no se cobró nada.' },
};
export type PhotosView = {
  open: boolean; close: () => void; sum: string; photos: number; makers: number; stage: 'form' | 'awaiting' | 'success' | 'failed'; end: 'unsure' | 'owned' | 'archived' | 'declined'; blocked: boolean; name: string; setName: (v: string) => void; nameOk: boolean; mail: string; setMail: (v: string) => void; mailOk: boolean;
  ways: ComponentProps<typeof PaymentMethodPicker>; card: boolean; country: string; phone: string; setPhone: (v: string) => void; numberOk: boolean; busy: boolean; bad: string | null; may: boolean; pay: () => void; again: () => void; code: string | null; done: () => void; share: () => void; bill: () => void; billing: boolean;
};
export function PhotosTill({ s }: { s: PhotosView }) {
  const w = W[useLanguage((x) => x.language)], t = useTill(), p = usePassWords(), l = useLook(), safe = useSafeAreaInsets(), [tried, setTried] = useState(false), chosen = !!s.ways.selectedId;
  useEffect(() => { setTried(false); }, [s.open]);
  const big = { fontSize: 18, lineHeight: 26 } as const;
  return (
    <Sheet over open={s.open} onClose={s.busy ? () => {} : s.stage === 'success' ? s.done : s.close} title={s.stage === 'success' ? t.after.photos : t.titles.album_purchase} closeLabel={t.close} high={0.93}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 24, gap: 18 }}>
        <Due title={w.of(s.photos, s.makers)} sum={s.sum} />
        {s.stage === 'form' ? (s.blocked ? <View accessibilityRole="alert" style={{ gap: 8 }}><T k="h2">{t.blocked}</T><T style={big}>{t.blockedLine}</T></View> : <>
          <Field label={p.name} value={s.name} onChange={s.setName} autoCapitalize="words" autoComplete="name" wrong={tried && !s.nameOk ? p.needName : undefined} />
          <View style={{ gap: 6 }}><Field label={p.mail} value={s.mail} onChange={s.setMail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" wrong={tried && !s.mailOk ? p.badMail : undefined} /><T k="fine" c={l.soft}>{w.mail}</T></View>
          <View><T k="h3" accessibilityRole="header">{t.how}</T><Ways {...s.ways} /></View>
          {chosen && !s.card && <NumberField country={s.country} value={s.phone} onChange={s.setPhone} disabled={s.busy} wrong={tried && !s.numberOk} />}{chosen && s.card && <T c={l.soft}>{t.cardNote}</T>}
          {!!s.bad && <Wrong say={s.bad} />}{tried && !chosen && <T c={l.red} accessibilityRole="alert">{t.more.need}</T>}
          <Btn wide busy={s.busy} title={chosen && s.card ? t.toCard(s.sum) : t.pay(s.sum)} onPress={() => { setTried(true); if (s.may) s.pay(); }} /><T k="fine" c={l.soft} style={{ textAlign: 'center' }}>{s.card ? t.sealed : t.more.sealed}</T>
        </>) : s.stage === 'awaiting' ? <Waiting card={s.card} number={s.phone} /> : s.stage === 'success' ? <Paid title={t.after.ready}>
          {s.code ? <View style={{ gap: 6, padding: 18, borderRadius: 8, backgroundColor: FIXED.paper }}><T c={FIXED.paperSoft}>{w.code}</T><T b selectable c={FIXED.paperInk} style={{ fontSize: 28, lineHeight: 36, letterSpacing: 2 }}>{s.code}</T><T k="fine" c={FIXED.paperSoft}>{w.sent(s.mail.trim())}</T></View> : <T style={big}>{w.late(s.mail.trim())}</T>}
          <Btn wide title={w.open} onPress={s.done} />{!!s.code && <Btn wide tone="line" icon="share-outline" title={w.share} onPress={s.share} />}<Btn tone="text" title={w.bill} busy={s.billing} onPress={s.bill} style={{ alignSelf: 'center' }} />
        </Paid> : s.end === 'unsure' ? <Unsure onClose={s.close} /> : s.end === 'declined' ? <View accessibilityRole="alert" style={{ gap: 12 }}><T k="h2">{t.declined}</T><T style={big}>{t.declinedLine}</T>{!!s.bad && !/declined/.test(s.bad) && <Wrong say={s.bad} />}<Btn wide title={t.again} onPress={s.again} /></View>
          : <View accessibilityRole="alert" style={{ gap: 12 }}><T k="h2">{s.end === 'owned' ? w.own : w.gone}</T><T style={big}>{s.end === 'owned' ? w.ownLine : w.goneLine}</T><Btn wide tone="line" title={t.close} onPress={s.close} /></View>}
      </ScrollView></KeyboardAvoidingView>
    </Sheet>
  );
}
