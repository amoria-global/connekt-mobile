/** The phone and the TV: one camera that reads what a TV shows, the TVs of an account, and the bill of a stream a TV wants to open. */
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '@/store/language';
import { NIGHT } from '@/theme/look';
import { named } from '../home/parts';
import { Ask, Brackets, Btn, Field, FIXED, Missing, Pen, Round, Shape, T, useLook } from '../kit';
import { Page, useWhen } from '../page';
import { Dark } from './Room';

const W = {
  en: { back: 'Back', scan: 'Show it your {screen}', line: 'The Connekyt app on your TV shows a code. Hold your phone in front of it.', may: 'May we use the {camera}?', mayLine: 'Only to read the code on your TV. Nothing is filmed or kept.', yes: 'Use the camera', settings: 'Open the settings', type: 'Type the code instead', typed: 'The code on your TV', go: 'Connect', busy: 'Connecting', done: 'Your TV is {connected}', doneLine: 'From now on you can send a live to it.', failed: 'That did not work', again: 'Try again',
    title: 'Your big {screens}', sub: 'Send a live to a big screen and watch it with everybody at home.', add: 'Connect a TV', pay: 'Pay for what is on a TV', payLine: 'Scan the code beside the show.', none: 'No TV yet. Open the Connekyt app on your TV, then scan the code it shows.', on: 'On now', seen: (d: string) => `Last used ${d}`, since: (d: string) => `Connected on ${d}`, off: (n: string) => `Disconnect ${n}`, sure: (n: string) => `Disconnect ${n}?`, sureLine: 'It can no longer be reached from your account. You can connect it again at any time.', offYes: 'Disconnect it', keep: 'Keep it', missing: 'Your TVs could not be loaded.',
    bill: 'One {pass}, for the TV', billLine: 'You pay here on your phone. The TV opens by itself a few seconds later.', show: 'This show', free: 'Free', payNow: (p: string) => `Pay ${p}`, other: 'Scan another code', sent: 'Now look {there}', sentLine: 'Once your payment is through, the show opens there by itself. You can close this.', close: 'Done', not: 'Passes cannot be bought in this app.' },
  fr: { back: 'Retour', scan: 'Visez la {télé}', line: 'L’application Connekyt de votre télé affiche un code. Tenez votre téléphone devant.', may: 'Pouvons-nous utiliser la {caméra} ?', mayLine: 'Seulement pour lire le code de votre télé. Rien n’est filmé ni gardé.', yes: 'Utiliser la caméra', settings: 'Ouvrir les réglages', type: 'Écrire le code', typed: 'Le code sur votre télé', go: 'Relier', busy: 'Un instant', done: 'Votre télé est {reliée}', doneLine: 'Vous pouvez maintenant y envoyer un direct.', failed: 'Ça n’a pas marché', again: 'Réessayer',
    title: 'Vos {télés}', sub: 'Envoyez un direct sur un grand écran et regardez-le avec toute la maison.', add: 'Relier une télé', pay: 'Payer pour ce qui passe sur une télé', payLine: 'Scannez le code à côté du spectacle.', none: 'Pas encore de télé. Ouvrez l’application Connekyt sur votre télé, puis scannez le code affiché.', on: 'Allumée', seen: (d: string) => `Utilisée le ${d}`, since: (d: string) => `Reliée le ${d}`, off: (n: string) => `Détacher ${n}`, sure: (n: string) => `Détacher ${n} ?`, sureLine: 'Elle n’est plus accessible depuis votre compte. Vous pourrez la relier à nouveau.', offYes: 'La détacher', keep: 'La garder', missing: 'Vos télés n’ont pas pu être chargées.',
    bill: 'Un {billet} pour la télé', billLine: 'Vous payez ici, sur votre téléphone. La télé s’ouvre toute seule quelques secondes après.', show: 'Ce spectacle', free: 'Gratuit', payNow: (p: string) => `Payer ${p}`, other: 'Scanner un autre code', sent: 'Regardez votre {télé}', sentLine: 'Dès que le paiement est passé, le spectacle s’y ouvre tout seul. Vous pouvez fermer.', close: 'Terminé', not: 'On ne peut pas acheter de pass dans cette application.' },
  es: { back: 'Atrás', scan: 'Apunta a la {tele}', line: 'La aplicación Connekyt de tu tele muestra un código. Pon tu teléfono delante.', may: '¿Podemos usar la {cámara}?', mayLine: 'Solo para leer el código de tu tele. No se graba ni se guarda nada.', yes: 'Usar la cámara', settings: 'Abrir los ajustes', type: 'Escribir el código', typed: 'El código de tu tele', go: 'Conectar', busy: 'Un momento', done: 'Tu tele está {conectada}', doneLine: 'Ahora puedes enviarle un directo.', failed: 'No funcionó', again: 'Intentar otra vez',
    title: 'Tus {teles}', sub: 'Envía un directo a una pantalla grande y míralo con todos en casa.', add: 'Conectar una tele', pay: 'Pagar lo que se ve en una tele', payLine: 'Escanea el código junto al espectáculo.', none: 'Aún no hay tele. Abre la aplicación Connekyt en tu tele y escanea el código que muestra.', on: 'Encendida', seen: (d: string) => `Usada el ${d}`, since: (d: string) => `Conectada el ${d}`, off: (n: string) => `Desconectar ${n}`, sure: (n: string) => `¿Desconectar ${n}?`, sureLine: 'Ya no se podrá usar desde tu cuenta. Puedes conectarla otra vez cuando quieras.', offYes: 'Desconectarla', keep: 'Dejarla', missing: 'No se pudieron cargar tus teles.',
    bill: 'Un {pase} para la tele', billLine: 'Pagas aquí, en tu teléfono. La tele se abre sola unos segundos después.', show: 'Este espectáculo', free: 'Gratis', payNow: (p: string) => `Pagar ${p}`, other: 'Escanear otro código', sent: 'Mira tu {tele}', sentLine: 'En cuanto pase el pago, el espectáculo se abre allí solo. Puedes cerrar esto.', close: 'Listo', not: 'No se pueden comprar pases en esta aplicación.' },
};
const useW = () => W[useLanguage((s) => s.language)];

