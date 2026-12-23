/**
 * The wish form, moved out of the event page unchanged in behaviour: the same identity rules (a signed-in user is sent as
 * their account, a guest is asked once and remembered), validation messages, text and video submit calls. `variant="card"`
 * is the compact form inside the Wishes & memories card (Send wish is a secondary button); `variant="page"` is the shared
 * wish page, where Send wish is the one raised action.
 */
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { accountIdentity, loadGuestIdentity, saveGuestName } from '@/features/events/guestIdentity';
import { sendEventVideoWish } from '@/features/streams/api';
import { WishCardFlow } from './WishCardFlow';
import { WishSuggestions, useWishSuggestions } from './WishSuggestions';
import { applySuggestion } from './suggestions';
import { storage } from '@/services/storage';
import { pickShortVideo, type PickedVideo } from '@/features/streams/pickShortVideo';
import { MAX_WISH_VIDEO_SECONDS } from '@/features/wishes/types';
import { VideoConsentModal } from '@/features/wishes/VideoConsentModal';
import { isApiError, useAuth } from '@/store/auth';
import { useLanguage } from '@/store/language';
import { fontSize, fontWeight, makeStyles, radii, spacing, useTheme } from '@/theme';

export function WishForm({ eventId, variant = 'card' }: { eventId: string; variant?: 'card' | 'page' }) {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useStyles();
  const currentUser = useAuth((s) => s.user);
  const [wishName, setWishName] = useState('');
  const [wishMessage, setWishMessage] = useState('');
  const [wishBusy, setWishBusy] = useState(false);
  const [wishVideoBusy, setWishVideoBusy] = useState(false);
  const [wishError, setWishError] = useState<string | null>(null);
  const [wishSuccess, setWishSuccess] = useState<string | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  /** A recorded video waiting for the last step: the agreement. Nothing is sent before it. */
  const [readyVideo, setReadyVideo] = useState<PickedVideo | null>(null);
  const cardSent = useRef(false);
  const suggestions = useWishSuggestions(eventId);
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
      const video = await pickShortVideo(MAX_WISH_VIDEO_SECONDS);
      if (!video) return;
      if (video.durationSeconds && video.durationSeconds > MAX_WISH_VIDEO_SECONDS) {
        setWishError(`That clip is too long. A video wish can be at most ${MAX_WISH_VIDEO_SECONDS} seconds.`);
        return;
      }
      setReadyVideo(video);
    } catch {
      setWishError('Could not open the camera or your library. Please try again.');
    }
  };
  const onAgreeAndSend = async () => {
    const video = readyVideo;
    setReadyVideo(null);
    const who = wishIdentity();
    if (!who || !video) return;
    try {
      setWishVideoBusy(true);
      await sendEventVideoWish(eventId, { ...who, message: wishMessage, video, consent: true, ...(variant === 'page' ? { via: 'invite' as const } : {}) });
      setWishSuccess('Your video wish was sent to the event organizer!');
      setWishMessage('');
      if (!account) void saveGuestName(who.name);
    } catch (e) {
      setWishError(isApiError(e) ? e.message : 'Could not send your video wish. Please try again.');
    } finally {
      setWishVideoBusy(false);
    }
  };

  const page = variant === 'page';
  const send = (
    <Button
      title="Create a Wish Card ✨"
      variant={page ? 'primary' : 'outline'}
      raised={page}
      onPress={onSendWish}
      style={page ? undefined : styles.flex}
    />
  );
  const video = (
    <Pressable
      style={({ pressed }) => [styles.video, !page && styles.flex, (pressed || wishVideoBusy) && { opacity: 0.7 }]}
      onPress={onSendVideoWish}
      disabled={wishVideoBusy || wishBusy}
      hitSlop={{ top: 4, bottom: 4 }}
      accessibilityRole="button"
      accessibilityLabel="Record a 90 second video wish"
      accessibilityState={{ busy: wishVideoBusy }}
    >
      {wishVideoBusy ? <ActivityIndicator size="small" color={colors.accent} /> : <Ionicons name="videocam-outline" size={16} color={colors.accent} />}
      <Text style={styles.videoText} numberOfLines={1}>
        {wishVideoBusy ? 'Sending your video…' : page ? 'Record a 90-second video wish' : 'Video · 90 sec'}
      </Text>
    </Pressable>
  );

  return (
    <View style={styles.form}>
      {account ? (
        <Text style={styles.note}>{`Sending as ${account.name}`}</Text>
      ) : (
        <View style={page ? styles.col : styles.row}>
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
      <Text style={styles.fieldLabel}>Message on your card</Text>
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
      <WishSuggestions lines={suggestions} onPick={(line) => editMessage(applySuggestion(wishMessage, line, suggestions))} />
      <Text style={styles.note}>{`This is the text printed on your card. You will see a preview before you send, and can come back to edit it. ${wishMessage.length}/500`}</Text>
      {wishError ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {wishError}
        </Text>
      ) : null}
      {wishSuccess ? (
        <View style={styles.success} accessibilityLiveRegion="polite">
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.successText}>{wishSuccess}</Text>
        </View>
      ) : null}
      {page ? (
        <>
          {send}
          {video}
        </>
      ) : (
        <View style={styles.row}>
          {send}
          {video}
        </View>
      )}
      <Text style={styles.note}>{page ? 'With a video, your message becomes its caption. Videos can be up to 90 seconds.' : 'With a video, your message becomes its caption.'}</Text>
      <VideoConsentModal visible={!!readyVideo} onAgree={onAgreeAndSend} onCancel={() => setReadyVideo(null)} cancelLabel="Don't send" />
      {cardOpen ? (
        <WishCardFlow
          eventId={eventId}
          name={(account?.name ?? wishName).trim()}
          message={wishMessage.trim()}
          visibility="public"
          chooseVisibility
          via={page ? 'invite' : undefined}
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
    col: { gap: spacing.sm },
    flex: { flex: 1 },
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
    video: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      borderRadius: radii.full,
      borderWidth: 1,
      borderColor: c.accent,
      paddingHorizontal: spacing.md,
    },
    videoText: { color: c.accent, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
    note: { fontSize: fontSize.xs, color: c.textMuted },
    fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: c.text },
    error: { color: c.error, fontSize: 12, fontWeight: fontWeight.semibold },
    success: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    successText: { color: c.success, fontSize: fontSize.sm, fontWeight: fontWeight.semibold, flex: 1 },
  }),
);
