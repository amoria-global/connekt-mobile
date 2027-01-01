/** The live room, always dark: the light of the picture falls into it, and everybody who speaks gets a seat in the front row. Playing, sending and paying stay in the screens that use it. */
import { memo, useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { ActivityIndicator, Animated as RNAnimated, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { GiftLine } from '@/features/streams/gifting/GiftBar';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { NIGHT } from '@/theme/look';
import { named } from '../home/parts';
import { Btn, F, feel, Field, FIXED, LookProvider, Pen, Round, Sheet, T, useLook } from '../kit';
import { useFrontWords } from '../words/front';
import { useHallWords } from '../words/hall';
import { Until } from '../hall/One';

const W = {
  en: { say: 'Say something', join: 'Write your name to join in', send: 'Send', film: 'Send a short film', gift: 'Gift', hide: 'Hide the messages', show: 'Show the messages', big: 'Full screen', mute: 'Sound off', loud: 'Sound on', give: 'Support with a donation', first: 'Be the first to say {hello}', firstLine: 'Everybody who is watching reads it at once.', hello: ['Hello from Kigali 👋', 'So beautiful ❤️', 'We are watching with you'], host: 'Host', react: (e: string) => `Send ${e}`, hold: 'Hold to report or hide', watching: (n: string) => `${n} watching`, phone: 'Your phone number', phoneWhy: 'The one you paid with, if you paid with your phone.', buy: 'Get a pass instead', gifts: 'Only the gifts', noGifts: 'No gifts yet', fresh: 'New messages', to: (n: string) => `Answering ${n}`, stop: 'Stop answering', back: 'The messages are coming back', gone: 'The messages do not load', retry: 'Try again', gifting: 'Your gift is from', giftLine: 'They see your name with the gift. You need no account.', video: 'Film' },
  fr: { say: 'Dites quelque chose', join: 'Écrivez votre nom pour participer', send: 'Envoyer', film: 'Envoyer un petit film', gift: 'Cadeau', hide: 'Masquer les messages', show: 'Afficher les messages', big: 'Plein écran', mute: 'Couper le son', loud: 'Remettre le son', give: 'Soutenir par un don', first: 'Dites {bonjour} en premier', firstLine: 'Tous ceux qui regardent le lisent aussitôt.', hello: ['Bonjour de Kigali 👋', 'Magnifique ❤️', 'Nous regardons avec vous'], host: 'Hôte', react: (e: string) => `Envoyer ${e}`, hold: 'Maintenez pour signaler ou masquer', watching: (n: string) => `${n} regardent`, phone: 'Votre numéro de téléphone', phoneWhy: 'Celui avec lequel vous avez payé, si vous avez payé par téléphone.', buy: 'Prendre plutôt un pass', gifts: 'Seulement les cadeaux', noGifts: 'Pas encore de cadeau', fresh: 'Nouveaux messages', to: (n: string) => `Réponse à ${n}`, stop: 'Ne plus répondre', back: 'Les messages reviennent', gone: 'Les messages ne chargent pas', retry: 'Réessayer', gifting: 'De la part de qui', giftLine: 'Votre nom s’affiche avec le cadeau. Aucun compte n’est nécessaire.', video: 'Film' },
  es: { say: 'Di algo', join: 'Escribe tu nombre para participar', send: 'Enviar', film: 'Enviar un vídeo corto', gift: 'Regalo', hide: 'Ocultar los mensajes', show: 'Mostrar los mensajes', big: 'Pantalla completa', mute: 'Quitar el sonido', loud: 'Poner el sonido', give: 'Apoyar con una donación', first: 'Sé quien primero diga {hola}', firstLine: 'Todos los que miran lo leen al momento.', hello: ['Hola desde Kigali 👋', 'Qué bonito ❤️', 'Lo vemos con vosotros'], host: 'Anfitrión', react: (e: string) => `Enviar ${e}`, hold: 'Mantén pulsado para denunciar u ocultar', watching: (n: string) => `${n} mirando`, phone: 'Tu número de teléfono', phoneWhy: 'El que usaste para pagar, si pagaste con el teléfono.', buy: 'Mejor tomar un pase', gifts: 'Solo los regalos', noGifts: 'Aún no hay regalos', fresh: 'Mensajes nuevos', to: (n: string) => `Respondiendo a ${n}`, stop: 'Dejar de responder', back: 'Los mensajes vuelven', gone: 'Los mensajes no cargan', retry: 'Intentar otra vez', gifting: 'De parte de quién', giftLine: 'Ven tu nombre con el regalo. No necesitas cuenta.', video: 'Vídeo' },
};
export const useRoomSay = () => W[useLanguage((s) => s.language)];
export const Dark = ({ children }: { children: ReactNode }) => <LookProvider day={false}>{children}</LookProvider>;

/** The light of the picture in the room around it. */
export const Air = memo(function Air({ src }: { src?: ImageSource | number | string | null }) {
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', backgroundColor: NIGHT.page }}>{!!src && <Image source={typeof src === 'string' ? { uri: src } : src} blurRadius={38} contentFit="cover" style={{ position: 'absolute', left: -50, right: -50, top: 0, height: 560, opacity: 0.55 }} />}<LinearGradient colors={['rgba(5, 8, 16, 0.25)', NIGHT.page]} locations={[0, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 562 }} /></View>;
});

/** What lies over the moving picture: the way back, how many watch, the sound and the big screen. It fades by itself. */
export function Glass(p: { opacity: RNAnimated.Value; visible: boolean; live: boolean; viewerCount: number; muted: boolean; onBack: () => void; onToggleMute: () => void; onFullscreen: () => void; onDonate?: () => void; onTouch?: () => void; topRight?: ReactNode }) {
  const w = useRoomSay(), h = useHallWords(), { tr } = useSharedT(), pe = p.visible ? 'box-none' : 'none', by = (f: () => void) => () => { p.onTouch?.(); f(); };
  return (
    <RNAnimated.View pointerEvents={pe} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: p.opacity, justifyContent: 'space-between' }}>
      <LinearGradient pointerEvents="none" colors={[FIXED.shade, FIXED.veil, FIXED.veil, FIXED.shade]} locations={[0, 0.38, 0.62, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View pointerEvents={pe} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, padding: 10 }}><Round dark icon="arrow-back" label={tr('Back')} onPress={by(p.onBack)} />{p.live && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 3, backgroundColor: FIXED.live }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: FIXED.white }} /><T b c={FIXED.white}>{h.state.LIVE}</T></View>}{p.viewerCount > 0 && <View accessible accessibilityLabel={w.watching(p.viewerCount.toLocaleString('en-US'))} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="eye" size={17} color={FIXED.onDark} /><T b c={FIXED.onDark}>{p.viewerCount.toLocaleString('en-US')}</T></View>}<View style={{ flex: 1 }} pointerEvents="none" />{p.topRight}</View>
      <View pointerEvents={pe} style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 9, padding: 10 }}>{p.onDonate && <Round dark icon="heart-outline" label={w.give} onPress={by(p.onDonate)} />}<Round dark icon={p.muted ? 'volume-mute' : 'volume-high'} label={p.muted ? w.loud : w.mute} onPress={by(p.onToggleMute)} /><Round dark icon="expand" label={w.big} onPress={by(p.onFullscreen)} /></View>
    </RNAnimated.View>
  );
}

