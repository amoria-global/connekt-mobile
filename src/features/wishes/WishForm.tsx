/**
 * The questions of a wish, on the wishes table (WishTable): who it is from and the words. `only` says what it becomes, a card or a video.
 * A signed-in user is sent as their account, a guest is asked once and remembered. `via` marks a wish that came through a shared link.
 */
import { useSay } from '@/features/wishes/Say';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { accountIdentity, loadGuestIdentity, saveGuestName } from '@/features/events/guestIdentity';
import { sendEventVideoWish } from '@/features/streams/api';
import { WishCardFlow } from './WishCardFlow';
import { WishSuggestions } from './WishSuggestions';
import { useWishWords } from './words';
import { applySuggestion } from './suggestions';
import { storage } from '@/services/storage';
import { pickShortVideo, type PickedVideo } from '@/features/streams/pickShortVideo';
import { MAX_WISH_VIDEO_SECONDS } from '@/features/wishes/types';
import { VideoConsentModal } from '@/features/wishes/VideoConsentModal';
import { isApiError, useAuth } from '@/store/auth';
import { useLanguage } from '@/store/language';
import { fontSize, fontWeight, makeStyles, radii, spacing, useTheme } from '@/theme';

export function WishForm({ eventId, event, only, via, start, lines, initialName = '', onDraft }: { initialName?: string; eventId: string; event: { title: string; photo?: string | null; day?: string }; only: 'card' | 'video'; via?: 'invite'; /** The design that lies in front. */ start?: string; lines: string[]; onDraft?: (d: { name: string; message: string }) => void }) {
  const say = useSay();
  const w = useWishWords();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useStyles();
  const currentUser = useAuth((s) => s.user);
  const [wishName, setWishName] = useState(initialName);
  const [wishMessage, setWishMessage] = useState('');
    const [wishVideoBusy, setWishVideoBusy] = useState(false);
  const [wishError, setWishError] = useState<string | null>(null);
  const [wishSuccess, setWishSuccess] = useState<string | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  /** A recorded video waiting for the last step: the agreement. Nothing is sent before it. */
  const [readyVideo, setReadyVideo] = useState<PickedVideo | null>(null);
  /** A video that did not get through. It is kept, so nobody records it twice because of a weak line. */
  const [kept, setKept] = useState<PickedVideo | null>(null);
  const [onScreen, setOnScreen] = useState(true);
  const cardSent = useRef(false);
  const suggestions = lines;
  const draftKey = `wishDraft:${eventId}`;

  // An unfinished message is kept for this event, so closing the card steps (or the screen) never loses it.
  useEffect(() => {
    let live = true;
    storage.get(draftKey).then((d) => {
      if (live && d) setWishMessage((m) => m || d);
    }).catch(() => undefined);
    return () => { live = false; };
  }, [draftKey]);
  const editMessage = (v: string) => {
    setWishMessage(v);
    setWishError(null);
    (v ? storage.set(draftKey, v) : storage.remove(draftKey)).catch(() => undefined);
  };
  const clearMessage = () => {
    setWishMessage('');
    storage.remove(draftKey).catch(() => undefined);
  };
  const account = accountIdentity(currentUser);
  useEffect(() => {
    if (account) return;
    loadGuestIdentity().then((g) => {
      if (g.name) setWishName((n) => n || g.name!);
    });
  }, [account]);

  const sender = (account?.name ?? wishName).trim();
  // The table shows the words on the card while they are written.
  useEffect(() => { onDraft?.({ name: sender, message: wishMessage }); }, [sender, wishMessage]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Who the wish comes from, or null with the reason shown. */
  const wishIdentity = (): { name: string } | null => {
    const name = (account?.name ?? wishName).trim();
    if (!name) {
      setWishError('Please enter your name.');
      return null;
    }
    return { name };
  };
  // The plain "Send wish" is replaced by a designed card: write, choose a design, preview, send (WishCardFlow).
  const onSendWish = () => {
    const who = wishIdentity();
    if (!who) return;
    if (!wishMessage.trim()) {
      setWishError('Please write your message.');
      return;
    }
    setWishError(null);
    setWishSuccess(null);
    cardSent.current = false;
    setCardOpen(true);
  };
  const onSendVideoWish = async () => {
    const who = wishIdentity();
    if (!who) return;
    setWishError(null);
    setWishSuccess(null);
    try {
      const video = await pickShortVideo(MAX_WISH_VIDEO_SECONDS, { title: event.title, day: event.day, photo: event.photo, name: who.name, words: wishMessage.trim() });
      if (!video) return;
      if (video.durationSeconds && video.durationSeconds > MAX_WISH_VIDEO_SECONDS) {
        setWishError(`That clip is too long. ${say('A video wish can be at most')} ${MAX_WISH_VIDEO_SECONDS} seconds.`);
        return;
      }
      setReadyVideo(video);
    } catch {
      setWishError('Could not open the camera or your library. Please try again.');
    }
  };
  const onAgreeAndSend = async (again?: PickedVideo) => {
    const video = again ?? readyVideo;
    setReadyVideo(null);
    const who = wishIdentity();
    if (!who || !video) return;
    setWishError(null);
    try {
      setWishVideoBusy(true);
      await sendEventVideoWish(eventId, { ...who, message: wishMessage, video, visibility: onScreen ? 'public' : 'private', consent: true, ...(via ? { via } : {}) });
      setWishSuccess(say('Your video wish was sent to the event organizer!'));
      setKept(null);
      clearMessage();
      if (!account) void saveGuestName(who.name);
    } catch (e) {
      setKept(video);
      setWishError(isApiError(e) ? e.message : say('Could not send your video wish. Please try again.'));
    } finally {
      setWishVideoBusy(false);
    }
  };

  return (
    <View style={styles.form}>
      {account ? (
        <Text style={styles.note}>{`Sending as ${account.name}`}</Text>
      ) : (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Input
              placeholder={t('b4_yourNamePlaceholder')}
              accessibilityLabel="Your name"
              value={wishName}
              onChangeText={(v) => {
                setWishName(v);
                setWishError(null);
              }}
              autoCapitalize="words"
            />
          </View>
        </View>
      )}
      <Text style={styles.fieldLabel}>{only === 'video' ? w.caption : w.message}</Text>
      <TextInput
        value={wishMessage}
        onChangeText={editMessage}
        maxLength={500}
        placeholder={t('b4_writeMessagePlaceholder')}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Your message"
        multiline
        style={styles.textarea}
      />
      {only === 'card' ? <WishSuggestions title={w.ideas} lines={suggestions.slice(0, 5)} onPick={(line) => editMessage(applySuggestion(wishMessage, line, suggestions))} /> : null}
      <Text style={styles.count}>{w.count(wishMessage.length)}</Text>
      {wishError ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {say(wishError)}
        </Text>
      ) : null}
      {wishSuccess ? (
        <View style={styles.success} accessibilityLiveRegion="polite">
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.successText}>{wishSuccess}</Text>
        </View>
      ) : null}
      {only === 'card' ? (
        <><Button title={w.look} variant="accent" onPress={onSendWish} /><Text style={styles.note}>{w.cardNote}</Text></>
      ) : (
        <><View style={styles.showRow}><View style={styles.flex}><Text style={styles.showTitle}>{w.show[0]}</Text><Text style={styles.showNote}>{onScreen ? w.show[1] : w.show[2]}</Text></View><Switch value={onScreen} onValueChange={setOnScreen} disabled={wishVideoBusy} accessibilityLabel={w.show[0]} /></View><Button title={w.open} variant="accent" onPress={() => void onSendVideoWish()} loading={wishVideoBusy} accessibilityLabel={w.open} />{kept && !wishVideoBusy ? <><Text style={styles.note}>{w.kept}</Text><Button title={w.again} onPress={() => void onAgreeAndSend(kept)} /></> : null}<Text style={styles.note}>{w.videoNote}</Text></>
      )}
      <VideoConsentModal visible={!!readyVideo} onAgree={() => void onAgreeAndSend()} onCancel={() => setReadyVideo(null)} cancelLabel="Don't send" />
      {cardOpen ? (
        <WishCardFlow
          eventId={eventId}
          name={(account?.name ?? wishName).trim()}
          message={wishMessage.trim()}
          visibility="public"
          chooseVisibility
          via={via}
          start={start}
          onSent={() => {
            cardSent.current = true;
            clearMessage();
            if (!account) void saveGuestName((wishName).trim());
          }}
          // closing the steps before sending keeps the message so it can be edited; after sending it starts fresh
          onClose={() => {
            setCardOpen(false);
            if (cardSent.current) clearMessage();
          }}
          onAnother={() => {
            setCardOpen(false);
            clearMessage();
          }}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    form: { gap: spacing.sm },
    row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
    flex: { flex: 1 },
    showRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
    showTitle: { color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
    showNote: { color: c.textMuted, fontSize: fontSize.xs },
    textarea: {
      minHeight: 76,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: c.stroke,
      backgroundColor: c.well,
      color: c.text,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      textAlignVertical: 'top',
      fontSize: fontSize.sm,
    },
    note: { fontSize: fontSize.xs, color: c.textMuted, textAlign: 'center' },
    count: { fontSize: fontSize.xs, color: c.textMuted, textAlign: 'right' },
    fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: c.text },
    error: { color: c.error, fontSize: 12, fontWeight: fontWeight.semibold },
    success: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    successText: { color: c.success, fontSize: fontSize.sm, fontWeight: fontWeight.semibold, flex: 1 },
  }),
);
