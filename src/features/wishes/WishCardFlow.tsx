/**
 * The wish card steps that replace the plain "Send wish": choose a design (tabs Recommended, Elegant, Classic, Modern,
 * themed from the event's category), preview the card with the guest's own words and name, send it, and a "Send Another
 * Wish" screen. The server draws the card, so this only shows pictures: the same card appears in the host's queue, the
 * feed and on the live stream. Same steps and wording as the web (components/wishes/WishCardFlow).
 */
import { useSay } from '@/features/wishes/Say';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Sheet } from '@/components/ui/Sheet';
import { GhostButton, PrimaryButton } from '@/components/ui/Button';
import { api } from '@/api/client';
import type { ApiEnvelope } from '@/types';
import { env } from '@/config/env';
import { sendEventWish, uploadWishCardPhoto } from '@/features/streams/api';
import { pickPhoto } from '@/services/imagePicker';
import { isApiError } from '@/store/auth';
import { fontSize, fontWeight, makeStyles, onFill, radii, spacing, useTheme } from '@/theme';
import type { WishVisibility } from './types';

type Tpl = { id: string; tab: string; label: string; recommended: boolean };
type Catalogue = { caption: string; defaultTemplate: string; tabs: { key: string; label: string }[]; templates: Tpl[] };

const eventPath = (eventId: string) => `${env.apiBaseUrl}/public/events/${encodeURIComponent(eventId)}/wish-cards`;
export const cardSampleUrl = (eventId: string, template: string, w = 420) => `${eventPath(eventId)}/sample?template=${encodeURIComponent(template)}&w=${w}`;
export const cardPreviewUrl = (eventId: string, template: string, name: string, message: string, w = 900, photo?: string | null) =>
  `${eventPath(eventId)}/preview?template=${encodeURIComponent(template)}&name=${encodeURIComponent(name)}&message=${encodeURIComponent(message)}&w=${w}${photo ? `&photo=${encodeURIComponent(photo)}` : ''}`;

/** What to tell the guest for a failed send; the wording the plain wish form used. */
export function cardErrorText(msg: string): string {
  if (msg.includes('turned off wish invites')) return msg;
  if (msg.includes('closed for this event') || msg.includes('only allowed before')) return 'Wishes are closed for this event.';
  if (msg.includes('rate') || msg.includes('limit')) return 'You’re sending wishes too quickly. Please wait a moment.';
  if (msg.includes('restricted') || msg.includes('blocked')) return 'Your message contains restricted content (emails, phone numbers, or links).';
  return msg || 'Could not send your wish card. Please try again.';
}