/** Who invites, and the two things a guest can always do: give something and send love. */
export function HostLine(p: { title: string; hostName?: string | null; hostImage?: string | null; live: boolean; viewerCount?: number | null; onGift?: () => void; onLike: () => void }) {
  return <Dark><HostIn {...p} /></Dark>;
}
function HostIn(p: Parameters<typeof HostLine>[0]) {
  const l = useLook(), w = useRoomSay(), name = p.hostName || p.title;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 }}>
      <View style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: l.fill, borderWidth: 2, borderColor: p.live ? FIXED.live : l.edge }}>{p.hostImage ? <Image source={{ uri: p.hostImage }} style={{ width: 46, height: 46 }} contentFit="cover" /> : <T b c={FIXED.white}>{name.charAt(0).toUpperCase()}</T>}</View>
      <View style={{ flex: 1 }}><T b numberOfLines={2} accessibilityRole="header" style={{ fontSize: 18, lineHeight: 22 }}>{named(p.title)}</T>{!!p.hostName && p.hostName !== p.title && <T numberOfLines={1} c={FIXED.onDarkSoft}>{[named(p.hostName), p.viewerCount ? w.watching(p.viewerCount.toLocaleString('en-US')) : ''].filter(Boolean).join(', ')}</T>}</View>
      {!!p.onGift && <Btn small icon="gift" title={w.gift} onPress={p.onGift} style={{ minHeight: 44 }} />}
      <Pressable accessibilityRole="button" accessibilityLabel={w.react('❤️')} onPress={() => { feel('press'); p.onLike(); }} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: FIXED.glass, borderWidth: 1, borderColor: FIXED.line, transform: [{ scale: pressed ? 0.88 : 1 }] })}><Ionicons name="heart" size={22} color={l.pink} /></Pressable>
    </View>
  );
}