/** A TV set, standing on its feet, with whatever is on it. */
export function TvSet({ width, lit, children }: { width: number; lit?: boolean; children?: ReactNode }) {
  return <View style={{ width, alignItems: 'center' }}><View style={{ width, height: width * 0.58, borderRadius: 5, borderWidth: Math.max(2, width / 46), borderColor: FIXED.onDarkSoft, backgroundColor: lit ? FIXED.steel[1] : FIXED.film, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>{children}</View><View style={{ flexDirection: 'row', justifyContent: 'space-between', width: width * 0.62 }}><View style={{ width: width / 40 + 2, height: width / 14, backgroundColor: FIXED.onDarkSoft, transform: [{ rotate: '22deg' }] }} /><View style={{ width: width / 40 + 2, height: width / 14, backgroundColor: FIXED.onDarkSoft, transform: [{ rotate: '-22deg' }] }} /></View></View>;
}

/** The camera that reads the code of a TV. */
export function Scan({ back, read, type, state, bad, again }: { back: () => void; read: (text: string) => void; /** The code can be written too. */ type?: boolean; state: 'scan' | 'busy' | 'done' | 'bad'; bad?: string | null; again: () => void }) {
  const w = useW(), safe = useSafeAreaInsets(), [may, ask] = useCameraPermissions(), [typing, setTyping] = useState(false), [code, setCode] = useState(''), seen = (r: BarcodeScanningResult) => read(r.data);
  const words = (head: string, line?: string | null) => <><Pen k="h2" plain={FIXED.white} text={head} />{!!line && <T c={FIXED.onDark} style={{ fontSize: 18, lineHeight: 25 }}>{line}</T>}</>;
  return (
    <Dark><View style={{ flex: 1, backgroundColor: NIGHT.page }}>
      {state === 'scan' && !typing && may?.granted && <><CameraView style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={seen} /><View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '18%', alignItems: 'center' }}><Brackets color={FIXED.white} arm={34} thick={4}><View style={{ width: 250, height: 250 }} /></Brackets></View></>}
      <View style={{ paddingTop: safe.top + 8, paddingHorizontal: 14 }}><Round dark icon="arrow-back" label={w.back} onPress={back} /></View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View accessibilityLiveRegion="polite" style={{ gap: 12, paddingHorizontal: 20, paddingTop: 22, paddingBottom: Math.max(safe.bottom, 16) + 10, backgroundColor: state === 'scan' && may?.granted && !typing ? FIXED.shade : undefined }}>
          {state === 'busy' ? <><ActivityIndicator color={FIXED.white} style={{ alignSelf: 'flex-start' }} /><T b c={FIXED.white} style={{ fontSize: 20 }}>{w.busy}</T></>
            : state === 'done' ? <><TvSet width={210} lit><Ionicons name="checkmark" size={58} color={NIGHT.good} /></TvSet>{words(w.done, w.doneLine)}</>
            : state === 'bad' ? <>{words(w.failed, bad)}<Btn title={w.again} onPress={again} style={{ alignSelf: 'flex-start' }} /></>
            : typing ? <><Field label={w.typed} value={code} onChange={setCode} autoCapitalize="characters" autoCorrect={false} autoFocus /><Btn wide title={w.go} onPress={code.trim() ? () => read(code) : undefined} /></>
            : !may ? <ActivityIndicator color={FIXED.white} />
            : !may.granted ? <>{words(w.may, w.mayLine)}<Btn title={may.canAskAgain ? w.yes : w.settings} onPress={() => { if (may.canAskAgain) void ask(); else Linking.openSettings().catch(() => undefined); }} style={{ alignSelf: 'flex-start' }} /></>
            : <>{words(w.scan, w.line)}{!!bad && <T accessibilityRole="alert" c={NIGHT.wait}>{bad}</T>}</>}
          {type && !typing && state === 'scan' && !!may && <Btn tone="text" title={w.type} onPress={() => setTyping(true)} style={{ alignSelf: 'flex-start' }} />}
        </View>
      </KeyboardAvoidingView>
    </View></Dark>
  );
}

