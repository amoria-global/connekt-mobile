/**
 * Generic in-app checkout sheet: method choice, mobile-money number, start,
 * wait, settle. Callers supply how the charge is started (`start`) and how its
 * status is read, so bookings, archive unlocks and gifts share one set of
 * terminal states and one poller.
 *
 * Collects a mobile-money number (or hands a card to the gateway page), starts
 * the charge through the handoff endpoints and waits for it to settle, all
 * without leaving the app. The amount shown is display only; the server
 * derives what is charged (see ./nativeCheckout).
 *
 * Terminal states are explicit. `failed` is the only one that offers another
 * attempt. `unknown` (we stopped waiting) never does: the charge may have
 * landed, so the buyer is told to check their phone and their payments.
 */
import { useQuietWhile } from '@/services/quietTime';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { PaymentMethodPicker } from '@/features/payments/PaymentMethodPicker';
import { usePaymentEligibility } from '@/features/payments/usePaymentEligibility';
import { formatPhoneE164, isPlausibleMobile, phoneHintForCountry } from '@/features/payments/formatPhone';
import { getPublicPaymentStatus } from '@/features/photos/api';
import {
  PAYMENT_RETURN_LINK,
  pollStatus,
  routingFields,
  type InitiatedHandoff,
  type Routing,
  type StatusRead,
} from '@/features/payments/nativeCheckout';
import { startOutcomeUnknown } from '@/features/payments/startOutcome';
import { isApiError } from '@/store/auth';
import { spacing, radii, fontSize, fontWeight, makeStyles, useTheme } from '@/theme';
import { useSharedT } from '@/i18n/sharedStrings';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { TillSheet: (require('@/next/pay/Till') as typeof import('@/next/pay/Till')).TillSheet } : null;

type Stage = 'form' | 'starting' | 'awaiting' | 'success' | 'failed' | 'unknown';
type Tile = { id: string; name: string; provider: string; isCard: boolean };

/** `message` is the optional note a sender typed (gifts only), already trimmed; absent when there is none. */
export type StartInput =
  | ({ card: true; message?: string } & Routing)
  | ({ card: false; phone: string; telecomProvider: string; message?: string } & Routing);

/** The trimmed note to send, or undefined when blank. */
export function noteFrom(text: string): string | undefined {
  const t = text.trim();
  return t ? t.slice(0, 500) : undefined;
}

