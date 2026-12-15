/** Choose another photographer for an event whose booking was declined. See `rebook.ts`. */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { isApiError } from '@/store/auth';
import { fonts, fontSize, fontWeight, makeStyles, radii, spacing, useTheme } from '@/theme';
import {
  browseRebookPhotographers,
  getRebookOptions,
  rebookEvent,
  type RebookCandidate,
  type RebookOptions,
} from './rebook';

type Load = 'loading' | 'ready' | 'error';

export function RebookSheet({
  visible,
  eventId,
  eventTitle,
  onClose,
  onDone,
}: {
  visible: boolean;
  eventId: string;
  eventTitle?: string;
  onClose: () => void;
  /** Fires once the request is sent, so the caller can refresh its list. */
  onDone: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [load, setLoad] = useState<Load>('loading');
  const [options, setOptions] = useState<RebookOptions | null>(null);
  const [all, setAll] = useState<RebookCandidate[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [picked, setPicked] = useState<{ photographerId: string; packageId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const fetchOptions = useCallback(async () => {
    setLoad('loading');
    setError(null);
    try {
      setOptions(await getRebookOptions(eventId));
      setLoad('ready');
    } catch (e) {
      setError(isApiError(e) ? e.message : 'Could not load photographers.');
      setLoad('error');
    }
  }, [eventId]);

  useEffect(() => {
    if (!visible) return;
    setPicked(null);
    setShowAll(false);
    setAll(null);
    setSent(false);
    void fetchOptions();
  }, [visible, fetchOptions]);

  const openAll = async () => {
    setShowAll(true);
    if (all) return;
    try {
      setAll(await browseRebookPhotographers(eventId));
    } catch (e) {
      setError(isApiError(e) ? e.message : 'Could not load photographers.');
      setAll([]);
    }
  };

  const submit = async () => {
    if (!picked || !options) return;
    setBusy(true);
    setError(null);
    try {
      await rebookEvent(eventId, { ...picked, escrowPercentage: options.escrowPercentage, notes: options.notes });
      setSent(true);
      onDone();
    } catch (e) {
      setError(isApiError(e) ? e.message : 'Could not send your request. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const list = showAll ? (all ?? []) : (options?.candidates ?? []);

  const renderCandidate = (c: RebookCandidate) => {
    const pkg = c.packages.find((p) => p.id === (picked?.photographerId === c.id ? picked.packageId : c.suggestedPackageId)) ?? c.packages[0];
    const selected = picked?.photographerId === c.id;
    return (
      <Pressable
        key={c.id}
        onPress={() => pkg && setPicked({ photographerId: c.id, packageId: pkg.id })}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${c.name}${pkg ? `, ${pkg.name}, ${pkg.currency ?? ''} ${pkg.price.toLocaleString()}` : ''}`}
        style={[styles.row, selected && styles.rowSelected]}
      >
        <View style={styles.rowText}>
          <Text style={styles.name} numberOfLines={1}>{c.name}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {[c.address, c.rating ? `${c.rating.toFixed(1)} rating` : null, c.categoryMatch ? 'Matches your event' : null].filter(Boolean).join(' · ')}
          </Text>
          {pkg ? (
            <Text style={styles.pkg}>{pkg.name} · {pkg.currency ?? ''} {pkg.price.toLocaleString()}</Text>
          ) : (
            <Text style={styles.sub}>No packages available</Text>
          )}
        </View>
        {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primaryLight} /> : null}
      </Pressable>
    );
  };

  return (
    <Sheet
      visible={visible}
      title={sent ? 'Request sent' : 'Choose another photographer'}
      subtitle={eventTitle}
      onClose={onClose}
      busy={busy}
      footer={
        sent ? (
          <Button title="Done" onPress={onClose} />
        ) : (
          <Button
            title={busy ? 'Sending…' : 'Send request'}
            onPress={() => void submit()}
            disabled={!picked || busy}
          />
        )
      }
    >
      {sent ? (
        <Text style={styles.sub}>Your event details were sent to the new photographer. You will be told when they answer.</Text>
      ) : load === 'loading' ? (
        <ActivityIndicator color={colors.primary} />
      ) : load === 'error' ? (
        <View style={styles.gap}>
          <Text style={styles.error}>{error}</Text>
          <Button title="Try again" onPress={() => void fetchOptions()} />
        </View>
      ) : (
        <View style={styles.gap}>
          <Text style={styles.sub}>
            {showAll
              ? 'Every photographer who is free on your date.'
              : 'Photographers matched to your event. Your details are reused, so there is nothing to type again.'}
          </Text>
          {list.length === 0 ? (
            <Text style={styles.sub}>{showAll ? 'No photographers are available.' : 'No close matches were found.'}</Text>
          ) : (
            list.map(renderCandidate)
          )}
          {!showAll ? <Button title="Browse all photographers" variant="ghost" onPress={() => void openAll()} /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      )}
    </Sheet>
  );
}

const useStyles = makeStyles((c) => ({
  gap: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.stroke,
  },
  rowSelected: { backgroundColor: c.well, borderColor: c.primaryLight },
  rowText: { flex: 1, gap: 2 },
  name: { color: c.text, fontSize: fontSize.md, fontFamily: fonts.bold, fontWeight: fontWeight.bold },
  sub: { color: c.textMuted, fontSize: fontSize.sm, fontFamily: fonts.regular },
  pkg: { color: c.text, fontSize: fontSize.sm, fontFamily: fonts.semibold, fontWeight: fontWeight.semibold },
  error: { color: c.error, fontSize: fontSize.sm, fontFamily: fonts.regular },
}));