export type TvRow = { id: string; name: string; on: boolean; seen?: string; since?: string };
export function Sets({ list, lost, again, add, pay, remove }: { list: TvRow[] | null; lost: boolean; again: () => Promise<unknown> | void; add: () => void; pay: () => void; remove: (id: string) => Promise<void> }) {
  const w = useW(), l = useLook(), when = useWhen(), [ask, setAsk] = useState<TvRow | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  const day = (d?: string) => (d && !Number.isNaN(Date.parse(d)) ? when(d, undefined, true) : '');
  return (
    <Page onRefresh={again}>
      <View style={{ gap: 6, paddingBottom: 20 }}><Pen text={w.title} /><T c={l.soft} style={{ fontSize: 17, lineHeight: 24 }}>{w.sub}</T></View>
      {lost ? <Missing say={w.missing} again={w.again} onAgain={() => void again()} /> : !list ? <View style={{ gap: 14 }}><Shape h={80} /><Shape h={80} /></View>
        : !list.length ? <View style={{ gap: 18 }}><TvSet width={220} /><T style={{ fontSize: 18, lineHeight: 26 }}>{w.none}</T></View>
        : <View>{list.map((d, i) => <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: l.rule }}><TvSet width={92} lit={d.on}>{d.on && <Ionicons name="play" size={20} color={FIXED.white} />}</TvSet><View style={{ flex: 1 }}><T b style={{ fontSize: 19, lineHeight: 24 }}>{d.name}</T><T c={d.on ? l.good : l.soft}>{d.on ? w.on : day(d.seen) ? w.seen(day(d.seen)) : day(d.since) ? w.since(day(d.since)) : ''}</T></View><Round icon="close" label={w.off(d.name)} onPress={() => { setBad(false); setAsk(d); }} /></View>)}</View>}
      <View style={{ gap: 20, paddingTop: 26 }}><Btn title={w.add} icon="scan-outline" onPress={add} style={{ alignSelf: 'flex-start' }} />
        <Pressable accessibilityRole="button" onPress={pay} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, opacity: pressed ? 0.6 : 1 })}><Ionicons name="ticket-outline" size={26} color={l.pinkInk} /><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{w.pay}</T><T c={l.soft}>{w.payLine}</T></View><Ionicons name="chevron-forward" size={20} color={l.mute} /></Pressable></View>
      <Ask open={!!ask} title={ask ? w.sure(ask.name) : ''} line={bad ? w.failed : w.sureLine} yes={w.offYes} no={w.keep} busy={busy} onClose={() => setAsk(null)} onYes={() => { if (!ask) return; setBusy(true); setBad(false); remove(ask.id).then(() => setAsk(null), () => setBad(true)).finally(() => setBusy(false)); }} />
    </Page>
  );
}

/** What a TV wants to open, and what it costs. */
export function Bill({ title, src, price, lost, back, done, pay, other, sent, may }: { title: string | null; src?: string | null; /** Null when it costs nothing. */ price: string | null; lost: string | null; back: () => void; done: () => void; pay: () => void; other: () => void; sent: boolean; may: boolean }) {
  const w = useW(), safe = useSafeAreaInsets();
  return (
    <Dark><View style={{ flex: 1, backgroundColor: NIGHT.page, paddingTop: safe.top + 8, paddingBottom: Math.max(safe.bottom, 16) + 8 }}>
      <View style={{ paddingHorizontal: 14 }}><Round icon="arrow-back" label={w.back} onPress={back} /></View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20, gap: 14 }}>
        {lost ? <><T k="h2">{w.failed}</T><T>{lost}</T></> : <>
          <View style={{ alignItems: 'center', paddingBottom: 14 }}><TvSet width={290} lit>{src ? <Image source={{ uri: src }} contentFit="cover" style={{ width: '100%', height: '100%' }} /> : title == null ? <ActivityIndicator color={FIXED.white} /> : null}{!sent && title != null && <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: FIXED.shade }}><Ionicons name="lock-closed" size={38} color={FIXED.white} /></View>}</TvSet></View>
          <Pen k="h1" text={sent ? w.sent : w.bill} />{title != null && <T b style={{ fontSize: 21, lineHeight: 27 }}>{title ? named(title) : w.show}</T>}<T style={{ fontSize: 18, lineHeight: 26 }}>{sent ? w.sentLine : may ? w.billLine : w.not}</T></>}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, gap: 8 }}>{sent || !may ? <Btn wide title={w.close} onPress={done} /> : !lost && title != null && <Btn wide title={price ? w.payNow(price) : w.free} onPress={pay} />}<Btn tone="text" title={w.other} onPress={other} style={{ alignSelf: 'center' }} /></View>
    </View></Dark>
  );
}
