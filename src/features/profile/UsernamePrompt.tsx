import { useEffect, useState } from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconTile } from '@/components/ui/IconTile';
import { useSharedT } from '@/i18n/sharedStrings';
import { useAuth } from '@/store/auth';
import { isCreatorType } from '@/utils/publicName';
import { fonts, fontSize, makeStyles, spacing } from '@/theme';
import { fetchProfile } from './api';

/** True once we know a photographer or videographer has no username yet. Unknown (loading, failed) counts as no. */
export function useNeedsUsername(): boolean {
  const type = useAuth((s) => s.user?.customerType);
  const id = useAuth((s) => s.user?.customerId);
  const [needs, setNeeds] = useState(false);
  useEffect(() => {
    if (!isCreatorType(type)) {
      setNeeds(false);
      return;
    }
    let cancelled = false;
    fetchProfile(type)
      .then((p) => {
        if (!cancelled) setNeeds(!(p.preferredUsername ?? '').trim());
      })
      .catch(() => {
        /* a failed read must never claim the person has no username */
      });
    return () => {
      cancelled = true;
    };
  }, [type, id]);
  return needs;
}

/**
 * Asks a photographer without a username to choose one. Not dismissible: the username is the name clients see on cards,
 * search, chats and bookings, and it stays until it is set. It disappears as soon as a username is saved and the screen
 * is opened again.
 */
export function UsernamePrompt({ style }: { style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const { tr } = useSharedT();
  const router = useRouter();
  const needs = useNeedsUsername();
  if (!needs) return null;
  return (
    <GlassCard style={[styles.card, style]}>
      <View style={styles.top}>
        <IconTile icon="at-outline" tone="primary" size="lg" />
        <View style={styles.text}>
          <Text style={styles.title} accessibilityRole="header">{tr('Choose your username')}</Text>
          <Text style={styles.body}>
            {tr('Clients see your username on your card, in search, chats and bookings. Your real name stays on your profile page only.')}
          </Text>
        </View>
      </View>
      <Button title={tr('Set username')} onPress={() => router.push('/edit-profile' as Href)} />
    </GlassCard>
  );
}

const useStyles = makeStyles((c) => ({
  card: { gap: spacing.md, padding: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  title: { color: c.text, fontFamily: fonts.display, fontSize: fontSize.md },
  body: { color: c.textSoft, fontFamily: fonts.regular, fontSize: fontSize.sm, lineHeight: 20 },
}));