export function WishCardFlow({ eventId, name, message, visibility, via, chooseVisibility, start, onClose, onSent, onAnother }: {
  eventId: string;
  name: string;
  message: string;
  visibility: WishVisibility;
  via?: 'invite';
  /** Show the "on the event screen" switch (the wish form). The composer has already asked. */
  chooseVisibility?: boolean;
  /** The design that lay in front on the table: the steps open on the finished card. */
  start?: string;
  onClose: () => void;
  onSent?: () => void;
  /** "Send Another Wish": the parent clears its message and shows the writing step again. */
  onAnother: () => void;
}) {
  const say = useSay();
  const styles = useStyles();
  const { colors } = useTheme();
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState('recommended');
  const [pick, setPick] = useState<string | null>(start ?? null);
  const [step, setStep] = useState<'choose' | 'preview' | 'sent'>(start ? 'preview' : 'choose');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [vis, setVis] = useState<WishVisibility>(visibility);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // the guest's own photo for the left of the card, instead of the event's photo
  const [photo, setPhoto] = useState<{ id: string; url: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  /** Picks a photo (the on-device quality check runs in the picker), uploads it, and refreshes the preview. */
  const addPhoto = async () => {
    setPhotoError(null);
    try {
      const picked = await pickPhoto({ policy: 'cardPhoto', quality: 0.9 });
      if (!picked) return;
      setPhotoBusy(true);
      const up = await uploadWishCardPhoto(eventId, picked);
      setPhoto({ id: up.photo, url: up.url });
      setReady(false);
    } catch (e) {
      setPhotoError(isApiError(e) ? e.message : 'We could not add that photo. Please try another one.');
    } finally {
      setPhotoBusy(false);
    }
  };
  const useEventPhoto = () => {
    setPhoto(null);
    setPhotoError(null);
    setReady(false);
  };

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await api.get<ApiEnvelope<Catalogue>>(`/public/events/${encodeURIComponent(eventId)}/wish-cards/templates`, { skipAuth: true });
      if (res?.action === 1 && res.data) setCat(res.data);
      else setLoadError(res?.message || 'Could not load the card designs.');
    } catch (e) {
      setLoadError(isApiError(e) ? e.message : 'Could not load the card designs.');
    }
  }, [eventId]);
  useEffect(() => {
    void load();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [load]);

  const shown = useMemo(() => (cat ? cat.templates.filter((t) => (tab === 'recommended' ? t.recommended : t.tab === tab)) : []), [cat, tab]);

  const choose = (id: string) => {
    setPick(id);
    setReady(false);
    timer.current = setTimeout(() => setStep('preview'), 320);
  };

  const send = async () => {
    if (!pick || busy) return;
    setBusy(true);
    setError(null);
    try {
      await sendEventWish(eventId, { name, message, visibility: vis, template: pick, ...(photo ? { photo: photo.id } : {}), ...(via ? { via } : {}) });
      setStep('sent');
      onSent?.();
    } catch (e) {
      setError(cardErrorText(isApiError(e) ? e.message : ''));
    } finally {
      setBusy(false);
    }
  };

  const title = step === 'choose' ? 'Choose a Card Format' : step === 'preview' ? say('Preview Your Wish Card') : say('Wish sent');
  const subtitle = step === 'choose' ? say('Pick a design that fits your wish') : undefined;

  return (
    <Sheet title={title} subtitle={subtitle} onClose={onClose} busy={busy}>
      {step === 'choose' && (
        <View style={styles.stack}>
          {loadError ? (
            <View style={styles.stack}>
              <Text style={styles.error} accessibilityLiveRegion="polite">{loadError}</Text>
              <GhostButton title="Try again" onPress={load} />
            </View>
          ) : !cat ? (
            <ActivityIndicator color={colors.accent} accessibilityLabel="Loading designs" />
          ) : (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist">
                {cat.tabs.map((t) => (
                  <Pressable key={t.key} onPress={() => setTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.key }} style={[styles.tab, tab === t.key && styles.tabOn]}>
                    <Text style={[styles.tabText, tab === t.key && styles.tabTextOn]}>{t.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View style={styles.grid}>
                {shown.map((t) => (
                  <Pressable key={t.id} onPress={() => choose(t.id)} accessibilityRole="button" accessibilityLabel={`${t.label} card`} accessibilityState={{ selected: pick === t.id }} style={[styles.card, pick === t.id && styles.cardOn]}>
                    <Image source={{ uri: cardSampleUrl(eventId, t.id) }} style={styles.thumb} contentFit="cover" transition={150} />
                    {pick === t.id ? (
                      <View style={styles.check}><Ionicons name="checkmark" size={16} color={onFill} /></View>
                    ) : null}
                    <Text style={styles.cap} numberOfLines={1}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      )}

      {step === 'preview' && pick && (
        <View style={styles.stack}>
          <View style={styles.preview}>
            <Image
              source={{ uri: cardPreviewUrl(eventId, pick, name, message, 900, photo?.id) }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200}
              onLoad={() => setReady(true)}
              onError={() => setError('Could not draw your card. Please try again.')}
              accessibilityLabel={`Your wish card: ${message}`}
            />
            {!ready ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.accent} /> : null}
          </View>
          <Pressable onPress={() => setStep('choose')} accessibilityRole="button" hitSlop={8} style={styles.change}>
            <Text style={styles.changeText}>Change design</Text>
          </Pressable>
          <View style={styles.photoBox}>
            <View style={styles.photoRow}>
              {photo ? <Image source={{ uri: photo.url }} style={styles.photoThumb} contentFit="cover" accessibilityLabel="Your photo on the card" /> : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.visTitle}>Photo on your card</Text>
                <Text style={styles.photoNote}>
                  {photo ? 'Your own photo is shown on the left.' : 'The event photo is shown on the left. Add a clear, good quality photo of your own with your loved one to use instead (at least 800 x 640).'}
                </Text>
              </View>
            </View>
            <View style={styles.photoActions}>
              <GhostButton title={photoBusy ? 'Adding…' : photo ? 'Change my photo' : 'Use my own photo'} onPress={addPhoto} disabled={photoBusy || busy} />
              {photo ? <GhostButton title="Use the event photo" onPress={useEventPhoto} disabled={busy} /> : null}
            </View>
            {photoError ? <Text style={styles.error} accessibilityLiveRegion="polite">{photoError}</Text> : null}
          </View>
          {chooseVisibility ? (
            <View style={styles.visRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.visTitle}>Show it on the event screen</Text>
                <Text style={styles.note}>{vis === 'public' ? 'Shown once the host approves it.' : 'Only the host will see it.'}</Text>
              </View>
              <Switch value={vis === 'public'} onValueChange={(v) => setVis(v ? 'public' : 'private')} accessibilityLabel="Show it on the event screen" />
            </View>
          ) : (
            <Text style={styles.note}>{vis === 'public' ? 'Public cards are shown on the event screen once the host approves them.' : 'Private cards are only seen by the host.'}</Text>
          )}
          {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{say(error)}</Text> : null}
          <PrimaryButton title={busy ? 'Sending…' : say('Send Wish Card')} onPress={send} loading={busy} disabled={!ready || busy} />
        </View>
      )}

      {step === 'sent' && (
        <View style={styles.done} accessibilityLiveRegion="polite">
          <View style={styles.tick}><Ionicons name="checkmark" size={44} color={onFill} /></View>
          <Text style={styles.doneTitle}>{say('Your Wish Card has been sent!')}</Text>
          <Text style={styles.note}>{vis === 'public' ? 'It will appear on the event screen and live stream once the host approves it.' : 'Only the host will see it.'}</Text>
          <PrimaryButton title={say('Send Another Wish')} onPress={onAnother} />
          <GhostButton title="Done" onPress={onClose} />
        </View>
      )}
    </Sheet>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    stack: { gap: spacing.md },
    tabs: { gap: spacing.sm, paddingVertical: 2 },
    tab: { minHeight: 40, paddingHorizontal: spacing.md, borderRadius: radii.full, borderWidth: 1, borderColor: c.stroke, alignItems: 'center', justifyContent: 'center' },
    tabOn: { backgroundColor: c.primary, borderColor: c.primary },
    tabText: { color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
    tabTextOn: { color: onFill },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    card: { width: '48%', borderRadius: radii.md, borderWidth: 2, borderColor: 'transparent', padding: 3, gap: 4 },
    cardOn: { borderColor: c.primary },
    thumb: { width: '100%', aspectRatio: 1500 / 960, borderRadius: radii.sm, backgroundColor: c.well },
    cap: { color: c.textMuted, fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
    check: { position: 'absolute', top: -6, right: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    preview: { width: '100%', aspectRatio: 1500 / 960, borderRadius: radii.md, overflow: 'hidden', backgroundColor: c.well },
    change: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
    changeText: { color: c.accent, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
    photoBox: { gap: spacing.sm, borderWidth: 1, borderColor: c.stroke, borderRadius: radii.md, padding: spacing.md },
    photoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    photoThumb: { width: 64, height: 64, borderRadius: radii.sm },
    photoNote: { color: c.textMuted, fontSize: fontSize.xs },
    photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    visRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    visTitle: { color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
    note: { color: c.textMuted, fontSize: fontSize.xs, textAlign: 'center' },
    error: { color: c.error, fontSize: 12, fontWeight: fontWeight.semibold },
    done: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
    tick: { width: 84, height: 84, borderRadius: 42, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center' },
    doneTitle: { color: c.text, fontSize: fontSize.lg, fontWeight: fontWeight.bold, textAlign: 'center' },
  }),
);
