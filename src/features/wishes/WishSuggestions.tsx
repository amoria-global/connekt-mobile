/**
 * Tap a ready-made line to use it as the card message. The lines come from the server with the card designs, so the
 * app and the web show the same ones for an event (a burial never gets a wedding line). Nothing shows if they cannot load.
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '@/api/client';
import type { ApiEnvelope } from '@/types';
import { fontSize, fontWeight, makeStyles, radii, spacing } from '@/theme';

type Catalogue = { suggestions?: unknown };

export function useWishSuggestions(eventId: string): string[] {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    if (!eventId) return;
    let live = true;
    api
      .get<ApiEnvelope<Catalogue>>(`/public/events/${encodeURIComponent(eventId)}/wish-cards/templates`, { skipAuth: true })
      .then((res) => {
        const raw = res?.action === 1 ? res.data?.suggestions : null;
        if (live && Array.isArray(raw)) setLines(raw.filter((l): l is string => typeof l === 'string'));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [eventId]);
  return lines;
}

export function WishSuggestions({ lines, onPick, disabled }: { lines: string[]; onPick: (line: string) => void; disabled?: boolean }) {
  const styles = useStyles();
  if (lines.length === 0) return null;
  return (
    <View style={styles.wrap} accessibilityLabel="Ready-made lines for your card">
      <Text style={styles.title}>Need ideas? Tap a line to use it.</Text>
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
