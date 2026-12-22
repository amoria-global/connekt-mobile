import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { fontSize, fontWeight, makeStyles, radii, spacing } from '@/theme';
import { VideoConsentCheck } from '@/features/wishes/VideoConsentCheck';
import { MAX_WISH_VIDEO_SECONDS, WISH_VIDEO_CONSENT_MISSING } from '@/features/wishes/types';

/**
 * Asked before the camera opens for a video message in the live chat: the sender ticks the same agreement as for a
 * video wish (unticked every time), and only then is the camera opened. `onConfirm` is the proof that they agreed.
 */
export function ChatVideoConsentModal({ visible, onCancel, onConfirm }: { visible: boolean; onCancel: () => void; onConfirm: () => void }) {
  const styles = useStyles();
  const [ticked, setTicked] = useState(false);
  const [error, setError] = useState<string | undefined>();
  useEffect(() => {
    if (visible) {
      setTicked(false);
      setError(undefined);
    }
  }, [visible]);

  const confirm = () => {
    if (!ticked) {
      setError(WISH_VIDEO_CONSENT_MISSING);
      return;
    }
    onConfirm();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel} statusBarTranslucent>
      <GlassScrim onPress={onCancel} style={styles.scrim}>
        <GlassSheetHost variant="dialog" style={styles.card}>
          <Text style={styles.title} accessibilityRole="header">
            Send a video message
          </Text>
          <Text style={styles.sub}>Record up to {MAX_WISH_VIDEO_SECONDS} seconds. Everyone watching sees it in the chat.</Text>
          <VideoConsentCheck
            checked={ticked}
            onChange={(v) => {
              setTicked(v);
              if (v) setError(undefined);
            }}
            error={error}
          />
          <View style={styles.actions}>
            <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel" style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={confirm}
              accessibilityRole="button"
              accessibilityLabel="Record video"
              accessibilityState={{ disabled: !ticked }}
              style={[styles.go, !ticked && { opacity: 0.55 }]}
            >
              <Text style={styles.goText}>Record video</Text>
            </Pressable>
          </View>
        </GlassSheetHost>
      </GlassScrim>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 420, padding: spacing.lg, gap: spacing.md },
  title: { color: c.text, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  sub: { color: c.textMuted, fontSize: fontSize.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.xs },
  cancel: { minHeight: 44, paddingHorizontal: spacing.md, justifyContent: 'center' },
  cancelText: { color: c.textMuted, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  go: { minHeight: 44, paddingHorizontal: spacing.lg, borderRadius: radii.full, backgroundColor: c.primary, justifyContent: 'center' },
  goText: { color: c.textOnPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
}));
