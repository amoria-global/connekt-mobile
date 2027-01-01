/**
 * The wish page a shared link or QR opens (connekt://wish/<id>, and https://connekyt.com/wish/<id> on the web with the
 * same layout): the event's cover, date and title, an optional "<Name> invited you" line, then the wish form. Wishes go
 * through the same endpoint and host approval as the ones sent from the event page. A finished, cancelled or unpublished
 * event shows the closed message instead of the form.
 */
import { Naming } from '@/features/wishes/Say';
import { lookOf, nameOf, sayFor } from '@/features/wishes/naming';
import { pic } from '@/utils/pic';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/ui/Screen';
import { getPublicEventDetailed } from '@/features/events/api';
import { eventWhen } from '@/features/events/eventWhen';
import { WishTable } from '@/features/wishes/WishTable';
import { invitedByLine, wishesOpen } from '@/features/wishes/wishPage';
import { invitesOn, WISH_INVITES_OFF_NOTICE } from '@/features/wishes/wishInvites';
import { useAsync } from '@/hooks/useAsync';
import { fontSize, fontWeight, makeStyles, onFill, radii, spacing, useTheme } from '@/theme';
import { EVENT_COVER_PLACEHOLDER } from '@/utils/placeholders';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { Wish: (require('@/next/hall/Wish') as typeof import('@/next/hall/Wish')).default, Wait: (require('@/next/hall/One') as typeof import('@/next/hall/One')).HallWait } : null;

export default function WishPageScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { data, loading, error, refresh } = useAsync(useCallback(() => getPublicEventDetailed(id), [id]));

  const back = (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as Href))}
      hitSlop={10}
      style={[styles.back, { top: insets.top + 8 }]}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <Ionicons name="chevron-back" size={22} color={onFill} />
    </Pressable>
  );

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));
  if (next && (loading || error || !data || data.title === 'Untitled event')) return <next.Wait lost={loading ? false : 'not-found'} again={() => void refresh()} back={leave} />;
  if (loading) {
    return (
      <Screen padded={false} edges={[]}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  // An unpublished event answers "not available": nothing about it is shown, only that wishes cannot be sent.
  if (error || !data) {
    return (
      <Screen padded={false} edges={[]}>
        {back}
        <View style={styles.center}>
          <Ionicons name="heart-dislike-outline" size={28} color={colors.textMuted} />
          <Text style={styles.closedTitle}>{'Wishes for this event are closed'}</Text>
          <Text style={styles.sub}>This event is not available right now.</Text>
        </View>
      </Screen>
    );
  }

  const invitesAllowed = invitesOn(data.allowWishInvites);
  const open = wishesOpen(data) && invitesAllowed;
  const when = eventWhen(data);
  const event = nameOf(data), say = sayFor(event);
  const line = invitedByLine(from), invited = line && say(line);
  const chip = [when.date.toUpperCase(), when.time.split(' · ')[0]].filter(Boolean).join(' · ');

  if (next) return <Naming event={event}><next.Wish title={data.title} src={data.eventPhoto ? pic(data.eventPhoto, 1080) : EVENT_COVER_PLACEHOLDER} date={data.eventDate} start={data.startTime} place={data.location} back={leave} see={() => router.push(`/(public)/event/${id}` as unknown as Href)} invited={invited || null} closed={open ? null : invitesAllowed ? say('Wishes for this event are closed') : say(WISH_INVITES_OFF_NOTICE)} table={<WishTable event={{ id, title: data.title, photo: data.eventPhoto, day: when.date }} via="invite" bare />} /></Naming>;

  return (
    <Screen padded={false} edges={[]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.hero}>
          <Image source={data.eventPhoto ? pic(data.eventPhoto, 1080) : EVENT_COVER_PLACEHOLDER} style={styles.cover} contentFit="cover" transition={250} accessibilityLabel={`Cover image for ${data.title}`} />
          <LinearGradient colors={['transparent', 'rgba(8,16,32,0.92)']} style={styles.scrim} />
          {back}
          <View style={styles.heroText}>
            {chip ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>{chip}</Text>
              </View>
            ) : null}
            <Text style={styles.title} accessibilityRole="header">
              {data.title}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          {open ? (
            <>
              {invited ? (
                <View style={styles.invited}>
                  <Ionicons name={lookOf(event) === 'love' ? 'heart' : 'mail-open-outline'} size={16} color={colors.accent} />
                  <Text style={styles.invitedText}>{invited}</Text>
                </View>
              ) : null}
              <Naming event={event}><WishTable event={{ id, title: data.title, photo: data.eventPhoto, day: when.date }} via="invite" bare /></Naming>
            </>
          ) : (
            <View style={styles.closed}>
              <Ionicons name="lock-closed-outline" size={22} color={colors.textMuted} />
              <Text style={styles.closedTitle}>{invitesAllowed ? say('Wishes for this event are closed') : say(WISH_INVITES_OFF_NOTICE)}</Text>
            </View>
          )}
          <View style={styles.links}>
            <Pressable onPress={() => router.push(`/(public)/event/${id}` as unknown as Href)} hitSlop={12} style={styles.link} accessibilityRole="link" accessibilityLabel="View event">
              <Text style={styles.linkText}>View event →</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    scroll: { paddingBottom: 96 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.xl },
    hero: { height: 300, justifyContent: 'flex-end' },
    cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    back: { position: 'absolute', left: spacing.md, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
    heroText: { padding: spacing.lg, gap: spacing.sm },
    chip: { alignSelf: 'flex-start', backgroundColor: c.primary, borderRadius: radii.sm, paddingHorizontal: 10, paddingVertical: 4 },
    chipText: { color: onFill, fontSize: 11, fontWeight: fontWeight.bold, letterSpacing: 0.4 },
    title: { color: onFill, fontSize: 26, fontWeight: fontWeight.bold },
    body: { padding: spacing.lg, gap: spacing.md },
    invited: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radii.md, borderWidth: 1, borderColor: c.stroke, backgroundColor: c.surface, padding: spacing.md },
    invitedText: { flex: 1, color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
    sub: { fontSize: fontSize.sm, color: c.textMuted, lineHeight: 20 },
    closed: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
    closedTitle: { color: c.text, fontSize: fontSize.md, fontWeight: fontWeight.bold, textAlign: 'center' },
    links: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    link: { minHeight: 44, justifyContent: 'center' },
    linkText: { color: c.link, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  }),
);
