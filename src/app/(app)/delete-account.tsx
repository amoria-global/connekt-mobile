/**
 * Account deletion screen — satisfies Google Play's mandatory in-app
 * account-deletion requirement. The user must type DELETE to confirm; on
 * success the backend anonymizes all personal data and permanently disables
 * login, then we sign the user out (the root guard routes back to auth).
 *
 * Deletion is refused while money, a booking, a bill or a stream is still in
 * flight (ACC-04). The screen asks first and lists what is in the way, with a
 * link to the screen that fixes each one; the button stays off until the list is
 * empty, and a refusal from the server (something changed meanwhile) fills the
 * same list.
 */
import { useCallback, useEffect, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { UserHeaderBand } from '@/components/ui/UserHeaderBand';
import { ListRow } from '@/features/client/studio';
import { ActionButton, Card, SectionHeader } from '@/features/photographer/kit';
import { deleteAccount } from '@/features/profile/api';
import {
  AREA_LABEL,
  AREA_ROUTE,
  blockersFromError,
  getDeletionBlockers,
  type DeletionBlocker,
} from '@/features/profile/deletionBlockers';
import { useSharedT } from '@/i18n/sharedStrings';
import { isApiError, useAuth } from '@/store/auth';
import { useLanguage, type TranslationKey } from '@/store/language';
import { spacing, fontSize, fonts, makeStyles } from '@/theme';

const CONFIRM_WORD = 'DELETE';

const CONSEQUENCE_KEYS: TranslationKey[] = [
  'b1_deleteConsequence1',
  'b1_deleteConsequence2',
  'b1_deleteConsequence3',
  'b1_deleteConsequence4',
];

export default function DeleteAccountScreen() {
  const styles = useStyles();
  const { t } = useLanguage();
  const { tr } = useSharedT();
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const [blockers, setBlockers] = useState<DeletionBlocker[]>([]);
  const refreshBlockers = useCallback(() => {
    getDeletionBlockers().then(setBlockers);
  }, []);
  useEffect(refreshBlockers, [refreshBlockers]);
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canDelete = confirm.trim().toUpperCase() === CONFIRM_WORD && blockers.length === 0;

  const onDelete = async () => {
    if (!canDelete || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await deleteAccount();
      // Clear the local session; the app's root guard redirects to sign-in.
      await logout();
    } catch (err) {
      const refused = blockersFromError(err);
      if (refused) {
        setBlockers(refused);
        setError(null);
      } else {
        setError(isApiError(err) ? err.message : t('b1_deleteErr'));
      }
      setSubmitting(false);
    }
  };

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <UserHeaderBand flush eyebrow="ACCOUNT" title={t('b1_deleteTitle')} subtitle={t('b1_deleteSubtitle')} duplicatesHeader />

        <SectionHeader flush title="What happens" />
        <Card style={styles.card}>
          {CONSEQUENCE_KEYS.map((key, index) => (
            <ListRow key={key} icon="close-circle" tone="error" titleLines={8} title={t(key)} divider={index < CONSEQUENCE_KEYS.length - 1} />
          ))}
        </Card>
        <Text style={styles.note}>{t('b1_deleteNote')}</Text>

        {blockers.length > 0 ? (
          <>
            <SectionHeader flush title={tr('Finish these first')} />
            <Card style={styles.card}>
              {blockers.map((b, index) => (
                <ListRow
                  key={b.code}
                  icon="alert-circle"
                  tone="warning"
                  titleLines={6}
                  title={b.message}
                  meta={tr(AREA_LABEL[b.area])}
                  onPress={() => router.push(AREA_ROUTE[b.area] as Href)}
                  accessibilityLabel={`${b.message} ${tr(AREA_LABEL[b.area])}`}
                  divider={index < blockers.length - 1}
                />
              ))}
            </Card>
            <Text style={styles.note}>{tr('You can delete your account once these are done. Come back to this screen when they are.')}</Text>
          </>
        ) : null}

        <View style={styles.danger}>
          <Text style={styles.dangerEyebrow}>DANGER ZONE</Text>
          <Text style={styles.confirmLabel}>
            {t('b1_deleteTypePrefix')} <Text style={styles.confirmWord}>{CONFIRM_WORD}</Text> {t('b1_deleteTypeSuffix')}
          </Text>
          <Input
            value={confirm}
            onChangeText={setConfirm}
            placeholder={CONFIRM_WORD}
            autoCapitalize="characters"
            autoCorrect={false}
            error={error ?? undefined}
          />
          <ActionButton
            variant="destructive"
            icon="trash-outline"
            label={t('b1_deleteBtn')}
            onPress={onDelete}
            busy={submitting}
            disabled={!canDelete || submitting}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  scroll: { padding: spacing.lg, gap: spacing.lg },
  card: { marginHorizontal: 0, padding: 0 },
  note: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: c.textMuted, lineHeight: 18 },
  danger: {
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.borderSoft,
    paddingTop: spacing.lg,
  },
  dangerEyebrow: { fontFamily: fonts.bold, fontSize: fontSize.xs, color: c.error, letterSpacing: 1 },
  confirmLabel: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: c.textMuted },
  confirmWord: { fontFamily: fonts.bold, color: c.error },
}));
