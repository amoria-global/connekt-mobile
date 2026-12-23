import { useEffect, useRef } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { fontSize, fontWeight, makeStyles, radii, spacing } from '@/theme';
import { WISH_VIDEO_CONSENT } from './types';

/**
 * The last step of sending a video, in the live chat and for a wish: it comes after the video is ready and the person has
 * chosen to send it, never before. "Agree and send" is the agreement the backend stores with the time (`onAgree`), and
 * nothing leaves the phone until it is pressed. A tap beside the card does nothing, so a video is never lost by accident.
 * `cancelLabel` says what cancelling does: "Go back" where the video is kept, "Don't send" where it is dropped.
 */
export function VideoConsentModal({ visible, onAgree, onCancel, cancelLabel = 'Go back' }: { visible: boolean; onAgree: () => void; onCancel: () => void; cancelLabel?: string }) {
  const styles = useStyles();
  const done = useRef(false);
  useEffect(() => {
    if (visible) done.current = false;
  }, [visible]);

  const agree = () => {
    if (done.current) return; // a double tap sends once
    done.current = true;
    onAgree();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel} statusBarTranslucent>
      <GlassScrim style={styles.scrim}>
        <GlassSheetHost variant="dialog" style={styles.card}>
          <View testID="video-consent" style={styles.body}>
            <Text style={styles.title} accessibilityRole="header">
              One last step
            </Text>
            <Text style={styles.text}>{WISH_VIDEO_CONSENT}</Text>
            <View style={styles.actions}>
              <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel={cancelLabel} style={styles.cancel}>
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </Pressable>
              <Pressable onPress={agree} accessibilityRole="button" accessibilityLabel="Agree and send" style={styles.go}>
                <Text style={styles.goText}>Agree and send</Text>
              </Pressable>
            </View>
          </View>
        </GlassSheetHost>
      </GlassScrim>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 420, padding: spacing.lg },
  body: { gap: spacing.md },
  title: { color: c.text, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  text: { color: c.text, fontSize: fontSize.md, lineHeight: 23 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.xs },
  cancel: { minHeight: 46, paddingHorizontal: spacing.md, justifyContent: 'center' },
  cancelText: { color: c.textMuted, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  go: { minHeight: 46, paddingHorizontal: spacing.lg, borderRadius: radii.full, backgroundColor: c.primary, justifyContent: 'center' },
  goText: { color: c.textOnPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
}));
