/**
 * Tap a ready-made line to use it as the card message. The lines come from the server with the card designs, so the
 * app and the web show the same ones for an event (a burial never gets a wedding line). Nothing shows if they cannot load.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fontSize, fontWeight, makeStyles, radii, spacing } from '@/theme';

export function WishSuggestions({ lines, onPick, disabled, title = 'Need ideas? Tap a line to use it.' }: { title?: string; lines: string[]; onPick: (line: string) => void; disabled?: boolean }) {
  const styles = useStyles();
  if (lines.length === 0) return null;
  return (
    <View style={styles.wrap} accessibilityLabel="Ready-made lines for your card">
      <Text style={styles.title}>{title}</Text>
      <View style={styles.row}>
        {lines.map((l) => (
          <Pressable
            key={l}
            onPress={() => onPick(l)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`Use: ${l}`}
            hitSlop={{ top: 4, bottom: 4 }}
            style={({ pressed }) => [styles.chip, (pressed || disabled) && { opacity: 0.6 }]}
          >
            <Text style={styles.chipText}>{l}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    wrap: { gap: spacing.xs },
    title: { color: c.textMuted, fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.full, borderWidth: 1, borderColor: c.stroke, backgroundColor: c.well },
    chipText: { color: c.text, fontSize: fontSize.sm },
  }),
);
