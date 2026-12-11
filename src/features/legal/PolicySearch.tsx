import { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { Input } from '@/components/ui/Input';
import { useLanguage } from '@/hooks/useLanguage';
import { fontSize, makeStyles, radii, spacing, useTheme } from '@/theme';
import { searchPolicy, searchTerms, splitByTerms, type PolicySection } from './searchPolicy';

/** Text with the searched words picked out in bold on a soft highlight. Plain text when there is no query. */
export function Highlighted({ text, query, style }: { text: string; query: string; style?: object }) {
  const styles = useStyles();
  const terms = useMemo(() => searchTerms(query), [query]);
  if (terms.length === 0) return <Text style={style}>{text}</Text>;
  return (
    <Text style={style}>
      {splitByTerms(text, terms).map((p, i) =>
        p.match ? (
          <Text key={i} style={styles.mark}>
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}

interface Props {
  sections: PolicySection[];
  query: string;
  onQueryChange: (q: string) => void;
  /** Called with the section index when a result is chosen; the screen scrolls to it. */
  onSelect: (index: number) => void;
}

export function PolicySearch({ sections, query, onQueryChange, onSelect }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const hits = useMemo(() => searchPolicy(sections, query), [sections, query]);
  const active = query.trim().length > 0;

  return (
    <View style={styles.wrap}>
      <Input
        value={query}
        onChangeText={onQueryChange}
        placeholder={t('b4_policySearchPlaceholder')}
        accessibilityLabel={t('b4_policySearchPlaceholder')}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        leftElement={<Ionicons name="search" size={18} color={colors.textMuted} />}
      />
      {active ? (
        <View style={styles.panel}>
          <Text style={styles.count} accessibilityLiveRegion="polite">
            {hits.length === 0
              ? t('b4_policySearchNone')
              : t('b4_policySearchCount').replace('{count}', String(hits.length))}
          </Text>
          {hits.map((h) => (
            <Pressable
              key={h.index}
              style={({ pressed }) => [styles.hit, pressed && styles.hitPressed]}
              onPress={() => onSelect(h.index)}
              accessibilityRole="button"
              accessibilityLabel={h.title}
            >
              <Highlighted text={h.title} query={query} style={styles.hitTitle} />
              <Highlighted text={h.snippet} query={query} style={styles.hitSnippet} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { marginBottom: spacing.xl },
  panel: {
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radii.lg,
    backgroundColor: c.card,
    overflow: 'hidden',
  },
  count: { fontSize: fontSize.sm, color: c.textMuted, padding: spacing.md },
  hit: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderTopWidth: 1, borderTopColor: c.border },
  hitPressed: { backgroundColor: c.surfaceMuted },
  hitTitle: { fontSize: fontSize.md, fontWeight: '700', color: c.link },
  hitSnippet: { fontSize: fontSize.sm, color: c.textMuted, marginTop: spacing.xs, lineHeight: 20 },
  mark: { backgroundColor: c.warningLine, color: c.text, fontWeight: '700' },
}));
