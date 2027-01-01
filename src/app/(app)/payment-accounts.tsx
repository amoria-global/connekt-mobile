/**
 * Payment accounts: the mobile money and bank accounts withdrawals are paid
 * out to. Parity with the web dashboard's Preferences > Payment Accounts tab,
 * on the same withdrawal-methods endpoints (see features/paymentAccounts).
 */
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Alert } from '@/components/ui/dialog';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useRole } from '@/features/auth/role';
import { AddAccountSheet } from '@/features/paymentAccounts/AddAccountSheet';
import {
  deletePaymentAccount,
  listPaymentAccounts,
  setDefaultPaymentAccount,
} from '@/features/paymentAccounts/api';
import { maskAccountNumber, type PaymentAccount } from '@/features/paymentAccounts/model';
import { useAsync } from '@/hooks/useAsync';
import { parsePhone } from '@/lib/phoneKit';
import { isApiError, useAuth } from '@/store/auth';
import { useLanguage } from '@/store/language';
import { brandMarks, spacing, radii, fontSize, fontWeight, fonts, makeStyles, useTheme, type Palette } from '@/theme';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { Accounts: (require('@/next/money/Withdraw') as typeof import('@/next/money/Withdraw')).Accounts } : null;

const KIND_STYLE = (c: Palette): Record<PaymentAccount['kind'], { icon: 'phone-portrait-outline' | 'business-outline'; tint: string }> => ({
  mtn: { icon: 'phone-portrait-outline', tint: brandMarks.mtn },
  airtel: { icon: 'phone-portrait-outline', tint: brandMarks.airtel },
  bank: { icon: 'business-outline', tint: c.primary },});

