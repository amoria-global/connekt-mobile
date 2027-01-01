import { Text, View } from 'react-native';
import { useRole } from '@/features/auth/role';
import { spacing, fontSize, fontWeight, fonts, makeStyles } from '@/theme';
import { useSharedT } from '@/i18n/sharedStrings';
import { NEXT } from '@/next/shell/flag';

/** The new look draws this piece itself (src/next/bridge.tsx). Loaded only behind the switch, so tests and releases never touch it. */
const next = NEXT ? (require('@/next/bridge') as typeof import('@/next/bridge')) : null;

/**
 * Standard page header.
 */
/**
 * `duplicatesHeader`: the native stack header already shows this exact title. Photographer screens then keep only
 * the subtitle, as a lead line, instead of saying the same words twice. Other roles are unchanged.
 */
function OldScreenHeader({
  title,
  subtitle,
  duplicatesHeader,
}: {
  title: string;
  subtitle?: string;
  duplicatesHeader?: boolean;
}) {
  const styles = useStyles();
  const { tr } = useSharedT();
  const flat = useRole().isPhotographer;
  if (flat && duplicatesHeader) {
    return subtitle ? (
      <View style={styles.leadWrap}>
        <Text style={styles.subtitle}>{tr(subtitle)}</Text>
      </View>
    ) : null;
  }

  return (
    <View style={[styles.wrap, flat && styles.wrapFlat]}>
      <Text style={[styles.title, flat && styles.titleFlat]} accessibilityRole="header">{tr(title)}</Text>
      {subtitle ? <Text style={styles.subtitle}>{tr(subtitle)}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: 2 },
  leadWrap: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xs },
  wrapFlat: { paddingTop: spacing.md, paddingBottom: spacing.sm },
  titleFlat: { fontSize: fontSize.xl },
  title: { fontFamily: fonts.bold, fontSize: fontSize['2xl'], fontWeight: fontWeight.extrabold, color: c.text },
  subtitle: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: c.textMuted },
}));

export const ScreenHeader: typeof OldScreenHeader = next ? (next.ScreenTitle as unknown as typeof OldScreenHeader) : OldScreenHeader;