export type Say = { id: string; name: string; face?: string; text: string; own?: boolean; host?: boolean; gift?: string | null; film?: ReactNode; /** Long press, for everybody else's words. */ hold?: () => void; answer?: () => void };
const TINTS = [NIGHT.navy, NIGHT.pinkInk, NIGHT.good, NIGHT.wait, FIXED.linen, FIXED.onDark], tint = (n: string) => TINTS[[...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0) % TINTS.length];
const Line = memo(function Line({ m, you, hostWord, hold }: { m: Say; you: string; hostWord: string; hold: string }) {
  const l = useLook(), calm = useReducedMotion();
  if (m.gift) return <Animated.View entering={calm ? undefined : FadeInDown.duration(260)}><Pressable onLongPress={m.hold} accessibilityHint={m.hold ? hold : undefined} style={{ paddingVertical: 5 }}><T b c={l.pinkInk}>{named(m.name)}</T><GiftLine giftMeta={m.gift} fallback={m.text} /></Pressable></Animated.View>;
  return (
    <Animated.View entering={calm ? undefined : FadeInDown.duration(200)}>
      <Pressable onPress={m.answer} onLongPress={m.hold} delayLongPress={300} accessibilityHint={m.hold ? hold : undefined} style={({ pressed }) => ({ flexDirection: 'row', gap: 10, paddingVertical: 7, minHeight: 44, opacity: pressed && (m.hold || m.answer) ? 0.6 : 1 })}>
        <View style={{ width: 32, height: 32, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: l.hollow }}>{m.face ? <Image source={{ uri: m.face }} style={{ width: 32, height: 32 }} contentFit="cover" /> : <T b c={tint(m.name)}>{m.name.charAt(0).toUpperCase()}</T>}</View>
        <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T b c={m.own ? l.ink : tint(m.name)} numberOfLines={1} style={{ flexShrink: 1 }}>{m.own ? you : named(m.name)}</T>{m.host && <View style={{ borderRadius: 3, paddingHorizontal: 7, backgroundColor: FIXED.live }}><T k="fine" b c={FIXED.white}>{hostWord}</T></View>}</View>{!!m.text && <T style={{ fontSize: 17, lineHeight: 23 }}>{m.text}</T>}{m.film}</View>
      </Pressable>
    </Animated.View>
  );
});

