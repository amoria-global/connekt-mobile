/**
 * Pay-on-TV — start paying for a paid stream a Smart TV is trying to open,
 * from the phone, by scanning the TV's QR.
 *
 * The TV shows a QR encoding knockout's pay-to-watch page:
 *   https://connekyt.com/pay-to-watch?eventId=<id>&device=<TV deviceId>
 *
 * The app does not collect card or wallet details itself: payment goes through the
 * web pay-to-watch page (see features/payments/webCheckout.ts + policy.ts). So this screen:
 *
 *   1. Scans the TV's QR → pulls out `eventId` + `device` (the *TV's*
 *      persisted anonymous-viewer id — NOT this phone's).
 *   2. Shows what's being paid for (title + fee).
 *   3. Opens the web pay-to-watch page for that eventId + TV device, where the
 *      buyer completes identity + payment. Access binds to whichever device
 *      the QR names (the TV), so the TV unlocks itself by polling — the phone
 *      just guides the user back.
 *
 * The one rule that makes this work: the web checkout carries the TV's device
 * id from the QR, never getDeviceId() (this phone). On Android, digital
 * purchases follow digitalPurchasesEnabled (ON in app.json); when it is off this screen only
 * explains that buying is not available here.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { extractTarget } from '@/features/tv/payCode';
import { getPublicEventDetailed } from '@/features/events/api';
import { digitalPurchasesEnabled } from '@/features/payments/policy';
import { isApiError } from '@/store/auth';
import { useLanguage } from '@/store/language';
import { spacing, radii, fontSize, fonts, makeStyles, useTheme, onFill, onMedia } from '@/theme';
import { formatPrice } from '@/utils/format';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { Scan: (require('@/next/live/Tv') as typeof import('@/next/live/Tv')).Scan, Bill: (require('@/next/live/Tv') as typeof import('@/next/live/Tv')).Bill } : null;

function feeLabel(fee: number, freeText: string, code?: string | null, symbol?: string | null): string {
  if (!fee || fee <= 0) return freeText;
  return formatPrice(fee, code || 'RWF');
}

function leaveScreen(router: ReturnType<typeof useRouter>) {
  if (router.canGoBack()) router.back();
  else router.replace('/tv-devices' as Href);
}

export default function PayOnTvScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  // The camera for connecting a TV hands over a code for paying, should it see one.
  const given = useLocalSearchParams<{ eventId?: string; device?: string }>();
  const [target, setTarget] = useState<{ eventId: string; device: string } | null>(given.eventId && given.device ? { eventId: given.eventId, device: given.device } : null);
  const [scanError, setScanError] = useState<string | null>(null);
  const handledRef = useRef(false);

  const onScanned = useCallback((result: BarcodeScanningResult) => {
    if (handledRef.current) return;
    const parsed = extractTarget(result.data);
    if (!parsed) {
      setScanError(t('b1_payTvInvalidQr'));
      return;
    }
    handledRef.current = true;
    setScanError(null);
    setTarget(parsed);
  }, [t]);

  const rescan = () => {
    handledRef.current = false;
    setScanError(null);
    setTarget(null);
  };

  if (target) {
    return (
      <PayPanel
        eventId={target.eventId}
        device={target.device}
        onBack={rescan}
        onDone={() => leaveScreen(router)}
      />
    );
  }

  if (next) return <next.Scan back={() => leaveScreen(router)} read={(data) => onScanned({ data } as BarcodeScanningResult)} state="scan" bad={scanError} again={rescan} />;

  return (
    <Screen padded={false} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => leaveScreen(router)}
          hitSlop={12}
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('b1_payTvCloseA11y')}
        >
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.topCopy}>
          <Text style={styles.title}>{t('b1_payTvTitle')}</Text>
          <Text style={styles.subtitle}>{t('b1_payTvSubtitle')}</Text>
        </View>
        <View style={styles.closeBtnSpacer} />
      </View>

      {!permission ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !permission.granted ? (
        <View style={styles.center}>
          <Text style={styles.body}>{t('b1_payTvPermBody')}</Text>
          <Button title={t('b1_payTvAllowCameraBtn')} onPress={requestPermission} />
          <Button title={t('b1_payTvCancelBtn')} variant="ghost" onPress={() => leaveScreen(router)} />
        </View>
      ) : (
        <View style={styles.cameraWrap}>
          <CameraView
            style={StyleSheet.absoluteFill}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={onScanned}
          />
          <View style={styles.frame} pointerEvents="none" />
          <Pressable
            style={({ pressed }) => [styles.cameraClose, pressed && styles.pressed]}
            onPress={() => leaveScreen(router)}
            accessibilityRole="button"
            accessibilityLabel={t('b1_payTvCloseScannerA11y')}
          >
            <Ionicons name="close" size={20} color={onFill} />
          </Pressable>
          {scanError ? (
            <View style={styles.scanErrorBar}>
              <Text style={styles.scanErrorText}>{scanError}</Text>
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

function PayPanel({
  eventId,
  device,
  onBack,
  onDone,
}: {
  eventId: string;
  device: string;
  onBack: () => void;
  onDone: () => void;
}) {
  const router = useRouter();
  const styles = useStyles();
  const { colors, gradients } = useTheme();
  const { t } = useLanguage();
  const [title, setTitle] = useState<string>('');
  const [cover, setCover] = useState<string | undefined>();
  const [fee, setFee] = useState<number>(0);
  const [feeCode, setFeeCode] = useState<string | undefined>();
  const [feeSymbol, setFeeSymbol] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [handedOff, setHandedOff] = useState(false);

  // Load the event summary so the buyer sees what they're paying for.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ev = await getPublicEventDetailed(eventId);
        if (cancelled) return;
        setTitle(ev.title || '');
        setCover(ev.eventPhoto ?? undefined);
        setFee(ev.streamFee ?? 0);
        setFeeCode(ev.streamFeeCurrencyAbbreviation ?? undefined);
        setFeeSymbol(ev.streamFeeCurrencySymbol ?? undefined);
      } catch (e) {
        if (!cancelled) setLoadError(isApiError(e) ? e.message : t('b1_payTvLoadErr'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId, t]);

  const totalLabel = feeLabel(fee, t('b1_payTvFree'), feeCode, feeSymbol);
  const displayTitle = title || t('b1_payTvDefaultStreamTitle');

  // Payment happens in the app (events/pay), keyed to the TV's device id (from
  // the QR) so access lands on the TV. The TV polls access-status and unlocks
  // itself.
  const onPayOnWeb = () => {
    if (!digitalPurchasesEnabled) return;
    router.push(
      `/(public)/events/pay?id=${encodeURIComponent(eventId)}&device=${encodeURIComponent(device)}` as unknown as Href,
    );
    setHandedOff(true);
  };

  if (next) return <next.Bill title={loading ? null : title} src={cover} price={fee > 0 ? totalLabel : null} lost={loadError} back={() => leaveScreen(router)} done={onDone} pay={onPayOnWeb} other={onBack} sent={handedOff} may={digitalPurchasesEnabled} />;

  if (loading) {
    return (
      <Screen padded={false} edges={['top']} style={styles.wide}>
        <ModalChrome title={t('b1_payTvTitle')} subtitle={t('b1_payTvLoadingSubtitle')} onClose={onDone} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }
  if (loadError) {
    return (
      <Screen padded={false} edges={['top']} style={styles.wide}>
        <ModalChrome title={t('b1_payTvTitle')} onClose={onDone} />
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.textMuted} />
          <Text style={styles.body}>{loadError}</Text>
          <Button title={t('b1_payTvScanAgainBtn')} onPress={onBack} />
          <Button title={t('b1_payTvCancelBtn')} variant="ghost" onPress={onDone} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false} edges={['top', 'bottom']} style={styles.wide}>
      <ModalChrome title={t('b1_payTvTitle')} subtitle={t('b1_payTvUnlockSubtitle')} onClose={onDone} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero — brand gradient with the amount as the anchor */}
        <LinearGradient
          colors={[...gradients.brand]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.tvBadge}>
            <Ionicons name="tv" size={13} color={onFill} />
            <Text style={styles.tvBadgeText}>{t('b1_payTvBadge')}</Text>
          </View>
          <Text style={styles.heroEvent} numberOfLines={2}>{displayTitle}</Text>
          <View style={styles.heroAmountRow}>
            <Text style={styles.heroAmountLabel}>{t('b1_payTvAmountLabel')}</Text>
            <Text style={styles.heroAmount}>{totalLabel}</Text>
          </View>
        </LinearGradient>

        {handedOff ? (
          <View style={[styles.statusBox, styles.statusOk]}>
            <Ionicons name="tv-outline" size={22} color={colors.success} />
            <Text style={[styles.statusText, { color: colors.success }]}>
              {t('b1_payTvHandedOffBody')}
            </Text>
          </View>
        ) : digitalPurchasesEnabled ? (
          <>
            <View style={styles.steps}>
              <Step icon="qr-code-outline" text={t('b1_payTvStep1')} done />
              <Step icon="card-outline" text={t('b1_payTvStep2')} />
              <Step icon="tv-outline" text={t('b1_payTvStep3')} />
            </View>
          </>
        ) : (
          // Only reached when digitalPurchasesEnabled is switched off (it is on in
          // app.json today). Say what isn't possible here and stop, without naming
          // where else to buy.
          <View style={styles.statusBox}>
            <Ionicons name="information-circle" size={22} color={colors.textMuted} />
            <Text style={styles.statusText}>
              {t('b1_payTvDisabledBody')}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Sticky action bar */}
      <View style={styles.footer}>
        {handedOff ? (
          <Button title={t('b1_payTvDoneBtn')} onPress={onDone} />
        ) : digitalPurchasesEnabled ? (
          <Button title={t('b1_payTvPayBtn', { amount: totalLabel })} onPress={onPayOnWeb} />
        ) : (
          <Button title={t('b1_payTvCloseBtn')} onPress={onDone} />
        )}
        <Pressable onPress={onBack} style={styles.rescanLink} hitSlop={8}>
          <Ionicons name="qr-code-outline" size={15} color={colors.textMuted} />
          <Text style={styles.rescanText}>{t('b1_payTvRescanLink')}</Text>
        </Pressable>
        <View style={styles.secureRow}>
          <Ionicons name="lock-closed" size={11} color={colors.textMuted} />
          <Text style={styles.note}>{t('b1_payTvSecureNote')}</Text>
        </View>
      </View>
    </Screen>
  );
}

