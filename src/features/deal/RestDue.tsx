/** On an album whose booking is not fully paid: the photos can be looked at, downloads open with the payment. */
import { Text } from 'react-native';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, radii, spacing } from '@/theme';

const WORDS = {
  en: { pay: (m: string) => `Pay the rest, ${m}`, line: (d: string) => `Your photos are here to look at. Downloads open as soon as the rest is paid, by ${d}.` },
  fr: { pay: (m: string) => `Payer le reste, ${m}`, line: (d: string) => `Vos photos sont là, vous pouvez les regarder. Les téléchargements s’ouvrent dès que le reste est payé, avant le ${d}.` },
  es: { pay: (m: string) => `Pagar el resto, ${m}`, line: (d: string) => `Tus fotos ya están aquí para verlas. Las descargas se abren en cuanto se pague el resto, antes del ${d}.` },
};

export function RestDue({ rest, onPay }: { rest: { due?: number; currency?: string; by?: string }; onPay?: () => void }) {
  const styles = useStyles();
  const language = useLanguage((s) => s.language) as keyof typeof WORDS;
  const w = WORDS[language] ?? WORDS.en;
  const day = rest.by ? new Date(rest.by).toLocaleDateString(language, { day: 'numeric', month: 'long' }) : '';
  return (
    <GlassCard style={styles.card}>
      <Text style={styles.line}>{w.line(day)}</Text>
      {onPay ? <Button title={w.pay(`${rest.currency ?? ''} ${(rest.due ?? 0).toLocaleString('en')}`.trim())} raised onPress={onPay} /> : null}
    </GlassCard>
  );
}
const useStyles = makeStyles((c) => ({
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.lg, marginBottom: spacing.md },
  line: { fontFamily: fonts.semibold, fontSize: fontSize.md, lineHeight: 21, color: c.text },
}));
