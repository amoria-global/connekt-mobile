/**
 * The table where a wish is made, on the event screen and on the wish screen: the cards of this very event, a camera, and an envelope for the
 * people who cannot come. What is chosen lies large above its few questions. While somebody writes, the front card fills in letter by letter;
 * when they rest, the server's print takes its place. Same as on the website (knockout, app/wishes/Table).
 *
 * `invites` false takes the envelope off the table (the host's switch). `via` marks wishes that came through a shared link.
 */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Button } from '@/components/ui/Button';
import { accountIdentity, loadGuestIdentity } from '@/features/events/guestIdentity';
import { useHand } from '@/hooks/useHand';
import { BrandedQr } from '@/features/qr/BrandedQrView';
import { useAuth } from '@/store/auth';
import { fontSize, fontWeight, fonts, makeStyles, radii, spacing } from '@/theme';
import { wishThings as T } from '@/theme/wishes';
import { pic } from '@/utils/pic';
import { saveQrToPhotos } from './saveQr';
import { useCards, type Design } from './useCards';
import { cardPreviewUrl, cardSampleUrl } from './WishCardFlow';
import { WishForm } from './WishForm';
import { sanitizeFrom, wishLink } from './wishPage';
import { useWishWords, type Way } from './words';

export interface WishEvent { id: string; title: string; photo?: string | null; day?: string }
const CAMERA = require('../../../assets/wishes/camera.webp');
export const HEART = require('../../../assets/wishes/heart.webp');

/** The pen is a thin letter, so it is set much larger than the words beside it; outside makeStyles, which would shrink it. */
const penHand = { fontFamily: 'AlexBrush', fontSize: 40 } as const;

