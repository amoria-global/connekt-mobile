/** The small windows around a live: say how it was, report something, share it, send it to a TV. What they send is decided by the components that use them. */
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { named } from '../home/parts';
import { Btn, Choice, feel, Field, FIXED, Sheet, T, useLook, type Icon } from '../kit';
import { Dark } from './Room';

const W = {
  en: { close: 'Close', note: 'Anything to add? You may leave this empty', rate: 'How {was} it?', stars: ['One star', 'Two stars', 'Three stars', 'Four stars', 'Five stars'], sendRate: 'Tell the host', thanks: 'Thank {you}', thanksLine: 'The host sees what you said.', report: 'What is {wrong}?', reportLine: 'Our team looks at every report within 24 hours.', about: (n: string) => `About ${n}`, sendReport: 'Send the report', share: 'Share this {live}', scan: 'Point a camera at it to watch, on a phone or a TV.', wa: 'WhatsApp', tg: 'Telegram', more: 'Send or copy the link', save: 'Save the code', tv: 'On a TV', code: 'The code of this live', tvTitle: 'On {your} TV', tvIn: 'Your TVs belong to your account. Sign in and send it there.', signIn: 'Sign in', none: 'No TV is connected yet. Open the Connekyt app on your TV and scan the code it shows.', connect: 'Connect a TV', retry: 'Try again', on: 'On', send: (n: string) => `Send to ${n}`, sent: (n: string) => `On its way to ${n}. It opens in a couple of seconds.` },
  fr: { close: 'Fermer', note: 'Quelque chose à ajouter ? Ce n’est pas obligatoire', rate: 'C’était {comment} ?', stars: ['Une étoile', 'Deux étoiles', 'Trois étoiles', 'Quatre étoiles', 'Cinq étoiles'], sendRate: 'Le dire à l’hôte', thanks: '{Merci}', thanksLine: 'L’hôte voit ce que vous avez dit.', report: 'Qu’est-ce qui {ne va pas} ?', reportLine: 'Notre équipe regarde chaque signalement en moins de 24 heures.', about: (n: string) => `À propos de ${n}`, sendReport: 'Envoyer le signalement', share: 'Partager ce {direct}', scan: 'Visez-le avec un appareil photo pour regarder, sur un téléphone ou une télé.', wa: 'WhatsApp', tg: 'Telegram', more: 'Envoyer ou copier le lien', save: 'Garder le code', tv: 'Sur une télé', code: 'Le code de ce direct', tvTitle: 'Sur {votre} télé', tvIn: 'Vos télés sont liées à votre compte. Connectez-vous pour l’y envoyer.', signIn: 'Se connecter', none: 'Aucune télé n’est encore reliée. Ouvrez l’application Connekyt sur votre télé et scannez le code affiché.', connect: 'Relier une télé', retry: 'Réessayer', on: 'Allumée', send: (n: string) => `Envoyer à ${n}`, sent: (n: string) => `En route vers ${n}. Cela s’ouvre dans quelques secondes.` },
  es: { close: 'Cerrar', note: '¿Algo que añadir? No es obligatorio', rate: '¿Cómo {estuvo}?', stars: ['Una estrella', 'Dos estrellas', 'Tres estrellas', 'Cuatro estrellas', 'Cinco estrellas'], sendRate: 'Decírselo al anfitrión', thanks: '{Gracias}', thanksLine: 'El anfitrión ve lo que has dicho.', report: '¿Qué está {mal}?', reportLine: 'Nuestro equipo mira cada denuncia en menos de 24 horas.', about: (n: string) => `Sobre ${n}`, sendReport: 'Enviar la denuncia', share: 'Compartir este {directo}', scan: 'Apunta con una cámara para verlo, en un teléfono o una tele.', wa: 'WhatsApp', tg: 'Telegram', more: 'Enviar o copiar el enlace', save: 'Guardar el código', tv: 'En una tele', code: 'El código de este directo', tvTitle: 'En {tu} tele', tvIn: 'Tus teles van con tu cuenta. Inicia sesión y envíalo allí.', signIn: 'Iniciar sesión', none: 'Aún no hay ninguna tele conectada. Abre la aplicación Connekyt en tu tele y escanea el código que muestra.', connect: 'Conectar una tele', retry: 'Intentar otra vez', on: 'Encendida', send: (n: string) => `Enviar a ${n}`, sent: (n: string) => `De camino a ${n}. Se abre en un par de segundos.` },
};
const useW = () => W[useLanguage((s) => s.language)];
const Inside = ({ children }: { children: ReactNode }) => <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 26, gap: 18 }}>{children}</ScrollView>;