export function CheckoutSheet({
  visible,
  onClose,
  onSettled,
  resetKey,
  start,
  readStatus,
  heading = 'Pay now',
  title,
  subtitle,
  amountLabel,
  noteField,
}: {
  visible: boolean;
  onClose: () => void;
  /** Fires once when the payment is confirmed, so the caller can refresh. */
  onSettled?: () => void;
  /** Changes when the sheet is opened for a different payment. */
  resetKey: string;
  /** Starts the charge. Throws { message } if nothing was charged. */
  start: (input: StartInput) => Promise<InitiatedHandoff>;
  /** Defaults to the public xentripay status read. */
  readStatus?: (refid: string) => StatusRead;
  heading?: string;
  title: string;
  subtitle?: string;
  /** Display only. The server decides what is charged. */
  amountLabel?: string;
  /** When set, shows an optional note box and sends it with the start request (gifts). */
  noteField?: { label: string; placeholder: string };
}) {
  useQuietWhile(visible);
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { tr } = useSharedT();

  // Country and methods come from the backend only; nothing defaults to Rwanda.
  const eligibility = usePaymentEligibility(visible);
  const { operators, supportsCard } = eligibility;
  const country = eligibility.country ?? '';
  const [methodId, setMethodId] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [stage, setStage] = useState<Stage>('form');
  const [error, setError] = useState<string | null>(null);

  const cancelPoll = useRef<(() => void) | null>(null);
  const settledRef = useRef(false);

  // The payment that is still open, by its key. Closing the sheet does not end it: opening it again shows how it stands
  // instead of a fresh form, so the same thing is never paid twice.
  const liveKey = useRef<string | null>(null);

  // Fresh state each time the sheet opens for a payment.
  useEffect(() => {
    if (!visible || liveKey.current === resetKey) return;
    cancelPoll.current?.();
    liveKey.current = null;
    setStage('form');
    setError(null);
    setPhone('');
    setNote('');
    settledRef.current = false;
  }, [visible, resetKey]);

  useEffect(() => () => cancelPoll.current?.(), []);

  // The buyer can pick another country; the method list follows it and a method
  // that is no longer offered cannot stay selected.
  const changeCountry = useCallback(
    (iso2: string) => {
      setMethodId(null);
      setPhone('');
      return eligibility.changeCountry(iso2);
    },
    [eligibility.changeCountry],
  );
  const tiles: Tile[] = useMemo(() => {
    const list: Tile[] = operators.map((o) => ({
      id: o.id.toLowerCase(),
      name: o.name,
      provider: o.id,
      isCard: false,
    }));
    if (supportsCard) list.push({ id: 'card', name: 'Credit / Debit Card', provider: 'CARD', isCard: true });
    return list;
  }, [operators, supportsCard]);

  // No silent default: a buyer picks the network themselves, so a charge never
  // goes to a guessed provider (docs/PAYMENTS.md: pass the operator id through).
  const selected = tiles.find((t) => t.id === methodId) ?? null;
  const isCard = selected?.isCard ?? false;
  const canPay = !!selected && stage === 'form' && (isCard || isPlausibleMobile(phone, country));

  const settle = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    onSettled?.();
  }, [onSettled]);

  const close = () => {
    onClose();
  };

  const onPay = async () => {
    if (!selected || !canPay) return;
    setError(null);
    setStage('starting');
    liveKey.current = resetKey;
    // Another payment was opened meanwhile, so this answer no longer belongs to what is on the screen.
    const gone = () => liveKey.current !== resetKey;
    try {
      const message = noteField ? noteFrom(note) : undefined;
      // The country the buyer chose here goes to the server (MNY-23), and a card returns to the app link so the
      // in-app browser closes by itself.
      const routing = routingFields({ country, redirectUrl: selected.isCard ? PAYMENT_RETURN_LINK : undefined });
      const init = await start(
        selected.isCard
          ? { card: true, ...(message ? { message } : {}), ...routing }
          : {
              card: false,
              phone: formatPhoneE164(phone, country),
              telecomProvider: selected.provider,
              ...(message ? { message } : {}),
              ...routing,
            },
      );
      setStage('awaiting');
      const poll = pollStatus(
        readStatus ? readStatus(init.refid) : () => getPublicPaymentStatus(init.refid),
        selected.isCard,
      );
      cancelPoll.current = poll.cancel;
      if (selected.isCard && init.paymentUrl) {
        // The gateway page collects the card. Polling carries on underneath.
        await WebBrowser.openAuthSessionAsync(init.paymentUrl, PAYMENT_RETURN_LINK).catch(() => undefined);
      }
      const outcome = await poll.done;
      if (gone()) return;
      if (outcome !== 'unknown') liveKey.current = null;
      if (outcome === 'success') {
        setStage('success');
        settle();
      } else if (outcome === 'failed') {
        setError('The payment was declined or cancelled. You have not been charged.');
        setStage('failed');
      } else {
        setStage('unknown');
      }
    } catch (e) {
      if (gone()) return;
      // A request that never got an answer may still have reached the gateway, so a prompt can already be on the
      // phone: that is the unknown state with no Pay button, not a failed one (docs/PAYMENTS.md rules 2 and 3). Only a
      // refusal the backend answered brings the form back.
      if (startOutcomeUnknown(e)) {
        setStage('unknown');
        return;
      }
      liveKey.current = null;
      setError(isApiError(e) ? e.message : 'Could not start the payment. Please try again.');
      setStage('form');
    }
  };

  if (next) {
    return <next.TillSheet s={{
      open: visible, close, heading: heading === 'Pay now' ? undefined : heading, title, line: subtitle, sum: amountLabel, stage, card: isCard, country, phone, setPhone: (v) => setPhone(v.replace(/[^0-9+ ]/g, '')), may: canPay, bad: error, pay: () => void onPay(), again: () => { setError(null); setStage('form'); },
      ways: { operators, supportsCard, selectedId: selected?.id ?? null, onSelect: setMethodId, country, onCountryChange: changeCountry, mobileMoneyState: eligibility.mobileMoney, onRetry: eligibility.retry, disabled: stage === 'starting' },
      words: noteField ? { label: noteField.label, hint: noteField.placeholder, value: note, set: setNote } : undefined,
    }} />;
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetContainer}
      ><GlassScrim onPress={stage === 'awaiting' ? undefined : close} style={{ flex: 1, justifyContent: 'flex-end' }}><GlassSheetHost style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + spacing.md, spacing.lg) }]}>
          <View style={styles.handle} />
          <View style={styles.headRow}>
            <Text style={styles.title}>{heading}</Text>
            <Pressable onPress={close} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.summary}>
              <Text style={styles.summaryEvent} numberOfLines={2}>{title}</Text>
              {subtitle ? <Text style={styles.summarySub}>{subtitle}</Text> : null}
              {amountLabel ? <Text style={styles.summaryAmount}>{amountLabel}</Text> : null}
            </View>

            {stage === 'success' ? (
              <View style={[styles.notice, { backgroundColor: colors.successBg }]}>
                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                <Text style={[styles.noticeText, { color: colors.success }]}>
                  Payment received. Thank you.
                </Text>
              </View>
            ) : stage === 'unknown' ? (
              <View style={[styles.notice, { backgroundColor: colors.warningBg }]}>
                <Ionicons name="time-outline" size={20} color={colors.warning} />
                <Text style={[styles.noticeText, { color: colors.warning }]}>
                  We could not confirm this payment yet. If you approved it on your phone, it
                  may still go through. Check your payments in a few minutes before trying again.
                </Text>
              </View>
            ) : stage === 'awaiting' ? (
              <View style={styles.waiting}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.waitingText}>
                  {isCard
                    ? 'Complete the card payment in the window that opened, then return here.'
                    : 'Approve the payment prompt on your phone. Do not close this screen.'}
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.label}>{tr('Pay with')}</Text>
                <PaymentMethodPicker
                  operators={operators}
                  supportsCard={supportsCard}
                  selectedId={selected?.id ?? null}
                  onSelect={setMethodId}
                  country={country}
                  onCountryChange={changeCountry}
                  mobileMoneyState={eligibility.mobileMoney}
                  onRetry={eligibility.retry}
                  disabled={stage === 'starting'}
                />

                {!selected ? null : !isCard ? (
                  <>
                    <Text style={styles.label}>{tr('Mobile money number')}</Text>
                    <TextInput
                      value={phone}
                      onChangeText={(v) => setPhone(v.replace(/[^0-9+ ]/g, ''))}
                      placeholder={phoneHintForCountry(country)}
                      placeholderTextColor={colors.textMuted}
                      keyboardType="phone-pad"
                      editable={stage === 'form' || stage === 'failed'}
                      style={styles.input}
                      accessibilityLabel={tr('Mobile money number')}
                    />
                  </>
                ) : (
                  <Text style={styles.note}>{tr('You will enter your card details on the secure gateway page.')}</Text>
                )}

                {noteField && selected ? (
                  <>
                    <Text style={styles.label}>{tr(noteField.label)}</Text>
                    <TextInput
                      value={note}
                      onChangeText={setNote}
                      placeholder={tr(noteField.placeholder)}
                      placeholderTextColor={colors.textMuted}
                      maxLength={500}
                      multiline
                      editable={stage === 'form' || stage === 'failed'}
                      style={[styles.input, { minHeight: 64, textAlignVertical: 'top' }]}
                      accessibilityLabel={tr(noteField.label)}
                    />
                  </>
                ) : null}

                {error ? (
                  <View style={[styles.notice, { backgroundColor: colors.errorBg }]}>
                    <Ionicons name="alert-circle-outline" size={18} color={colors.error} />
                    <Text style={[styles.noticeText, { color: colors.error }]}>{error}</Text>
                  </View>
                ) : null}

                <Button
                  title={stage === 'failed' ? 'Try again' : 'Pay'}
                  onPress={() => {
                    if (stage === 'failed') setStage('form');
                    else void onPay();
                  }}
                  loading={stage === 'starting'}
                  disabled={stage === 'starting' || (stage === 'form' && !canPay)}
                />
              </>
            )}

            {stage === 'success' || stage === 'unknown' ? (
              <Button title="Done" variant="outline" onPress={close} />
            ) : null}
          </ScrollView>
        </GlassSheetHost></GlassScrim></KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { ...StyleSheet.absoluteFill, },
  sheetContainer: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    maxHeight: '92%',
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.border, marginBottom: spacing.sm },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.extrabold, color: c.text },
  body: { paddingBottom: spacing.lg, gap: spacing.md },
  summary: { backgroundColor: c.primary, borderRadius: radii.lg, padding: spacing.lg, gap: 2 },
  summaryEvent: { color: c.textOnPrimary, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  summarySub: { color: 'rgba(255,255,255,0.78)', fontSize: 12 },
  summaryAmount: { marginTop: spacing.sm, color: c.textOnPrimary, fontSize: fontSize.xl, fontWeight: fontWeight.extrabold },
  label: { color: c.textSoft, fontSize: 12, fontWeight: fontWeight.bold },
  input: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    paddingHorizontal: spacing.md,
    color: c.text,
    fontSize: fontSize.md,
  },
  note: { color: c.textMuted, fontSize: 12, lineHeight: 18 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md },
  noticeText: { flex: 1, fontSize: 12, fontWeight: fontWeight.semibold, lineHeight: 18 },
  waiting: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  waitingText: { textAlign: 'center', color: c.textSoft, fontSize: fontSize.sm, lineHeight: 20 },
}));
