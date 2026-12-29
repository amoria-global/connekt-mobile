import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { env } from '@/config/env';
import { fetchJourney, type Journey } from '@/features/onboarding/api';
import { useLanguage } from '@/hooks/useLanguage';
import { fonts } from '@/theme';
import { darkroom } from '@/theme/darkroom';
import { standWords, studioWords } from './copy';
import { Pen } from './parts';

const SIGN = { UNFINISHED: 'color-wand-outline', WAITING: 'hourglass-outline', CHANGES: 'refresh-outline', HIDDEN: 'eye-off-outline' } as const;

/**
 * Where a photographer stands, said once and with the one thing to do about it. It replaces a "pending" that new accounts saw before they had
 * sent anything, and a percentage nobody could finish without a price list. Somebody whose page is public sees nothing: all is well.
 */
export function StandCard({ review, comment }: { review?: string | null; comment?: string | null }) {
  const { language, t } = useLanguage(), c = studioWords(language), w = standWords(language), router = useRouter(), [j, setJ] = useState<Journey | null>(null);
  useFocusEffect(useCallback(() => { let gone = false; void fetchJourney(review, comment).then((x) => { if (!gone) setJ(x); }); return () => { gone = true; }; }, [review, comment]));
  const at = j?.stage;
  if (!j || (at !== 'UNFINISHED' && at !== 'WAITING' && at !== 'CHANGES' && at !== 'HIDDEN')) return null;
  const [title, line, button] = w[at], day = at === 'WAITING';
  return (
    <LinearGradient colors={day ? [darkroom.day, darkroom.dayDeep] : [darkroom.lamp, darkroom.lampEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.card}>
      <View style={st.head}><Ionicons name={SIGN[at]} size={24} color={darkroom.white} /><Pen text={title} style={st.title} size={22} /></View>
      <Text style={st.line}>{line}</Text>
      {at === 'CHANGES' && (j.comment || comment) ? <View style={st.said}><Text style={st.saidText}>{j.comment || comment}</Text></View> : null}
      {!day && j.needs.length ? <View style={st.needs}>{j.needs.map((n) => <Text key={n} style={st.need}>{c.needs[n]}</Text>)}</View> : null}
      <View style={st.acts}><Pressable style={({ pressed }) => [st.button, day && st.quiet, pressed && { opacity: 0.75 }]} onPress={() => router.push('/profile-setup' as Href)} accessibilityRole="button"><Text style={[st.buttonText, day && { color: darkroom.white }]}>{button}</Text></Pressable>
        {/* What the studio does not ask for (more work, courses, company details) is on the website's profile page. */}
        <Pressable style={st.link} onPress={() => { void WebBrowser.openBrowserAsync(`${env.dashboardBaseUrl}/user/photographer/profile`); }} accessibilityRole="link"><Text style={st.linkText}>{t('review_edit_web')}</Text></Pressable></View>
    </LinearGradient>
  );
}
const st = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 12, padding: 18, borderRadius: 20 }, head: { flexDirection: 'row', alignItems: 'center', gap: 10 }, title: { flex: 1, color: darkroom.white, fontFamily: fonts.bold, fontSize: 21, lineHeight: 30 }, line: { marginTop: 6, color: darkroom.softer, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  said: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: darkroom.note }, saidText: { color: darkroom.ink, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 }, needs: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 }, need: { overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: darkroom.glass, color: darkroom.white, fontFamily: fonts.medium, fontSize: 13 },
  acts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 16 }, link: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 12 }, linkText: { color: darkroom.white, fontFamily: fonts.semibold, fontSize: 14, textDecorationLine: 'underline' }, button: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 22, borderRadius: 23, backgroundColor: darkroom.white }, quiet: { backgroundColor: darkroom.glassMore }, buttonText: { color: darkroom.ink, fontFamily: fonts.bold, fontSize: 15 },
});