export function Rate({ open, close, subject, stars, setStars, note, setNote, busy, bad, done, send }: { open: boolean; close: () => void; subject?: string; stars: number; setStars: (n: number) => void; note: string; setNote: (v: string) => void; busy: boolean; bad: string | null; done: boolean; send: () => void }) {
  return <Dark><RateIn {...{ open, close, subject, stars, setStars, note, setNote, busy, bad, done, send }} /></Dark>;
}
function RateIn(p: Parameters<typeof Rate>[0]) {
  const w = useW(), l = useLook();
  return (
    <Sheet over fit open={p.open} onClose={p.close} title={p.done ? w.thanks : w.rate} closeLabel={w.close}>
      {p.done ? <Inside><T style={{ fontSize: 18, lineHeight: 26 }}>{w.thanksLine}</T></Inside> : <Inside>
        {!!p.subject && <T c={l.soft}>{named(p.subject)}</T>}
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', justifyContent: 'space-between', maxWidth: 320 }}>{w.stars.map((say, i) => <Pressable key={say} accessibilityRole="radio" accessibilityState={{ checked: p.stars === i + 1 }} accessibilityLabel={say} onPress={() => { feel(); p.setStars(i + 1); }} style={({ pressed }) => ({ width: 54, height: 54, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.86 : 1 }] })}><Ionicons name={i < p.stars ? 'star' : 'star-outline'} size={38} color={i < p.stars ? l.wait : l.edge} /></Pressable>)}</View>
        <Field label={w.note} value={p.note} onChange={p.setNote} multiline />
        {!!p.bad && <T c={l.red} accessibilityRole="alert">{p.bad}</T>}
        <Btn wide busy={p.busy} title={w.sendRate} onPress={p.stars ? p.send : undefined} style={{ opacity: p.stars ? 1 : 0.5 }} />
      </Inside>}
    </Sheet>
  );
}

export function Report({ open, close, subject, reasons, reason, setReason, note, setNote, busy, send }: { open: boolean; close: () => void; subject?: string; reasons: readonly string[]; reason: string; setReason: (r: string) => void; note: string; setNote: (v: string) => void; busy: boolean; send: () => void }) {
  const w = useW(), { tr } = useSharedT();
  return <Sheet over fit open={open} onClose={busy ? () => {} : close} title={w.report} closeLabel={w.close}><Inside>{!!subject && <T b>{w.about(named(subject))}</T>}<Choice label={w.report.replace(/[{}]/g, '')} value={reason} onChange={setReason} options={reasons.map((r) => [r, tr(r)] as [string, string])} /><Field label={w.note} value={note} onChange={setNote} multiline /><T k="fine">{w.reportLine}</T><Btn wide busy={busy} title={w.sendReport} onPress={send} /></Inside></Sheet>;
}