/** The front row: the last ones who spoke, each in a seat. Yours is the one in the middle of the frame, and a touch on it sends love. */
export function FrontRow({ says, onLove }: { says: Say[]; onLove: () => void }) {
  const l = useLook(), c = useFrontWords(), people = useMemo(() => { const seen = new Map<string, Say>(); for (let i = says.length - 1; i >= 0 && seen.size < 5; i--) if (!says[i].own && !seen.has(says[i].name)) seen.set(says[i].name, says[i]); return [...seen.values()]; }, [says]);
  const seat = (key: string, inside: ReactNode, mine?: boolean) => <View key={key} style={{ width: 40, alignItems: 'center' }}><View style={{ width: 30, height: 30, borderRadius: 15, overflow: 'hidden', zIndex: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: mine ? l.pink : l.hollow }}>{inside}</View><View style={{ marginTop: -7, width: 38, height: 18, borderTopLeftRadius: 9, borderTopRightRadius: 9, backgroundColor: mine ? FIXED.darkroom : FIXED.steel[0], borderWidth: 1, borderBottomWidth: 0, borderColor: mine ? l.pink : l.edge }} /></View>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={c.mine} hitSlop={6} onPress={() => { feel('press'); onLove(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.92 : 1 }] })}>{seat('me', <Ionicons name="heart" size={16} color={FIXED.white} />, true)}</Pressable>
      <View accessible accessibilityLabel={people.length ? `${c.row}: ${people.map((p) => named(p.name)).join(', ')}` : c.row} style={{ flexDirection: 'row', gap: 3 }}>{people.map((p) => seat(p.name, p.face ? <Image source={{ uri: p.face }} style={{ width: 30, height: 30 }} contentFit="cover" /> : <T b c={tint(p.name)}>{p.name.charAt(0).toUpperCase()}</T>))}{Array.from({ length: Math.max(0, 5 - people.length) }, (_, i) => seat(`free${i}`, null))}</View>
    </View>
  );
}

