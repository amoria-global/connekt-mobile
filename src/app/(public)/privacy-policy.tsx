import { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { PRIVACY_SECTIONS } from '@/content/privacyPolicy';
import { useLanguage } from '@/hooks/useLanguage';
import { Highlighted, PolicySearch } from '@/features/legal/PolicySearch';
import { spacing, fontSize, makeStyles } from '@/theme';

export default function PrivacyPolicyScreen() {
  const styles = useStyles();
  const { t } = useLanguage();
  const scroller = useRef<ScrollView>(null);
  const tops = useRef<Record<number, number>>({});
  const [query, setQuery] = useState('');
  return (
    <Screen padded={false}>
      <ScrollView ref={scroller} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>{t('b4_privacyTitle')}</Text>
          <Text style={styles.subtitle}>{t('b4_privacySubtitle')}</Text>
          <Text style={styles.updated}>{t('b4_amoriaCompany')}</Text>
        </View>

        <PolicySearch
          sections={PRIVACY_SECTIONS}
          query={query}
          onQueryChange={setQuery}
          onSelect={(i) => scroller.current?.scrollTo({ y: Math.max(0, (tops.current[i] ?? 0) - 8), animated: true })}
        />

        {PRIVACY_SECTIONS.map((section, idx) => (
          <View
            key={section.id ?? idx}
            style={styles.section}
            onLayout={(e) => {
              tops.current[idx] = e.nativeEvent.layout.y;
            }}
          >
            <Highlighted text={section.title} query={query} style={styles.sectionTitle} />
            <Highlighted text={section.content} query={query} style={styles.bodyText} />
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  header: { marginBottom: spacing.xxl, alignItems: 'center' },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: c.text,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: { fontSize: fontSize.md, color: c.primary, fontWeight: '600', textAlign: 'center' },
  updated: { fontSize: fontSize.xs, color: c.textMuted, marginTop: spacing.xs, textAlign: 'center' },
  section: { marginBottom: spacing.xl },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: c.text,
    marginBottom: spacing.md,
  },
  bodyText: { fontSize: fontSize.md, color: c.textMuted, lineHeight: 24 },
}));
