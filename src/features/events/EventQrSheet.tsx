/**
 * The QR code of a published event, for the owner, the coordinator and the assigned photographer alike. The code stands on a card on a table, in
 * the look its host gave it. Whoever made the event can dress it: their logo in the middle, a colour, a shape, a few words, for this event or for
 * all of theirs. What a code opens never changes: it is the event on Connekyt. Same as the dashboards' QR window.
 *
 * Renders nothing unless the event is published. There is no native print here (expo-print would need a new store build), so "Share" hands the
 * link to the system sheet, which includes print targets.
 */
import { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { eventQrLink } from '@/features/events/scanIntent';
import { useHand } from '@/hooks/useHand';
import { BrandedQr } from '@/features/qr/BrandedQrView';
import type { QrShape } from '@/features/qr/brandedQr';
import { CAPTION_MAX, loadDesign, resetDesign, saveDesign } from '@/features/qr/design';
import { PLAIN, useQrLook, type QrLook } from '@/features/qr/look';
import { saveQrToPhotos } from '@/features/wishes/saveQr';
import { useSharedT } from '@/i18n/sharedStrings';
import { pickPhoto, type PickedImage } from '@/services/imagePicker';
import { isApiError } from '@/store/auth';
import { fontSize, fontWeight, fonts, makeStyles, radii, spacing } from '@/theme';
import { qrInks, qrStand } from '@/theme/qr';

const SHAPES: { value: QrShape; label: string }[] = [{ value: 'SQUARE', label: 'Classic' }, { value: 'SOFT', label: 'Soft' }, { value: 'DOTS', label: 'Dots' }];

export function EventQrSheet({ visible, onClose, eventId, title, published, justPublished = false }: { visible: boolean; onClose: () => void; eventId: string; title: string; published: boolean; justPublished?: boolean }) {
  const { tr } = useSharedT();
  if (!published || !visible) return null;
  return (
    <Sheet title={justPublished ? tr('Your event is live') : tr('Event QR code')} subtitle={title} onClose={onClose}>
      <Body key={eventId} eventId={eventId} title={title} />
    </Sheet>
  );
}

function Body({ eventId, title }: { eventId: string; title: string }) {
  const { tr } = useSharedT();
  const styles = useStyles();
  const hand = useHand();
  const shown = useQrLook(eventId);
  const link = eventQrLink(eventId);
  const [tab, setTab] = useState<'share' | 'design'>('share');
  /** The look being made, or null for somebody who did not make this event. */
  const [mine, setMine] = useState<QrLook | null>(null);
  const [logo, setLogo] = useState<PickedImage | 'keep' | 'remove'>('keep');
  const [all, setAll] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const look = (tab === 'design' || dirty ? mine : null) ?? (shown.custom ? shown : (mine ?? PLAIN));

  useEffect(() => {
    let on = true;
    void loadDesign(eventId).then((l) => { if (on && l) { setMine(l); setAll(l.forAll); } });
    return () => { on = false; };
  }, [eventId]);

  const change = (p: Partial<QrLook>) => { setMine((l) => ({ ...(l ?? PLAIN), ...p })); setDirty(true); setNote(null); };
  const addLogo = async () => {
    try {
      const p = await pickPhoto({ quality: 0.9 });
      if (!p) return;
      setLogo(p);
      change({ logo: p.uri });
    } catch {
      setNote({ text: tr('We could not open that picture. Please choose another one.'), bad: true });
    }
  };
  const run = async (job: () => Promise<QrLook>, done: string) => {
    setBusy(true);
    setNote(null);
    try {
      const l = await job();
      setMine(l); setAll(l.forAll); setLogo('keep'); setDirty(false); setNote({ text: tr(done) });
    } catch (e) {
      setNote({ text: (isApiError(e) && e.message) || tr('The connection was lost. Please try again.'), bad: true });
    } finally {
      setBusy(false);
    }
  };
  const share = () => void Share.share({ title, message: `${title}\n${link}` }).catch(() => undefined);
  const save = async () => {
    setBusy(true);
    setNote(null);
    try { setNote((await saveQrToPhotos(link, eventId)) ? { text: tr('The QR code is saved in your photos.') } : { text: tr('Allow access to your photos to save the QR code.'), bad: true }); } catch { setNote({ text: tr('We could not save it. Please try again.'), bad: true }); } finally { setBusy(false); }
  };

  return (
    <View style={styles.stack}>
      <View style={styles.table}>
        <LinearGradient colors={qrStand.wall} style={StyleSheet.absoluteFill} />
        <View style={styles.wood} />
        <View style={styles.stand}>
          <Text style={[styles.name, { color: look.colour }]} numberOfLines={2}>{title}</Text>
          <View style={styles.code}><BrandedQr value={link} size="100%" look={look} accessibilityLabel={tr('QR code for the event page')} /></View>
          <Text style={[styles.words, { color: look.colour, fontFamily: hand ? 'AlexBrush' : fonts.bold }]} numberOfLines={2}>{look.caption || tr('Scan to see the event')}</Text>
        </View>
      </View>

      {mine ? <Segmented<'share' | 'design'> value={tab} onChange={setTab} options={[{ label: tr('Share'), value: 'share' }, { label: tr('Make it yours'), value: 'design' }]} /> : null}

      {tab === 'share' ? (
        <>
          <Text style={styles.hint}>{tr('Anyone who scans this opens the event page. On a phone they are asked to open the Connekyt app.')}</Text>
          <Button title={tr('Share link')} variant="accent" onPress={share} icon={<Ionicons name="share-social" size={18} color={qrStand.empty} />} />
          <Button title={tr('Save as a picture')} variant="outline" onPress={() => void save()} loading={busy} />
        </>
      ) : (
        <>
          <View style={styles.logoRow}>
            <Pressable onPress={() => void addLogo()} accessibilityRole="button" accessibilityLabel={look.logo ? tr('Change your logo') : tr('Add your logo')} style={styles.drop}>
              {look.logo ? <Image source={{ uri: look.logo }} style={styles.fill} contentFit="contain" /> : <Ionicons name="add" size={28} color={qrStand.dash} />}
            </Pressable>
            <View style={styles.flex}>
              <Text style={styles.label}>{tr('Your logo in the middle')}</Text>
              <Text style={styles.small}>{tr('A square picture works best.')}</Text>
              {look.logo ? <Pressable onPress={() => { change({ logo: null }); setLogo('remove'); }} hitSlop={8} accessibilityRole="button"><Text style={styles.link}>{tr('Take it away')}</Text></Pressable> : null}
            </View>
          </View>
          <Text style={styles.label}>{tr('Colour')}</Text>
          <View style={styles.inks}>
            {qrInks.map((c, i) => <Pressable key={c} onPress={() => change({ colour: c })} accessibilityRole="button" accessibilityLabel={`${tr('Colour')} ${i + 1}`} accessibilityState={{ selected: look.colour.toUpperCase() === c }} hitSlop={4} style={[styles.ink, look.colour.toUpperCase() === c && styles.inkOn]}><View style={[styles.inkDot, { backgroundColor: c }]} /></Pressable>)}
          </View>
          <Text style={styles.label}>{tr('Shape')}</Text>
          <Segmented<QrShape> value={look.shape} onChange={(shape) => change({ shape })} options={SHAPES.map((x) => ({ value: x.value, label: tr(x.label) }))} />
          <Text style={styles.label}>{tr('Words under it')}</Text>
          <TextInput value={look.caption ?? ''} maxLength={CAPTION_MAX} onChangeText={(v) => change({ caption: v.replace(/^\p{Ll}/u, (x) => x.toUpperCase()) })} placeholder={tr('Aline & Eric, 14 February')} placeholderTextColor={styles.small.color as string} accessibilityLabel={tr('Words under it')} style={styles.input} />
          <View style={styles.allRow}>
            <View style={styles.flex}><Text style={styles.label}>{tr('Use it for all my events')}</Text><Text style={styles.small}>{tr('Also for the ones you make later.')}</Text></View>
            <Switch value={all} onValueChange={(v) => { setAll(v); setDirty(true); }} accessibilityLabel={tr('Use it for all my events')} />
          </View>
          <Button title={tr('Save my design')} variant="accent" disabled={!dirty} loading={busy} onPress={() => void run(() => saveDesign(eventId, look, logo, all), 'Saved. Every code of this event has your design now.')} />
          {mine?.custom ? <Button title={tr('Back to the Connekyt design')} variant="ghost" disabled={busy} onPress={() => void run(() => resetDesign(eventId, mine.forAll), 'The Connekyt design is back.')} /> : null}
          <Text style={styles.small}>{tr('Your code always opens Connekyt, whatever it looks like. Codes that are printed already keep working.')}</Text>
        </>
      )}
      {note ? <Text style={[styles.note, note.bad && styles.bad]} accessibilityLiveRegion="polite">{note.text}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    stack: { gap: spacing.md },
    flex: { flex: 1 },
    fill: { width: '100%', height: '100%' },
    table: { borderRadius: radii.lg, overflow: 'hidden', alignItems: 'center', paddingTop: spacing.lg, paddingBottom: spacing.lg },
    wood: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%', backgroundColor: qrStand.wood },
    stand: { width: 232, alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderRadius: 7, backgroundColor: qrStand.card },
    name: { fontSize: fontSize.md, fontFamily: fonts.bold, textAlign: 'center' },
    code: { width: 184, height: 184 },
    words: { fontSize: 25, textAlign: 'center' },
    hint: { color: c.textMuted, fontSize: fontSize.sm, textAlign: 'center' },
    label: { color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
    small: { color: c.textMuted, fontSize: fontSize.xs },
    link: { color: c.link, fontSize: fontSize.sm, fontWeight: fontWeight.semibold, marginTop: 4 },
    logoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    drop: { width: 76, height: 76, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: qrStand.dash, backgroundColor: qrStand.empty, alignItems: 'center', justifyContent: 'center', padding: 5, overflow: 'hidden' },
    inks: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    ink: { width: 40, height: 40, borderRadius: 20, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
    inkOn: { borderColor: c.accent },
    inkDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: c.stroke },
    input: { minHeight: 46, borderRadius: radii.md, borderWidth: 1, borderColor: c.stroke, backgroundColor: c.well, color: c.text, paddingHorizontal: spacing.md, fontSize: fontSize.md },
    allRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    note: { color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold, textAlign: 'center' },
    bad: { color: c.error },
  }),
);
