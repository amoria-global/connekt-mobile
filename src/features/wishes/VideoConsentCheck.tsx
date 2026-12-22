import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fontSize, makeStyles, radii, spacing, useTheme } from '@/theme';
import { WISH_VIDEO_CONSENT } from './types';

/**
 * The agreement a sender ticks before a video wish goes. Unticked by default. The sentence is the label, so what
 * the sender reads is what the backend stores as proof (WISH_VIDEO_CONSENT must stay identical to the server copy).
 */
export function VideoConsentCheck({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View testID="video-consent">
      <Pressable
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={WISH_VIDEO_CONSENT}
        hitSlop={8}
        style={styles.row}
      >
        <View style={[styles.box, checked && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
          {checked ? <Ionicons name="checkmark" size={14} color={colors.textOnPrimary} /> : null}
        </View>
        <Text style={styles.text}>{WISH_VIDEO_CONSENT}</Text>
      </Pressable>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: radii.sm, borderWidth: 1.5, borderColor: c.border, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  text: { flex: 1, color: c.textMuted, fontSize: fontSize.xs, lineHeight: 17 },
  error: { color: c.error, fontSize: 12, marginTop: 4 },
}));
