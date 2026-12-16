/**
 * Weekly availability: the days and hours a photographer is open to bookings, one window per day. It is the phone side of the
 * dashboard's availability panel and uses the same three backend routes (BKG-19). The pure plan and diff live in
 * features/availability/weekly.ts; this screen only collects the choice and reports what happened.
 */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { Button, PrimaryButton } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { Screen } from '@/components/ui/Screen';
import { showToast } from '@/features/errors/store';
import { fetchSavedAvailability, saveWeek } from '@/features/availability/api';
import {
  DAYS,
  firstInvalidDay,
  formatTime,
  fromDate,
  planFromSaved,
  toDate,
  type Day,
  type SavedWindow,
  type WeekPlan,
} from '@/features/availability/weekly';
import { useSharedT } from '@/i18n/sharedStrings';
import { isApiError } from '@/store/auth';
import { fonts, fontSize, makeStyles, radii, spacing, useTheme } from '@/theme';

type Picking = { day: Day; field: 'start' | 'end' } | null;

const DAY_LABEL: Record<Day, string> = {
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday',
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday',
};

export default function AvailabilityScreen() {
  const styles = useStyles();
  const { colors, isDark } = useTheme();
  const { tr } = useSharedT();
  const router = useRouter();

  const [saved, setSaved] = useState<SavedWindow[]>([]);
  const [plan, setPlan] = useState<WeekPlan | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState<Picking>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const rows = await fetchSavedAvailability();
      setSaved(rows);
      setPlan(planFromSaved(rows));
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = (day: Day, change: Partial<WeekPlan[Day]>) =>
    setPlan((p) => (p ? { ...p, [day]: { ...p[day], ...change } } : p));

  const save = async () => {
    if (!plan || saving) return;
    const bad = firstInvalidDay(plan);
    if (bad) {
      setError(tr(`${DAY_LABEL[bad]} ends before it starts. Change the times or turn the day off.`));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveWeek(saved, plan);
      showToast({ message: tr('Availability saved'), tone: 'info' });
      router.back();
    } catch (e) {
      // Some days may already be saved; reload so the screen shows what the server holds now.
      setError(isApiError(e) && e.message ? e.message : tr('We could not save your availability. Please try again.'));
      void load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr('Back')} hitSlop={8} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">{tr('Availability')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.lead}>{tr('Choose the days and hours you take bookings. Clients see these on your profile.')}</Text>

        {state === 'loading' ? (
          <View style={styles.center}><ActivityIndicator color={colors.accent} /></View>
        ) : state === 'error' || !plan ? (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Text style={styles.errorText}>{tr('We could not load your availability.')}</Text>
            <Button title={tr('Try again')} variant="outline" onPress={() => void load()} />
          </View>
        ) : (
          <>
            <GlassCard style={styles.list}>
              {DAYS.map((d, i) => {
                const row = plan[d];
                return (
                  <View key={d} style={[styles.row, i > 0 && styles.rowBorder]}>
                    <View style={styles.rowTop}>
                      <Text style={styles.dayName}>{tr(DAY_LABEL[d])}</Text>
                      <Switch
                        value={row.enabled}
                        onValueChange={(v) => patch(d, { enabled: v })}
                        accessibilityLabel={tr(`${DAY_LABEL[d]} available`)}
                        trackColor={{ true: colors.primary, false: colors.stroke }}
                      />
                    </View>
                    {row.enabled ? (
                      <View style={styles.times}>
                        <Pressable
                          style={styles.timeBtn}
                          onPress={() => setPicking({ day: d, field: 'start' })}
                          accessibilityRole="button"
                          accessibilityLabel={tr(`${DAY_LABEL[d]} opens at ${formatTime(row.start)}`)}
                        >
                          <Text style={styles.timeText}>{formatTime(row.start)}</Text>
                        </Pressable>
                        <Text style={styles.to}>{tr('to')}</Text>
                        <Pressable
                          style={styles.timeBtn}
                          onPress={() => setPicking({ day: d, field: 'end' })}
                          accessibilityRole="button"
                          accessibilityLabel={tr(`${DAY_LABEL[d]} closes at ${formatTime(row.end)}`)}
                        >
                          <Text style={styles.timeText}>{formatTime(row.end)}</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Text style={styles.off}>{tr('Not taking bookings')}</Text>
                    )}
                  </View>
                );
              })}
            </GlassCard>

            {error ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <PrimaryButton title={tr('Save availability')} onPress={() => void save()} loading={saving} />
          </>
        )}
      </ScrollView>

      <DateTimePickerModal
        isVisible={picking !== null}
        mode="time"
        minuteInterval={15}
        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        themeVariant={isDark ? 'dark' : 'light'}
        isDarkModeEnabled={isDark}
        date={picking && plan ? toDate(plan[picking.day][picking.field]) : new Date()}
        onConfirm={(d) => {
          if (picking) patch(picking.day, { [picking.field]: fromDate(d) });
          setPicking(null);
        }}
        onCancel={() => setPicking(null)}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.glassSolid,
    borderWidth: 1,
    borderColor: c.stroke,
  },
  title: { color: c.text, fontFamily: fonts.display, fontSize: fontSize.xl },
  scroll: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  lead: { color: c.textSoft, fontFamily: fonts.regular, fontSize: fontSize.sm, lineHeight: 20 },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  list: { padding: 0, overflow: 'hidden' },
  row: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.sm, minHeight: 56 },
  rowBorder: { borderTopWidth: 1, borderTopColor: c.borderSoft },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayName: { color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  times: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  timeBtn: {
    minHeight: 44,
    minWidth: 96,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: c.tint,
    borderWidth: 1,
    borderColor: c.stroke,
  },
  timeText: { color: c.text, fontFamily: fonts.medium, fontSize: fontSize.sm },
  to: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.xs },
  off: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.xs },
  errorBox: { gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, backgroundColor: c.errorBg, borderWidth: 1, borderColor: c.errorLine },
  errorText: { color: c.error, fontFamily: fonts.medium, fontSize: fontSize.xs },
}));