export type TalkView = {
  says: Say[]; /** Without it there is no front row: the host sees the messages alone. */ love?: () => void; open: boolean; toggle?: () => void; emojis: string[]; react: (e: string) => void; floats?: ReactNode; draft: string; setDraft: (v: string) => void; send: () => void; sending: boolean; film?: () => void; filming?: boolean; may: boolean; bad?: string | null; bottom: number;
  gifts?: { on: boolean; toggle: () => void }; reply?: { name: string; stop: () => void } | null; /** What the messages come through: nothing is said while it is well. */ line?: 'ok' | 'back' | 'gone'; again?: () => void;
};
/** The messages, the front row, and the field one writes in. */
export function Talk({ s, input }: { s: TalkView; input?: Ref<TextInput> }) {
  return <Dark><TalkIn s={s} input={input} /></Dark>;
}
function TalkIn({ s, input }: { s: TalkView; input?: Ref<TextInput> }) {
  const w = useRoomSay(), c = useFrontWords(), l = useLook(), roll = useRef<ScrollView>(null), stuck = useRef(true), [away, setAway] = useState(false), last = s.says[s.says.length - 1]?.id, ready = !s.sending && !!s.draft.trim();
  useEffect(() => { if (!stuck.current) return undefined; const t = setTimeout(() => roll.current?.scrollToEnd({ animated: true }), 60); return () => clearTimeout(t); }, [last, s.open]);
  return (
    <View style={{ flex: 1 }}>
      {!!s.love && !!s.toggle && <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderColor: FIXED.line }}><FrontRow says={s.says} onLove={s.love} /><View style={{ flexDirection: 'row' }}>{s.gifts && s.open && <Round icon={s.gifts.on ? 'gift' : 'gift-outline'} label={w.gifts} onPress={s.gifts.toggle} />}<Round icon={s.open ? 'chevron-down' : 'chevron-up'} label={s.open ? w.hide : w.show} onPress={s.toggle} /></View></View>}
      {s.open ? <View style={{ flex: 1 }}>
        {s.floats}
        <ScrollView ref={roll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 16, paddingVertical: 8 }} scrollEventThrottle={100}
          /* Somebody who scrolled up is reading. New messages do not pull them down again. */
          onScroll={({ nativeEvent: e }) => { stuck.current = e.contentOffset.y + e.layoutMeasurement.height > e.contentSize.height - 60; setAway(!stuck.current); }}>
          {s.says.length ? s.says.map((m) => <Line key={m.id} m={m} you={c.you} hostWord={w.host} hold={w.hold} />) : s.gifts?.on ? <T c={FIXED.onDarkSoft}>{w.noGifts}</T> : <View style={{ gap: 8, paddingBottom: 6 }}><Pen k="h3" text={w.first} /><T c={FIXED.onDarkSoft}>{w.firstLine}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>{w.hello.map((x) => <Btn key={x} small tone="glass" title={x} onPress={() => s.setDraft(x)} style={{ minHeight: 44 }} />)}</View></View>}
        </ScrollView>
        {away && s.says.length > 0 && <View style={{ position: 'absolute', alignSelf: 'center', bottom: 118, zIndex: 4 }}><Btn small tone="navy" icon="arrow-down" title={w.fresh} onPress={() => { stuck.current = true; setAway(false); roll.current?.scrollToEnd({ animated: true }); }} /></View>}
        {s.line && s.line !== 'ok' && <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 }}><T c={NIGHT.wait} style={{ flex: 1 }}>{s.line === 'back' ? w.back : w.gone}</T>{s.line === 'gone' && <Btn small tone="text" title={w.retry} onPress={s.again} />}</View>}
        {!!s.reply && <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8 }}><T b c={NIGHT.pinkInk} numberOfLines={1} style={{ flex: 1 }}>{w.to(named(s.reply.name))}</T><Round icon="close" label={w.stop} onPress={s.reply.stop} /></View>}
        {!!s.bad && <T c={l.red} accessibilityRole="alert" style={{ paddingHorizontal: 16, paddingBottom: 4 }}>{s.bad}</T>}
        {s.emojis.length > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12 }}>{s.emojis.map((e) => <Pressable key={e} accessibilityRole="button" accessibilityLabel={w.react(e)} onPress={() => { feel(); s.react(e); }} style={({ pressed }) => ({ flex: 1, minWidth: 44, height: 46, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 1.3 : 1 }] })}><T style={{ fontSize: 26, lineHeight: 34 }}>{e}</T></Pressable>)}</View>}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 4, paddingBottom: Math.max(s.bottom, 10) }}>
          {!!s.film && (s.filming ? <View style={{ width: 44, height: 46, justifyContent: 'center' }}><ActivityIndicator color={l.pink} /></View> : <Round icon="videocam-outline" label={w.film} onPress={s.sending ? undefined : s.film} />)}
          <TextInput ref={input} value={s.draft} onChangeText={s.setDraft} editable={!s.sending} placeholder={s.may ? w.say : w.join} placeholderTextColor={FIXED.onDarkSoft} accessibilityLabel={w.say} returnKeyType="send" onSubmitEditing={s.send} maxFontSizeMultiplier={1.6} style={{ flex: 1, minHeight: 46, borderRadius: 23, paddingHorizontal: 18, paddingVertical: 10, backgroundColor: FIXED.glass, borderWidth: 1, borderColor: FIXED.line, color: FIXED.white, fontFamily: F.text, fontSize: 17 }} />
          <Pressable disabled={!ready} accessibilityRole="button" accessibilityState={{ disabled: !ready }} accessibilityLabel={w.send} onPress={() => { feel('press'); s.send(); }} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: ready ? l.pink : FIXED.glass }}>{s.sending ? <ActivityIndicator color={FIXED.white} /> : <Ionicons name="arrow-up" size={23} color={ready ? FIXED.white : FIXED.onDarkSoft} />}</Pressable>
        </View>
      </View> : null}
    </View>
  );
}