function ModalChrome({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={styles.topBar}>
      <Pressable
        onPress={onClose}
        hitSlop={12}
        style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={t('b1_payTvCloseA11y')}
      >
        <Ionicons name="close" size={22} color={colors.text} />
      </Pressable>
      <View style={styles.topCopy}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.closeBtnSpacer} />
    </View>
  );
}

function Step({ icon, text, done }: { icon: keyof typeof Ionicons.glyphMap; text: string; done?: boolean }) {
  const styles = useStyles();
  const { colors, gradients } = useTheme();
  return (
    <View style={styles.step}>
      <View style={[styles.stepIcon, done && styles.stepIconDone]}>
        <Ionicons name={done ? 'checkmark' : icon} size={16} color={done ? onFill : colors.primary} />
      </View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const CARD_SHADOW = {
  shadowColor: onMedia.black,
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.08,
  shadowRadius: 14,
  elevation: 3,
} as const;

const useStyles = makeStyles((c) => ({
  // Widen this screen past the app-wide 520px phone clamp so it reads as a
  // proper modal on web / tablet. On phones it's a no-op.
  wide: { width: '100%', maxWidth: 640, alignSelf: 'center' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: c.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnSpacer: { width: 40, height: 40 },
  topCopy: { flex: 1, gap: 2, paddingTop: 6 },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: c.text,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: c.textMuted,
    textAlign: 'center',
  },
  pressed: { opacity: 0.75 },
  cameraClose: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: 'rgba(15,18,23,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  body: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: c.textMuted, textAlign: 'center', lineHeight: 20 },

  // ── Scanner ──
  cameraWrap: { flex: 1, backgroundColor: onMedia.black },
  frame: {
    position: 'absolute',
    top: '24%',
    left: '14%',
    right: '14%',
    bottom: '34%',
    borderWidth: 3,
    borderColor: c.accent,
    borderRadius: radii['2xl'],
  },
  scanErrorBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    backgroundColor: 'rgba(0,0,0,0.78)',
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  scanErrorText: { fontFamily: fonts.regular, color: c.textOnPrimary, fontSize: fontSize.sm, textAlign: 'center', lineHeight: 20 },

  // ── Pay panel ──
  scroll: { padding: spacing.xl, paddingTop: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl },

  hero: { borderRadius: radii['2xl'], padding: spacing.xl, gap: spacing.sm, ...CARD_SHADOW },
  tvBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  tvBadgeText: { fontFamily: fonts.bold, color: c.textOnPrimary, fontSize: 12, letterSpacing: 1 },
  heroEvent: { fontFamily: fonts.bold, color: c.textOnPrimary, fontSize: fontSize.xl, letterSpacing: -0.4, marginTop: 2 },
  heroAmountRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: spacing.sm },
  heroAmountLabel: { fontFamily: fonts.regular, color: 'rgba(255,255,255,0.8)', fontSize: fontSize.sm, marginBottom: 5 },
  heroAmount: { fontFamily: fonts.bold, color: c.textOnPrimary, fontSize: 34, letterSpacing: -1 },

  // ── Steps ──
  steps: {
    backgroundColor: c.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: c.borderSoft,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: c.infoBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconDone: { backgroundColor: c.success },
  stepText: { flex: 1, fontFamily: fonts.regular, color: c.textSoft, fontSize: fontSize.sm, lineHeight: 20 },

  statusBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, backgroundColor: c.infoBg, borderRadius: radii.lg },
  statusOk: { backgroundColor: c.successBg },
  statusText: { flex: 1, fontFamily: fonts.regular, color: c.textSoft, fontSize: fontSize.sm, lineHeight: 19 },

  // ── Sticky footer ──
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: c.borderSoft,
    backgroundColor: c.surface,
  },
  rescanLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 2 },
  rescanText: { fontFamily: fonts.bold, color: c.textMuted, fontSize: fontSize.sm },
  secureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  note: { fontFamily: fonts.regular, textAlign: 'center', color: c.textMuted, fontSize: 12 },
}));
