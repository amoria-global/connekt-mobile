/**
 * Rate this stream (EVT-10): one to five stars and an optional note. Loads the viewer's earlier rating so changing it is
 * possible (the backend overwrites). Refusals, such as "watch the stream first", show the server's message in the sheet.
 */
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { useSharedT } from '@/i18n/sharedStrings';
import { fetchStreamRating, MAX_RATING_COMMENT, submitStreamRating } from './rating';
import { fontSize, fontWeight, makeStyles, spacing, useTheme } from '@/theme';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { Rate: (require('@/next/live/Small') as typeof import('@/next/live/Small')).Rate } : null;

type Props = {
  visible: boolean;
  onClose: () => void;
  eventId: string;
  /** The guest viewer id; omit for a signed-in account. */
  viewerId?: string | null;
  subject?: string;
};

export function RateStreamSheet({ visible, onClose, eventId, viewerId, subject }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { tr } = useSharedT();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setStars(0);
    setComment('');
    setError(null);
    setDone(false);
    let alive = true;
    fetchStreamRating(eventId, viewerId)
      .then((r) => {
        if (!alive || !r?.userRating) return;
        setStars(r.userRating);
        setComment(r.userRatingComment ?? '');
      })
      .catch(() => undefined); // The earlier rating is a convenience; the sheet works without it.
    return () => {
      alive = false;
    };
  }, [visible, eventId, viewerId]);

  const send = async () => {
    if (busy || stars < 1) return;
    setBusy(true);
    setError(null);
    try {
      await submitStreamRating(eventId, stars, comment, viewerId);
      setDone(true);
      setTimeout(onClose, 1200);
    } catch (e) {
      const msg = e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : '';
      setError(msg || tr('We could not save your rating. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (next) return <next.Rate open={visible} close={onClose} subject={subject} stars={stars} setStars={setStars} note={comment} setNote={(t) => setComment(t.slice(0, MAX_RATING_COMMENT))} busy={busy} bad={error} done={done} send={send} />;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <GlassScrim style={styles.backdrop} onPress={onClose}>
          <GlassSheetHost style={styles.sheet}>
            <Text style={styles.title}>{tr('Rate this stream')}</Text>
            {subject ? <Text style={styles.hint}>{subject}</Text> : null}

            <View style={styles.stars} accessibilityRole="radiogroup">
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setStars(n)}
                  hitSlop={6}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: n === stars }}
                  accessibilityLabel={tr(`${n} out of 5`)}
                  style={styles.starBtn}
                >
                  <Ionicons name={n <= stars ? 'star' : 'star-outline'} size={32} color={n <= stars ? colors.warning : colors.textMuted} />
                </Pressable>
              ))}
            </View>

            <Input
              placeholder="Add a note (optional)"
              value={comment}
              onChangeText={(t) => setComment(t.slice(0, MAX_RATING_COMMENT))}
              multiline
            />

            {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
            {done ? <Text style={styles.thanks}>{tr('Thanks for rating this stream.')}</Text> : null}

            <Button title={tr('Send rating')} onPress={send} loading={busy} disabled={stars < 1 || done} />
            <Button title={tr('Cancel')} variant="ghost" onPress={onClose} disabled={busy} />
          </GlassSheetHost>
        </GlassScrim>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { padding: spacing.xl, gap: spacing.sm },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: c.text },
  hint: { fontSize: fontSize.sm, color: c.textMuted },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, marginVertical: spacing.sm },
  starBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  error: { fontSize: fontSize.xs, color: c.error },
  thanks: { fontSize: fontSize.sm, color: c.success, textAlign: 'center' },
}));
