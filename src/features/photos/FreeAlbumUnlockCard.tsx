/**
 * "This album is archived. Pay the archive fee to open it again." for a viewer who typed a right code for an archived
 * FREE album (ALB-04, the web twin is `knockout/app/components/FreeAlbumUnlockCard.tsx`). The fee comes from the server's
 * quote, never from the app, and the card stays hidden when the album cannot be unlocked, so a wrong code shows nothing
 * extra. It follows `digitalPurchasesEnabled`: with digital purchases off the plain archived line is all there is.
 */
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { CheckoutSheet, type StartInput } from '@/features/payments/CheckoutSheet';
import { digitalPurchasesEnabled } from '@/features/payments/policy';
import { getFreeAlbumUnlockQuote, startFreeAlbumUnlock, type FreeAlbumUnlockQuote } from '@/features/photos/freeAlbumUnlock';
import { useSharedT } from '@/i18n/sharedStrings';
import { fontSize, fontWeight, radii, spacing, useTheme } from '@/theme';

export function formatUnlockPrice(quote: FreeAlbumUnlockQuote): string {
  return `${Number(quote.fee).toLocaleString('en-US')} ${quote.currency}`;
}

export function FreeAlbumUnlockCard({
  code,
  archived,
  onUnlocked,
}: {
  /** The album's code or public link token, as the viewer entered or opened it. */
  code: string;
  /** True only while the screen is showing the archived refusal for this code. */
  archived: boolean;
  /** Opens the album again once the payment settled. */
  onUnlocked: () => void;
}) {
  const { colors } = useTheme();
  const { tr } = useSharedT();
  const [quote, setQuote] = useState<FreeAlbumUnlockQuote | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setQuote(null);
    if (!digitalPurchasesEnabled || !archived || !code.trim()) return;
    let cancelled = false;
    getFreeAlbumUnlockQuote(code).then((q) => {
      if (!cancelled) setQuote(q);
    });
    return () => {
      cancelled = true;
    };
  }, [archived, code]);

  if (!digitalPurchasesEnabled || !archived || !quote) return null;
  const price = formatUnlockPrice(quote);

  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={tr('Unlock this album')}
      style={{
        marginTop: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.lg,
        borderWidth: 1,
        borderColor: colors.accent,
        gap: spacing.sm,
      }}
    >
      <Text style={{ color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>
        {tr('This album is archived')}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: fontSize.sm }}>
        {tr('Albums close after 6 months. Pay the archive fee to open it again for another 6 months.')}
      </Text>
      <Button title={`${tr('Unlock')} · ${price}`} onPress={() => setOpen(true)} />
      <CheckoutSheet
        visible={open}
        onClose={() => setOpen(false)}
        onSettled={() => {
          setOpen(false);
          onUnlocked();
        }}
        resetKey={`free-unlock:${code.trim()}`}
        start={(input: StartInput) => startFreeAlbumUnlock(code, input)}
        title={tr('Unlock album')}
        subtitle={tr('Archive fee')}
        amountLabel={price}
      />
    </View>
  );
}