export type CurtainKind = 'checking' | 'soon' | 'waiting' | 'starting' | 'paused' | 'ended' | 'pass' | 'code' | 'taken' | 'line' | 'off';
/** What the room says when there is no picture to see: in the picture itself, or as the whole page before and after the show. */
export function Curtain({ kind, title, children, busy, small, starts, onZero }: { kind: CurtainKind; title?: string; children?: ReactNode; busy?: boolean; small?: boolean; starts?: number | null; onZero?: () => void }) {
  const c = useFrontWords(), [head, line] = c[kind] as [string, string];
  return <Dark><View accessibilityLiveRegion="polite" style={{ gap: small ? 8 : 14, alignItems: small ? 'center' : 'flex-start' }}>{!!title && <T b c={FIXED.onDark} numberOfLines={2} style={{ fontSize: 18 }}>{named(title)}</T>}{busy && <ActivityIndicator color={FIXED.white} />}<Pen k={small ? 'h3' : 'h1'} plain={FIXED.white} center={small} text={head} /><T c={FIXED.onDark} style={{ textAlign: small ? 'center' : 'left', fontSize: small ? 16 : 18, lineHeight: small ? 22 : 26 }}>{line}</T>{starts != null && <Until at={starts} onZero={onZero} />}{children}</View></Dark>;
}
/** The page before the doors open and after they close. */
export function Foyer({ kind, src, title, back, busy, starts, onZero, children }: { kind: CurtainKind; src?: ImageSource | number | string | null; title: string; back: () => void; busy?: boolean; starts?: number | null; onZero?: () => void; children?: ReactNode }) {
  const { tr } = useSharedT();
  return (
    <View style={{ flex: 1, backgroundColor: NIGHT.page }}>
      {!!src && <Image source={typeof src === 'string' ? { uri: src } : src} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" transition={220} />}
      <LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.shade, FIXED.deep]} locations={[0, 0.25, 0.55, 0.85]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: 20, paddingTop: 220, paddingBottom: 46 }}><Curtain kind={kind} title={title} busy={busy} starts={starts} onZero={onZero}>{children}</Curtain></ScrollView>
      <View style={{ position: 'absolute', top: 54, left: 14 }}><Round dark icon="arrow-back" label={tr('Back')} onPress={back} /></View>
    </View>
  );
}

/** Who is watching: a name and an email, and with a paid pass the number it was paid with. */
export function Who({ open, close, paid, gift, name, setName, mail, setMail, phone, busy, bad, go, buy }: { open: boolean; close: () => void; paid: boolean; gift: boolean; name: string; setName: (v: string) => void; mail: string; setMail: (v: string) => void; phone?: ReactNode; busy: boolean; bad?: string | null; go: () => void; buy?: () => void }) {
  const c = useFrontWords(), w = useRoomSay(), [tried, setTried] = useState(false), nameOk = name.trim().length > 1, mailOk = /\S+@\S+\.\S+/.test(mail);
  return <Dark><Sheet over open={open} onClose={busy ? () => {} : close} title={gift && !paid ? w.gifting : c.who.title} closeLabel={c.who.close} fit><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 16 }}><T>{gift && !paid ? w.giftLine : c.who.line}</T><Field label={c.who.name} value={name} onChange={setName} autoCapitalize="words" autoComplete="name" wrong={tried && !nameOk ? c.who.needName : undefined} /><Field label={c.who.mail} value={mail} onChange={setMail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" wrong={tried && !mailOk ? c.who.badMail : undefined} />{paid && <View style={{ gap: 6 }}><T k="label">{w.phone}</T>{phone}<T k="fine">{w.phoneWhy}</T></View>}{!!bad && <T c={NIGHT.red} accessibilityRole="alert">{bad}</T>}<Btn wide busy={busy} title={c.who.go} onPress={() => { setTried(true); if (nameOk && mailOk) go(); }} />{!!buy && <Btn tone="text" title={w.buy} onPress={buy} style={{ alignSelf: 'center' }} />}</ScrollView></Sheet></Dark>;
}
/** The pass is in use somewhere else. */
export function Taken({ open, close, busy, again }: { open: boolean; close: () => void; busy: boolean; again: () => void }) {
  const c = useFrontWords(), [head, line] = c.taken;
  return <Dark><Sheet over open={open} onClose={busy ? () => {} : close} title={head} closeLabel={c.who.close} fit><View style={{ paddingHorizontal: 20, paddingBottom: 24, gap: 16 }}><T style={{ fontSize: 18, lineHeight: 26 }}>{line}</T><Btn wide busy={busy} title={c.here} onPress={again} /></View></Sheet></Dark>;
}

