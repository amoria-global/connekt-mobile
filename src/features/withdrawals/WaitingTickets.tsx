/** Ticket money of events that have not taken place yet: which one, how much, and from when it can be taken out. */
import { Text, View } from 'react-native';
import { GlassCard } from '@/components/ui/GlassCard';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, radii, spacing } from '@/theme';
import type { WaitingTicket } from './model';

const WORDS = {
  en: { title: 'Ticket money that waits for its event', off: 'This event was cancelled. The buyers get their money back first.', from: (d: string) => `You can take it out from ${d}` },
  fr: { title: 'L’argent des billets qui attend son événement', off: 'Cet événement a été annulé. Les acheteurs sont remboursés d’abord.', from: (d: string) => `Vous pourrez le retirer à partir du ${d}` },
  es: { title: 'Dinero de entradas que espera su evento', off: 'Este evento se canceló. Primero se devuelve el dinero a los compradores.', from: (d: string) => `Podrás retirarlo desde el ${d}` },
};

export function WaitingTickets({ list, inFrancs }: { list: WaitingTicket[]; /** Francs for a dollar; 0 shows dollars. */ inFrancs: number }) {
  const styles = useStyles();
  const language = useLanguage((s) => s.language) as keyof typeof WORDS;
  const w = WORDS[language] ?? WORDS.en;
  return (
    <GlassCard style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">{w.title}</Text>
      {list.map((t) => (
        <View key={t.id} style={styles.row}>
          <View style={styles.words}><Text style={styles.event}>{t.event}</Text><Text style={styles.muted}>{t.cancelled ? w.off : t.from ? w.from(new Date(t.from).toLocaleDateString(language, { day: 'numeric', month: 'long' })) : ''}</Text></View>
          <Text style={styles.event}>{inFrancs > 0 ? `RWF ${Math.floor(t.usd * inFrancs).toLocaleString('en')}` : `USD ${t.usd.toFixed(2)}`}</Text>
        </View>
      ))}
    </GlassCard>
  );
}
const useStyles = makeStyles((c) => ({
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.lg },
  title: { fontFamily: fonts.bold, fontSize: fontSize.md, color: c.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  words: { flex: 1 },
  event: { fontFamily: fonts.semibold, fontSize: fontSize.md, color: c.text },
  muted: { fontFamily: fonts.regular, fontSize: fontSize.sm, lineHeight: 18, color: c.textMuted },
}));
