import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CustomerType } from '@/features/auth/types';
import { Hang, Peg, Thing, Wall } from '@/features/auth/stage/Stage';
import { stageWords } from '@/features/auth/stage/words';
import { Pen } from '@/features/onboarding/studio/parts';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, spacing, useTheme } from '@/theme';
import { things } from '@/theme/walls';

interface Props { visible: boolean; onClose: () => void; onSelectRole: (role: CustomerType) => void; initialRole?: CustomerType | null }
const ROLES = ['Photographer', 'Client', 'Coordinator'] as const;

/** Who somebody is, shown by what they will get: three walls to choose from. One press is enough, there is nothing to confirm. */
export function ChooseRoleBottomSheet({ visible, onClose, onSelectRole }: Props) {
  const styles = useStyles(), { colors, isDark } = useTheme(), insets = useSafeAreaInsets(), { language, t } = useLanguage(), w = stageWords(language);
  if (!visible) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={styles.page}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md }} bounces={false}>
          <Pressable onPress={onClose} hitSlop={8} style={styles.close} accessibilityRole="button" accessibilityLabel={w.close}><Ionicons name="close" size={24} color={colors.text} /></Pressable>
          <View style={styles.head}><Pen text={w.who} size={29} style={styles.title} tone={isDark ? undefined : colors.accent} /><Text style={styles.line}>{w.whoLine}</Text></View>
          {ROLES.map((r, i) => (
            <Pressable key={r} onPress={() => onSelectRole(r)} style={({ pressed }) => [styles.door, pressed && { opacity: 0.86 }]} accessibilityRole="button" accessibilityLabel={`${w.roles[r][0]}. ${w.roles[r][1]}`}>
              <Wall kind={r} />
              <View style={[styles.thing, r === 'Client' && { right: -70 }, r === 'Coordinator' && { right: -96 }]} pointerEvents="none"><Hang nudge={i} at={i % 2 ? 2.4 : -2.4}>{r !== 'Coordinator' && <Peg left={r === 'Client' ? '16%' : '50%'} />}<Thing kind={r} done={4} size={r === 'Client' ? 104 : r === 'Coordinator' ? 128 : 170} /></Hang></View>
              <LinearGradient colors={isDark ? things.doorDark : things.doorLight} locations={[0, 0.48, 0.74]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
              <View style={styles.words}><Text style={[styles.role, { color: isDark ? things.doorOnDark : things.doorInk }]}>{w.roles[r][0]}</Text><Text style={[styles.blurb, { color: isDark ? things.doorOnDarkSoft : things.doorInkSoft }]}>{w.roles[r][1]}</Text></View>
            </Pressable>
          ))}
          <Pressable onPress={onClose} hitSlop={8} style={styles.end} accessibilityRole="button"><Text style={styles.endText}>{t('alreadyHaveAccount')} <Text style={styles.link}>{t('signInBtn')}</Text></Text></Pressable>
        </ScrollView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  page: { flex: 1, backgroundColor: c.background },
  close: { width: 44, height: 44, marginLeft: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  head: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg, alignItems: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 29, lineHeight: 44, color: c.text, textAlign: 'center' },
  line: { fontSize: fontSize.md, color: c.textSoft, textAlign: 'center' },
  door: { flex: 1, minHeight: 168, overflow: 'hidden', justifyContent: 'flex-end' },
  thing: { position: 'absolute', right: 22, top: 12 },
  words: { width: '60%', padding: spacing.lg, paddingLeft: spacing.xl },
  role: { fontFamily: fonts.bold, fontSize: 23, lineHeight: 28 }, blurb: { fontSize: fontSize.sm, lineHeight: 19, marginTop: 2 },
  end: { alignItems: 'center', paddingTop: spacing.lg }, endText: { fontSize: fontSize.md, color: c.textSoft }, link: { fontFamily: fonts.bold, color: c.primary },
}));
