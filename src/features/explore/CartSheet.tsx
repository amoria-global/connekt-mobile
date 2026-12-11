/**
 * The Explore cart, one checkout for everything. Rows with thumbnail, type, creator, price and remove; Clear; a notice when
 * items the account already owns were taken out; a "saved items not in cart" row; the total in RWF (the server converts)
 * and "Checkout · total", which opens the same PhotoCheckoutSheet Find My Photos uses with ALL the items. The server
 * prices the cart (fetchQuote), so any total here is a guide until the checkout opens.
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Sheet } from '@/components/ui/Sheet';
import { GhostButton, PrimaryButton } from '@/components/ui/Button';
import { PhotoCheckoutSheet } from '@/features/photos/PhotoCheckoutSheet';
import { useAuth } from '@/store/auth';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, radii, spacing, useTheme } from '@/theme';
import { formatPrice } from '@/utils/format';
import { fetchItem, fetchOwned, fetchQuote, type ExploreItem, type Quote } from './api';
import { useCart, useOwned } from './cart';
import { clock } from './layout';
import { OwnedSheet } from './OwnedSheet';
import { useSaves } from './saves';

export function CartSheet({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useStyles();
  const signedIn = !!useAuth(s => s.user);
  const { items, remove, clear, addMany } = useCart();
  const saveIds = useSaves(s => s.ids);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [rwf, setRwf] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [removed, setRemoved] = useState<ExploreItem[]>([]);
  const [suggest, setSuggest] = useState<ExploreItem[]>([]);
  const guide = items.reduce((s, i) => s + (i.priceAmount ?? 0), 0);
  const oneCurrency = new Set(items.map(i => i.priceCurrency)).size <= 1;
  const cur = items[0]?.priceCurrency ?? 'USD';

  // Items the account already owns come out with a notice, and the server re-prices what is left (in RWF, the pay currency).
  useEffect(() => {
    let live = true;
    (async () => {
      let list = useCart.getState().items;
      if (signedIn && list.length) {
        try {
          const owned = await fetchOwned(list.map(i => i.id));
          if (owned.length) {
            useOwned.getState().merge(owned);
            const gone = list.filter(i => owned.includes(i.id));
            gone.forEach(i => useCart.getState().remove(i.id));
            if (live) setRemoved(gone);
            list = list.filter(i => !owned.includes(i.id));
          }
        } catch { /* offline: checkout re-checks anyway */ }
      }
      if (list.length) {
        try { const q = await fetchQuote(list.map(i => i.id), 'RWF'); if (live) setRwf(q); } catch { if (live) setRwf(null); }
      }
    })();
    return () => { live = false; };
  }, [signedIn, items.length]);

  // Saved items that are not in the cart yet, as a one-tap suggestion.
  useEffect(() => {
    let live = true;
    const ids = saveIds.filter(id => !items.some(i => i.id === id)).slice(0, 30);
    Promise.all(ids.map(id => fetchItem(id, cur).catch(() => null)))
      .then(rows => { if (live) setSuggest(rows.filter((r): r is ExploreItem => !!r)); });
    return () => { live = false; };
  }, [saveIds, items.length, cur]); // eslint-disable-line react-hooks/exhaustive-deps

  const ownedNow = useOwned(o => o.ids);
  const suggestable = useMemo(() => suggest.filter(i => !ownedNow.includes(i.id) && !items.some(c => c.id === i.id)), [suggest, ownedNow, items]);

  const total = rwf ? formatPrice(rwf.total, rwf.currency) : oneCurrency ? formatPrice(guide, cur) : '…';
  const checkout = async () => {
    setBusy(true);
    try { setQuote(await fetchQuote(items.map(i => i.id), cur)); } finally { setBusy(false); }
  };

  return (
    <Sheet title={items.length ? t('explore_cartN').replace('{n}', String(items.length)) : t('explore_cart')} onClose={onClose}
      footer={items.length ? (
        <>
          <PrimaryButton title={`${t('explore_checkout')} · ${total}`} loading={busy} onPress={() => void checkout()} />
          <GhostButton title={t('explore_keepBrowsing')} onPress={onClose} />
        </>
      ) : undefined}>
      {items.length > 0 && (
        <Pressable onPress={clear} hitSlop={10} accessibilityRole="button" style={styles.clear}><Text style={styles.link}>{t('explore_clearCart')}</Text></Pressable>
      )}
      {removed.length > 0 && (
        <View style={styles.notice} accessibilityRole="alert">
          <Ionicons name="checkmark-circle-outline" size={16} color={colors.textMuted} />
          <Text style={styles.noticeText}>{t('explore_ownedRemoved').replace('{n}', String(removed.length)).replace('{title}', removed.map(r => r.title).join(', '))}</Text>
        </View>
      )}
      {items.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.empty}>{t('explore_cartEmpty')}</Text>
          <GhostButton title={t('explore_browse')} onPress={onClose} />
          {suggestable.length > 0 && <PrimaryButton title={t('explore_addSaved')} onPress={() => { addMany(suggestable); }} />}
        </View>
      )}
      {items.map(i => (
        <View key={i.id} style={styles.row}>
          <View style={styles.thumb}>{i.thumbnailUrl && <Image source={{ uri: i.thumbnailUrl }} style={styles.fill} contentFit="cover" />}</View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>{i.title || (i.mediaType === 'VIDEO' ? t('explore_clip') : t('explore_photo'))}</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {`${i.mediaType === 'VIDEO' ? `${t('explore_clip')}${i.durationSeconds ? ` ${clock(i.durationSeconds)}` : ''}` : t('explore_photo')} · ${i.creatorName}`}
            </Text>
          </View>
          {i.priceAmount != null && <Text style={styles.price}>{formatPrice(i.priceAmount, i.priceCurrency)}</Text>}
          <Pressable onPress={() => remove(i.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('explore_removeFromCart')} style={styles.x}>
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      {items.length > 0 && suggestable.length > 0 && (
        <View style={styles.suggest}>
          <Ionicons name="heart-outline" size={16} color={colors.accent} />
          <Text style={styles.suggestText}>{t('explore_savedSuggest').replace('{n}', String(suggestable.length))}</Text>
          <Pressable onPress={() => { addMany(suggestable); }} hitSlop={10} accessibilityRole="button"><Text style={styles.link}>{t('explore_add')}</Text></Pressable>
        </View>
      )}
      {items.length > 0 && (
        <View style={styles.totals}>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>{t('explore_cartTotal')}</Text><Text style={styles.totalLabel}>{total}</Text></View>
          {!oneCurrency && rwf && <Text style={styles.sub}>{t('explore_convertedNote').replace('{c}', rwf.currency)}</Text>}
        </View>
      )}
      {quote && (
        <PhotoCheckoutSheet visible onClose={() => setQuote(null)} items={quote.groups} photoCount={items.length} photographerCount={quote.groups.length}
          currencySym={`${quote.currency} `} total={quote.total}
          onSuccess={(_refid, c) => { setQuote(null); clear(); if (c) setCode(c); }} />
      )}
      {code && <OwnedSheet initialCode={code} onClose={() => { setCode(null); onClose(); }} />}
    </Sheet>
  );
}

const useStyles = makeStyles((c) => ({
  empty: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.sm },
  emptyBox: { paddingVertical: spacing.lg, gap: spacing.md },
  clear: { alignSelf: 'flex-end', minHeight: 32, justifyContent: 'center' },
  link: { color: c.link, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  notice: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', padding: spacing.md, borderRadius: radii.md, backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  noticeText: { flex: 1, color: c.text, fontFamily: fonts.regular, fontSize: fontSize.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  thumb: { width: 48, height: 48, borderRadius: radii.md, overflow: 'hidden', backgroundColor: c.surfaceMuted },
  fill: { flex: 1 },
  title: { color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  sub: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.xs },
  price: { color: c.text, fontFamily: fonts.bold, fontSize: fontSize.sm },
  x: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, marginTop: spacing.sm, borderRadius: radii.md, backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  suggestText: { flex: 1, color: c.text, fontFamily: fonts.medium, fontSize: fontSize.xs },
  totals: { gap: spacing.xs, paddingTop: spacing.md },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { color: c.text, fontFamily: fonts.bold, fontSize: fontSize.md },
}));
