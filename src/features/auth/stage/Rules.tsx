import { Text, View } from 'react-native';
import { fonts, makeStyles } from '@/theme';
import { things } from '@/theme/walls';
import { useLanguage } from '@/store/language';
import { stageWords } from './words';

/** What the server asks of a password. With `strong` also what joining asks: longer, or small and capital letters. */
export const passwordRules = (v: string, strong = false) => [v.length >= 8, /[a-zA-Z]/.test(v), /\d/.test(v), /[@!#$%^&*=+]/.test(v), ...(strong ? [v.length >= 12 || (/[a-z]/.test(v) && /[A-Z]/.test(v))] : [])];
export const goodPassword = (v: string, strong = false) => passwordRules(v, strong).every(Boolean);
/** How sharp the picture on the wire is while a password is typed. */
export const sharpness = (v: string) => (v ? Math.min(1, passwordRules(v, true).filter(Boolean).length * 0.16 + Math.min(v.length, 12) / 60) : 0);

/** The rules light up one after the other while somebody types. */
export function Rules({ value, strong }: { value: string; strong?: boolean }) {
  const styles = useStyles(), { language } = useLanguage(), words = stageWords(language).rules;
  return (
    <View style={styles.row}>
      {passwordRules(value, strong).map((ok, i) => <View key={i} style={[styles.chip, ok && styles.on]} accessible accessibilityLabel={`${words[i]}, ${ok ? 'done' : 'not yet'}`}><Text style={[styles.text, ok && styles.textOn]}>{ok ? '✓ ' : ''}{words[i]}</Text></View>)}
    </View>
  );
}
const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, chip: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: 14, backgroundColor: c.surfaceMuted }, on: { backgroundColor: things.ok },
  text: { fontSize: 13, color: c.textSoft }, textOn: { color: things.onOk, fontFamily: fonts.bold },
}));