/** The code on white paper, and the ways the link can go. */
export function ShareCard({ open, close, title, cover, code, link, whatsapp, telegram, more, save, tv, note }: { open: boolean; close: () => void; title: string; cover?: string | null; code: ReactNode; link: string; whatsapp: () => void; telegram?: () => void; more: () => void; save: () => void; tv?: () => void; note: string | null }) {
  return <Dark><ShareIn {...{ open, close, title, cover, code, link, whatsapp, telegram, more, save, tv, note }} /></Dark>;
}
function ShareIn(p: Parameters<typeof ShareCard>[0]) {
  const w = useW(), l = useLook(), row = (icon: Icon, say: string, go?: () => void) => go && <Pressable key={say} accessibilityRole="button" onPress={() => { feel(); go(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, width: '50%', paddingRight: 8, opacity: pressed ? 0.6 : 1 })}><Ionicons name={icon} size={23} color={l.ink} /><T style={{ flex: 1, fontSize: 17, lineHeight: 21 }}>{say}</T></Pressable>;
  return (
    <Sheet over fit open={p.open} onClose={p.close} title={w.share} closeLabel={w.close}><Inside>
      <View style={{ flexDirection: 'row', backgroundColor: FIXED.white, borderRadius: 6, overflow: 'hidden' }}><View style={{ width: 152, padding: 12 }}>{p.code}</View><View style={{ flex: 1, minHeight: 152, justifyContent: 'flex-end', backgroundColor: FIXED.darkroom }}>{!!p.cover && <Image source={{ uri: p.cover }} contentFit="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />}<View style={{ backgroundColor: FIXED.shade, padding: 10 }}><T b c={FIXED.white} numberOfLines={3}>{named(p.title)}</T></View></View></View>
      <T c={l.soft}>{w.scan}</T>
      <Btn wide icon="logo-whatsapp" title={w.wa} onPress={p.whatsapp} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{row('share-outline', w.more, p.more)}{row('download-outline', w.save, p.save)}{row('paper-plane-outline', w.tg, p.telegram)}{row('tv-outline', w.tv, p.tv)}</View>
      <T k="fine" selectable>{p.link.replace(/^https?:\/\//, '')}</T>
      {!!p.note && <T accessibilityLiveRegion="polite">{p.note}</T>}
    </Inside></Sheet>
  );
}

export type Set = { id: string; name: string; on: boolean };
export function TvPick({ close, signedIn, sets, lost, again, send, sending, sent, bad, connect, signIn, locked }: { close: () => void; signedIn: boolean; /** Null while they are looked up. */ sets: Set[] | null; lost: string | null; again: () => void; send: (id: string) => void; sending: string | null; sent: string | null; bad: string | null; connect: () => void; signIn: () => void; locked: boolean }) {
  const w = useW(), l = useLook();
  const body = !signedIn ? <><T style={{ fontSize: 18, lineHeight: 26 }}>{w.tvIn}</T><Btn title={w.signIn} onPress={signIn} style={{ alignSelf: 'flex-start' }} /></>
    : lost ? <><T accessibilityRole="alert">{lost}</T><Btn title={w.retry} onPress={again} style={{ alignSelf: 'flex-start' }} /></>
    : !sets ? <ActivityIndicator color={l.pink} style={{ alignSelf: 'flex-start', marginVertical: 14 }} />
    : !sets.length ? <><T style={{ fontSize: 18, lineHeight: 26 }}>{w.none}</T><Btn title={w.connect} onPress={connect} style={{ alignSelf: 'flex-start' }} /></>
    : <>{sets.map((d) => <Pressable key={d.id} disabled={!!sending} accessibilityRole="button" accessibilityLabel={w.send(d.name)} onPress={() => { feel('press'); send(d.id); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, opacity: pressed || (sending && sending !== d.id) ? 0.5 : 1 })}><View style={{ width: 74, height: 44, borderRadius: 4, borderWidth: 3, borderColor: l.edge, backgroundColor: d.on ? FIXED.darkroom : l.hollow, alignItems: 'center', justifyContent: 'center' }}>{sending === d.id ? <ActivityIndicator color={l.pink} /> : d.on && <Ionicons name="play" size={18} color={FIXED.white} />}</View><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{d.name}</T>{d.on && <T c={l.good}>{w.on}</T>}</View></Pressable>)}{!!sent && <T accessibilityLiveRegion="polite" c={l.good}>{w.sent(sent)}</T>}{!!bad && <T accessibilityRole="alert" c={l.red}>{bad}</T>}<Btn tone="text" title={w.connect} onPress={connect} style={{ alignSelf: 'flex-start' }} /></>;
  return <Sheet over fit open onClose={locked ? () => {} : close} title={w.tvTitle} closeLabel={w.close}><Inside>{body}</Inside></Sheet>;
}