export default function PaymentAccountsScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { t } = useLanguage();
  const { role } = useRole();
  const userPhone = useAuth((s) => s.user?.phone);
  const accounts = useAsync(useCallback(() => listPaymentAccounts(role), [role]));

  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = accounts.data ?? [];

  const onMakeDefault = async (a: PaymentAccount) => {
    setBusyId(a.id);
    try {
      await setDefaultPaymentAccount(role, a);
      await accounts.refresh();
    } catch (e) {
      Alert.alert(t('b1_payAccUpdateErrTitle'), isApiError(e) ? e.message : t('b1_payAccTryAgainMsg'));
    } finally {
      setBusyId(null);
    }
  };

  const onRemove = (a: PaymentAccount) => {
    Alert.alert(
      t('b1_payAccRemoveTitle'),
      t('b1_payAccRemoveBody', { label: a.label, number: maskAccountNumber(a.accountNumber) }),
      [
        { text: t('b1_payAccCancel'), style: 'cancel' },
        {
          text: t('b1_payAccRemove'),
          style: 'destructive',
          onPress: async () => {
            setBusyId(a.id);
            try {
              await deletePaymentAccount(role, a.id);
              await accounts.refresh();
            } catch (e) {
              Alert.alert(t('b1_payAccRemoveErrTitle'), isApiError(e) ? e.message : t('b1_payAccTryAgainMsg'));
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  const addSheet = (
    <AddAccountSheet
      visible={adding}
      role={role}
      hasAccounts={list.length > 0}
      defaultPhoneIso2={parsePhone(userPhone ?? '').country?.iso2 ?? 'RW'}
      onClose={() => setAdding(false)}
      onSaved={() => {
        setAdding(false);
        accounts.refresh();
      }}
    />
  );
  if (next) return (
    <>
      <next.Accounts s={{ list, loading: accounts.loading && !accounts.data, bad: !!accounts.error && !accounts.data, again: accounts.refresh, busy: busyId, add: () => setAdding(true), first: (a) => void onMakeDefault(a), drop: onRemove, words: { title: t('b1_payAccTitle'), line: t('b1_payAccSubtitle'), main: t('b1_payAccDefault'), makeMain: t('b1_payAccMakeDefault'), remove: t('b1_payAccRemove'), none: t('b1_payAccEmptyTitle'), noneLine: t('b1_payAccEmptyBody') } }} />
      {addSheet}
    </>
  );

  return (
    <Screen padded={false} edges={[]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={accounts.refresh} tintColor={colors.primary} />
        }
      >
        <ScreenHeader duplicatesHeader title={t('b1_payAccTitle')} subtitle={t('b1_payAccSubtitle')} />

        <View style={styles.body}>
          {accounts.loading && !accounts.data ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.muted}>{t('b1_payAccLoading')}</Text>
            </View>
          ) : accounts.error ? (
            <View style={styles.stateCard}>
              <View style={[styles.stateIcon, { backgroundColor: colors.errorBg }]}>
                <Ionicons name="cloud-offline-outline" size={26} color={colors.error} />
              </View>
              <Text style={styles.stateTitle}>{t('b1_payAccLoadErrTitle')}</Text>
              <Text style={styles.stateText}>{accounts.error}</Text>
              <Button title={t('b1_payAccTryAgainBtn')} variant="outline" onPress={accounts.refresh} style={styles.stateBtn} />
            </View>
          ) : list.length === 0 ? (
            <View style={styles.stateCard}>
              <View style={styles.stateIcon}>
                <Ionicons name="card-outline" size={26} color={colors.primary} />
              </View>
              <Text style={styles.stateTitle}>{t('b1_payAccEmptyTitle')}</Text>
              <Text style={styles.stateText}>
                {t('b1_payAccEmptyBody')}
              </Text>
              <Button title={t('b1_payAccAddBtn')} onPress={() => setAdding(true)} style={styles.stateBtn} />
            </View>
          ) : (
            <>
              <Text style={styles.sectionLabel}>
                {list.length === 1
                  ? t('b1_payAccCountOne')
                  : t('b1_payAccCountMany', { count: list.length })}
              </Text>
              {list.map((a) => {
                const k = KIND_STYLE(colors)[a.kind];
                const busy = busyId === a.id;
                return (
                  <View key={a.id} style={[styles.card, a.isDefault && styles.cardDefault]}>
                    <View style={styles.cardTop}>
                      <View style={[styles.kindIcon, { backgroundColor: `${k.tint}1F` }]}>
                        <Ionicons name={k.icon} size={20} color={k.tint} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.labelRow}>
                          <Text style={styles.cardLabel} numberOfLines={2}>{a.label}</Text>
                          {a.isDefault ? (
                            <View style={styles.defaultPill}>
                              <Text style={styles.defaultText}>{t('b1_payAccDefault')}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.cardNumber}>{maskAccountNumber(a.accountNumber)}</Text>
                        {a.accountName ? (
                          <Text style={styles.cardName} numberOfLines={2}>{a.accountName}</Text>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.actions}>
                      {busy ? (
                        <ActivityIndicator color={colors.primary} />
                      ) : (
                        <>
                          {!a.isDefault ? (
                            <Pressable
                              style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
                              onPress={() => onMakeDefault(a)}
                              accessibilityRole="button"
                              accessibilityLabel={t('b1_payAccMakeDefaultA11y', { label: a.label })}
                            >
                              <Ionicons name="star-outline" size={15} color={colors.primary} />
                              <Text style={styles.actionText}>{t('b1_payAccMakeDefault')}</Text>
                            </Pressable>
                          ) : null}
                          <Pressable
                            style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
                            onPress={() => onRemove(a)}
                            accessibilityRole="button"
                            accessibilityLabel={t('b1_payAccRemoveA11y', { label: a.label })}
                          >
                            <Ionicons name="trash-outline" size={15} color={colors.error} />
                            <Text style={[styles.actionText, { color: colors.error }]}>{t('b1_payAccRemove')}</Text>
                          </Pressable>
                        </>
                      )}
                    </View>
                  </View>
                );
              })}
              <Button title={t('b1_payAccAddAnotherBtn')} variant="outline" onPress={() => setAdding(true)} />
            </>
          )}
        </View>
      </ScrollView>

      {addSheet}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  scroll: { paddingBottom: spacing['3xl'] },
  body: { paddingHorizontal: spacing.xl, gap: spacing.md, paddingTop: spacing.sm },
  center: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing['3xl'] },
  muted: { fontSize: fontSize.sm, color: c.textMuted },
  sectionLabel: {
    fontSize: 12,
    fontWeight: fontWeight.bold,
    color: c.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  stateCard: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    paddingVertical: spacing['2xl'],
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: c.borderSoft,
    backgroundColor: c.surface,
  },
  stateIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.tintAccent,
    marginBottom: spacing.xs,
  },
  stateTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, fontWeight: fontWeight.bold, color: c.text },
  stateText: { fontSize: fontSize.sm, color: c.textMuted, textAlign: 'center', maxWidth: 300, lineHeight: 20 },
  stateBtn: { marginTop: spacing.md, alignSelf: 'stretch' },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: c.borderSoft,
    backgroundColor: c.surface,
  },
  cardDefault: { borderColor: c.primary },
  cardTop: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  kindIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  cardLabel: { flexShrink: 1, fontSize: fontSize.md, fontWeight: fontWeight.bold, color: c.text },
  defaultPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: c.tint,
  },
  defaultText: { fontSize: 12, fontWeight: fontWeight.bold, color: c.primary },
  cardNumber: { fontSize: fontSize.sm, color: c.textSoft, letterSpacing: 0.5 },
  cardName: { fontSize: fontSize.sm, color: c.textMuted },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.borderSoft,
    minHeight: 36,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingHorizontal: spacing.xs },
  actionText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: c.primary },
}));