const M = {
  en: { title: 'This {live}', tv: 'Watch on a TV', qr: 'Share it', invite: 'Invite somebody to wish', refresh: 'Load the picture again', rate: 'Say how it was', report: 'Report this live', close: 'Close', live: 'Live' },
  fr: { title: 'Ce {direct}', tv: 'Regarder sur une télé', qr: 'Le partager', invite: 'Inviter quelqu’un à écrire', refresh: 'Recharger l’image', rate: 'Dire comment c’était', report: 'Signaler ce direct', close: 'Fermer', live: 'En direct' },
  es: { title: 'Este {directo}', tv: 'Verlo en una tele', qr: 'Compartirlo', invite: 'Invitar a alguien a escribir', refresh: 'Cargar la imagen otra vez', rate: 'Contar cómo fue', report: 'Denunciar este directo', close: 'Cerrar', live: 'En directo' },
};
export type MenuWay = 'tv' | 'qr' | 'invite' | 'refresh' | 'rate' | 'report';
const ICONS = { tv: 'tv-outline', qr: 'share-outline', invite: 'person-add-outline', refresh: 'refresh', rate: 'star-outline', report: 'flag-outline' } as const;
/** Everything one does once. The window closes first: an iPhone cannot open a second one beside it. */
export function RoomMenu({ open, close, ways }: { open: boolean; close: () => void; ways: Partial<Record<MenuWay, () => void>> }) {
  const m = M[useLanguage((s) => s.language)];
  return <Dark><Sheet over open={open} onClose={close} title={m.title} closeLabel={m.close} fit><View style={{ paddingHorizontal: 20, paddingBottom: 24 }}>{(Object.keys(ICONS) as MenuWay[]).filter((k) => ways[k]).map((k, i) => <Pressable key={k} accessibilityRole="button" onPress={() => { close(); setTimeout(ways[k]!, 320); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 58, borderTopWidth: i ? 1 : 0, borderColor: NIGHT.rule, opacity: pressed ? 0.6 : 1 })}><Ionicons name={ICONS[k]} size={23} color={k === 'report' ? NIGHT.red : NIGHT.ink} /><T style={{ fontSize: 18, lineHeight: 24 }} c={k === 'report' ? NIGHT.red : undefined}>{m[k]}</T></Pressable>)}</View></Sheet></Dark>;
}
/** The live talk, or the wishes. */
export function RoomTabs({ value, onChange, wishes }: { value: 'live' | 'wishes'; onChange: (v: 'live' | 'wishes') => void; wishes: string }) {
  const m = M[useLanguage((s) => s.language)];
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 22, paddingHorizontal: 16 }}>{([['live', m.live], ['wishes', wishes]] as const).map(([k, say]) => <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: value === k }} onPress={() => { feel(); onChange(k); }} style={{ minHeight: 46, justifyContent: 'center' }}><T b={value === k} c={value === k ? FIXED.white : FIXED.onDarkSoft} style={{ fontSize: 17 }}>{say}</T><View style={{ height: 3, borderRadius: 2, marginTop: 3, backgroundColor: value === k ? NIGHT.pink : 'transparent' }} /></Pressable>)}</View>;
}
/** The code the host gave. */
export function CodeDoor({ code, setCode, go, busy, details }: { code: string; setCode: (v: string) => void; go: () => void; busy: boolean; details: () => void }) {
  const c = useFrontWords(), { tr } = useSharedT();
  return <Dark><View style={{ padding: 16, gap: 12 }}><Pen k="h3" text={c.code[0]} /><Field label={c.label} value={code} onChange={setCode} autoCapitalize="none" /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Btn title={c.go} busy={busy} onPress={code.trim() ? go : undefined} /><Btn tone="text" title={tr('View details')} onPress={details} /></View></View></Dark>;
}