/** A heading with one word by the pen: "Send your *love*". */
export function PenTitle({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const styles = useStyles();
  const hand = useHand();
  return (
    <Text style={[styles.title, style]} accessibilityRole="header" accessibilityLabel={text.replace(/\*/g, '')}>
      {text.split(/(\*[^*]+\*)/).map((p, i) => (p.startsWith('*') ? <Text key={i} style={[styles.pen, hand && penHand]}>{p.slice(1, -1)}</Text> : p))}
    </Text>
  );
}

export function WishTable({ event, invites = true, live = false, via, bare = false }: { event: WishEvent; invites?: boolean; live?: boolean; via?: 'invite'; /** Without its own panel round it, as on the wish screen. */ bare?: boolean }) {
  const styles = useStyles();
  const w = useWishWords();
  const cards = useCards(event.id);
  const [way, setWay] = useState<Way>('card');
  const [front, setFront] = useState(0);
  const [draft, setDraft] = useState({ name: '', message: '' });
  const ways: Way[] = invites ? ['card', 'video', 'invite'] : ['card', 'video'];
  return (
    <View style={bare ? styles.bare : styles.table} testID="wish-table">
      <PenTitle text={live ? w.titleLive : w.title} />
      <Text style={styles.line}>{w.line}</Text>
      <View style={styles.ways} accessibilityRole="tablist">
        {ways.map((k) => (
          <Pressable key={k} onPress={() => setWay(k)} accessibilityRole="tab" accessibilityLabel={w.ways[k]} accessibilityState={{ selected: way === k }} style={({ pressed }) => [styles.way, way === k && styles.wayOn, pressed && styles.pressed]}>
            <Thing way={k} />
            <Text style={styles.wayText} numberOfLines={2}>{w.ways[k]}</Text>
          </Pressable>
        ))}
      </View>
      {way === 'card' ? <Fan event={event} designs={cards.designs} front={front} onFront={setFront} name={draft.name} message={draft.message} /> : null}
      {way === 'video' ? <Phone name={draft.name} /> : null}
      {way === 'invite' && invites ? <Invite event={event} name={draft.name} /> : <WishForm eventId={event.id} event={event} only={way === 'video' ? 'video' : 'card'} via={via} start={cards.designs[front]?.id} lines={cards.lines} initialName={draft.name} onDraft={setDraft} />}
    </View>
  );
}

/** The small thing on each of the three choices. */
function Thing({ way }: { way: Way }) {
  if (way === 'video') return <View style={t.box}><Image source={CAMERA} style={t.cam} contentFit="cover" contentPosition="top" /><View style={t.dot} /></View>;
  if (way === 'invite') return (
    <View style={t.box}>
      <LinearGradient colors={T.envelope} style={t.env}><Svg width="100%" height="100%" viewBox="0 0 56 38"><Path d="M0 0L28 22L56 0" fill={T.flapTop} opacity={0.55} /></Svg></LinearGradient>
      <Image source={HEART} style={t.heart} />
    </View>
  );
  return <View style={t.box}><View style={[t.card, t.rose]} /><View style={t.card}><View style={t.photo} /><View style={t.words}><View style={t.bar} /><View style={[t.bar, { width: '70%' }]} /></View></View></View>;
}

/** The cards of this event, one in front, two behind it, and all of them in a row to touch. */
function Fan({ event, designs, front, onFront, name, message }: { event: WishEvent; designs: Design[]; front: number; onFront: (i: number) => void; name: string; message: string }) {
  const styles = useStyles();
  const w = useWishWords();
  const hand = useHand();
  const [words, setWords] = useState<{ name: string; message: string } | null>(null);
  const [printed, setPrinted] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setWords(message.trim() ? { name: name.trim(), message: message.trim() } : null), message.trim() ? 1100 : 0);
    return () => clearTimeout(timer);
  }, [name, message]);
  const n = designs.length;
  const now = designs[front];
  const url = now && words ? cardPreviewUrl(event.id, now.id, words.name, words.message, 900) : null;
  const fresh = !!words && words.message === message.trim() && words.name === name.trim();
  const said = message.trim() || w.sample;
  const tone = now?.tone;
  const script = hand ? 'AlexBrush' : fonts.bold;
  return (
    <View style={styles.cards}>
      <View style={styles.fan}>
        {n > 2 ? <Pressable onPress={() => onFront((front + 2) % n)} accessible={false} style={[styles.card, styles.second]}><Image source={{ uri: cardSampleUrl(event.id, designs[(front + 2) % n].id) }} style={styles.fill} contentFit="cover" transition={200} /></Pressable> : null}
        {n > 1 ? <Pressable onPress={() => onFront((front + 1) % n)} accessible={false} style={[styles.card, styles.first]}><Image source={{ uri: cardSampleUrl(event.id, designs[(front + 1) % n].id) }} style={styles.fill} contentFit="cover" transition={200} /></Pressable> : null}
        <View style={[styles.card, styles.front, { backgroundColor: tone?.dark ? T.draftDark : T.draft }]} accessible accessibilityLabel={`${event.title}. ${said}`}>
          <View style={[styles.draft, { borderColor: tone?.rule ?? T.draftLine }]}>
            <View style={[styles.arch, { borderColor: tone?.rule ?? T.draftLine }]}>{event.photo ? <Image source={pic(event.photo, 256)} style={styles.fill} contentFit="cover" /> : null}</View>
            <View style={styles.said}>
              <Text style={[styles.draftTitle, { color: tone?.title ?? T.draftInk }]} numberOfLines={2}>{event.title.toUpperCase()}</Text>
              <Text style={{ color: tone?.ink ?? T.draftInk, fontFamily: script, fontSize: said.length > 120 ? 13 : said.length > 60 ? 17 : 23, textAlign: 'center' }} numberOfLines={5}>{said}</Text>
              <Text style={{ color: tone?.script ?? T.draftSign, fontFamily: script, fontSize: 17 }} numberOfLines={1}>{name.trim()}</Text>
            </View>
          </View>
          {now && !message.trim() ? <Image source={{ uri: cardSampleUrl(event.id, now.id, 640) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={220} /> : null}
          {url && fresh ? <Image key={url} source={{ uri: url }} style={[StyleSheet.absoluteFill, printed !== url && styles.unseen]} contentFit="cover" onLoad={() => setPrinted(url)} /> : null}
        </View>
      </View>
      {n > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {designs.map((d, i) => (
            <Pressable key={d.id} onPress={() => onFront(i)} accessibilityRole="button" accessibilityLabel={w.design(i + 1)} accessibilityState={{ selected: i === front }} style={[styles.small, i === front && styles.smallOn]}>
              <Image source={{ uri: cardSampleUrl(event.id, d.id) }} style={styles.fill} contentFit="cover" transition={150} recyclingKey={d.id} />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

function Phone({ name }: { name: string }) {
  const styles = useStyles();
  const hand = useHand();
  return (
    <View style={styles.phone}>
      <Image source={CAMERA} style={styles.fill} contentFit="cover" />
      <Text style={[styles.sign, { fontFamily: hand ? 'AlexBrush' : fonts.bold }]} numberOfLines={1}>{name.trim().split(' ')[0]}</Text>
    </View>
  );
}

function Invite({ event, name }: { event: WishEvent; name: string }) {
  const styles = useStyles();
  const w = useWishWords();
  const user = useAuth((s) => s.user);
  const account = accountIdentity(user);
  const [guest, setGuest] = useState('');
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (account) return;
    loadGuestIdentity().then((g) => setGuest(g.name ?? ''));
  }, [account]);
  // The sharer's first name goes in the link so the page can say who invited you.
  const link = wishLink(event.id, sanitizeFrom((account?.name ?? (name.trim() || guest)).split(' ')[0]));
  const share = async () => {
    setNote(null);
    try { await Share.share({ title: event.title, message: `${w.shareText(event.title)}\n${link}` }); } catch { /* dismissed */ }
  };
  const save = async () => {
    setSaving(true);
    setNote(null);
    try { setNote((await saveQrToPhotos(link, event.id)) ? w.saved : w.noAccess); } catch { setNote(w.noSave); } finally { setSaving(false); }
  };
  return (
    <View style={styles.invite}>
      <View style={styles.envelope}>
        <LinearGradient colors={T.envelopeBack} style={styles.envBack} />
        <LinearGradient colors={T.letter} style={styles.letter}>
          <Text style={styles.letterTitle} numberOfLines={2}>{event.title}</Text>
          <View style={styles.qr} accessible accessibilityRole="image" accessibilityLabel={w.qr}><BrandedQr value={link} eventId={event.id} size="100%" accessibilityLabel={w.qr} /></View>
          {event.day ? <Text style={styles.letterDay} numberOfLines={1}>{event.day}</Text> : null}
        </LinearGradient>
        <Svg style={styles.envFront} viewBox="0 0 320 190" preserveAspectRatio="none"><Path d="M0 0L165 118L0 190Z" fill={T.flapLeft} /><Path d="M320 0L155 118L320 190Z" fill={T.flapRight} /><Path d="M0 190L160 78L320 190Z" fill={T.envelope[0]} /></Svg>
        <Image source={HEART} style={styles.seal} />
      </View>
      <Text style={styles.heart}>{w.heart}</Text>
      <Button title={w.share} onPress={() => void share()} variant="accent" />
      <Button title={w.save} onPress={() => void save()} loading={saving} variant="outline" />
      <Text style={styles.line} accessibilityLiveRegion="polite">{note ?? w.inviteNote}</Text>
    </View>
  );
}

const t = StyleSheet.create({
  box: { width: 58, height: 52, alignItems: 'center', justifyContent: 'center' },
  card: { position: 'absolute', width: 50, height: 34, borderRadius: 5, borderWidth: 1.5, borderColor: T.cardGoldLine, backgroundColor: T.cardGold, flexDirection: 'row', padding: 4, gap: 4, transform: [{ rotate: '5deg' }] },
  rose: { backgroundColor: T.cardRose, borderColor: T.cardRoseLine, transform: [{ rotate: '-11deg' }, { translateX: -4 }, { translateY: -5 }] },
  photo: { width: 14, borderRadius: 2, backgroundColor: T.cardPhoto },
  words: { flex: 1, justifyContent: 'center', gap: 4 },
  bar: { height: 2, borderRadius: 1, backgroundColor: T.cardWords },
  cam: { width: 34, height: 52, borderRadius: 8, borderWidth: 2, borderColor: T.phone },
  dot: { position: 'absolute', right: 7, bottom: 1, width: 15, height: 15, borderRadius: 8, borderWidth: 3, borderColor: T.onRecord, backgroundColor: T.record },
  env: { width: 56, height: 38, borderRadius: 6, overflow: 'hidden' },
  heart: { position: 'absolute', width: 28, height: 28 },
});

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    table: { borderRadius: radii.xl, borderWidth: 1.5, borderColor: T.pink, backgroundColor: c.surface, padding: spacing.lg, gap: spacing.md },
    bare: { gap: spacing.md },
    title: { color: c.text, fontSize: 27, fontFamily: fonts.bold, textAlign: 'center' },
    pen: { color: c.accent },
    line: { color: c.textMuted, fontSize: fontSize.sm, textAlign: 'center' },
    ways: { flexDirection: 'row', gap: spacing.sm },
    way: { flex: 1, minHeight: 104, alignItems: 'center', justifyContent: 'flex-start', gap: spacing.xs, paddingVertical: spacing.sm, paddingHorizontal: 4, borderRadius: radii.lg, borderWidth: 1.5, borderColor: c.stroke, backgroundColor: c.well },
    wayOn: { borderColor: T.pink },
    wayText: { color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold, textAlign: 'center' },
    pressed: { opacity: 0.8 },
    cards: { gap: spacing.sm },
    fan: { width: '100%', aspectRatio: 1500 / 1130 },
    card: { position: 'absolute', left: '4%', top: '13%', width: '92%', aspectRatio: 1500 / 960, borderRadius: 14, overflow: 'hidden', backgroundColor: c.well },
    second: { transform: [{ rotate: '-9deg' }, { translateY: -18 }, { translateX: -8 }, { scale: 0.9 }] },
    first: { transform: [{ rotate: '6deg' }, { translateY: -16 }, { translateX: 8 }, { scale: 0.93 }] },
    front: { transform: [{ rotate: '-1.5deg' }] },
    fill: { width: '100%', height: '100%' },
    unseen: { opacity: 0 },
    draft: { flex: 1, margin: 8, padding: 8, flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderRadius: 7 },
    arch: { width: '41%', height: '100%', overflow: 'hidden', borderWidth: 1.5, borderTopLeftRadius: 90, borderTopRightRadius: 90 },
    said: { flex: 1, alignItems: 'center', gap: 6 },
    draftTitle: { fontSize: 11.5, fontFamily: fonts.bold, textAlign: 'center', letterSpacing: 0.4 },
    row: { gap: spacing.sm, paddingVertical: 4 },
    small: { width: 96, aspectRatio: 1500 / 960, borderRadius: 8, overflow: 'hidden', borderWidth: 2.5, borderColor: 'transparent', backgroundColor: c.well },
    smallOn: { borderColor: T.pink },
    phone: { alignSelf: 'center', width: 186, height: 330, borderRadius: 30, borderWidth: 7, borderColor: T.phone, overflow: 'hidden', transform: [{ rotate: '2.5deg' }] },
    sign: { position: 'absolute', left: 0, right: 0, bottom: 18, color: T.script, fontSize: 38, textAlign: 'center', textShadowColor: T.scriptShadow, textShadowRadius: 12 },
    invite: { gap: spacing.md },
    envelope: { alignSelf: 'center', width: '100%', maxWidth: 320, height: 372 },
    envBack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 190, borderRadius: 14 },
    envFront: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 190, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, overflow: 'hidden' },
    letter: { position: 'absolute', left: '9%', right: '9%', top: 0, bottom: 40, borderRadius: 11, padding: spacing.md, alignItems: 'center', gap: spacing.xs },
    letterTitle: { color: T.letterInk, fontSize: fontSize.md, fontFamily: fonts.bold, textAlign: 'center' },
    letterDay: { color: T.letterSoft, fontSize: fontSize.sm },
    qr: { width: 172, height: 172, borderRadius: 10, overflow: 'hidden', backgroundColor: T.code },
    seal: { position: 'absolute', alignSelf: 'center', bottom: 62, width: 66, height: 66 },
    heart: { color: c.text, fontSize: fontSize.md, lineHeight: 23 },
  }),
);
