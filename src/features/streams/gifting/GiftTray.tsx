/**
 * Where a gift is chosen: a tray from the lower edge, with the stream in sight above it. A touch on a gift plays its show up there, only
 * for the person choosing; the button at the foot says what is sent and what it costs.
 *
 * NO payment happens here. Sending hands the gift to `onSendGift` and the host screen opens the checkout. The buttons that open this tray
 * are gated by `giftsEnabled`.
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { GiftCatalogItem } from '@/features/streams/api';
import { CurrencyLabel } from '@/features/currency/CurrencyFlag';
import { useCurrency } from '@/store/currency';
import { fonts, makeStyles, onFill, spacing, useTheme } from '@/theme';
import { giftLight } from '@/theme/gifts';
import { AccentButton } from '@/components/ui/Button';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { SheetCornerClose } from '@/components/ui/SheetCloseButton';
import { glassTile } from '@/components/ui/GlassCard';
import { GiftAct } from './GiftAct';
import { GIFT_ART, giftName, kindOf, useGiftWords } from './giftLooks';
import { formatGiftUsd, formatGiftUsdBase } from './giftMoney';
import { useGiftCatalog } from './useGiftCatalog';

function Tile({ g, on, width, name, price, order, onPress }: { g: GiftCatalogItem; on: boolean; width: number; name: string; price: string; order: number; onPress: () => void }) {
  const s = useS(), calm = useReducedMotion(), size = useSharedValue(1), lift = useSharedValue(0), kind = kindOf(g.code), light = giftLight[kind];
  useEffect(() => {
    size.value = withSpring(on ? 1.24 : 1, { damping: 9, stiffness: 180 });
    lift.value = on && !calm ? withRepeat(withSequence(withTiming(-6, { duration: 800 }), withTiming(0, { duration: 800 })), -1) : withTiming(0, { duration: 160 });
  }, [on, calm, size, lift]);
  const art = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }, { scale: size.value }] }));
  return (
    <Animated.View entering={FadeInDown.delay(order * 22).springify().damping(16)} style={{ width }}>
      <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${name}, ${price}`} style={({ pressed }) => [s.tile, on && { borderColor: light.a }, pressed && { transform: [{ scale: 0.96 }] }]}>
        {on ? <LinearGradient colors={[`${light.a}66`, `${light.b}b0`]} style={StyleSheet.absoluteFill} /> : null}
        <Animated.View style={art}><Image source={GIFT_ART[kind]} style={s.art} contentFit="contain" /></Animated.View>
        <Text style={s.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{name}</Text>
        <Text style={[s.price, on && s.priceOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{price}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function GiftTray({ visible, onClose, onSendGift, first }: { visible: boolean; onClose: () => void; /** Called with the chosen gift; the host screen decides the handoff. */ onSendGift: (gift: GiftCatalogItem) => void | Promise<void>; /** The gift that was touched to open the tray. */ first?: string | null }) {
  const s = useS(), { colors } = useTheme(), insets = useSafeAreaInsets(), { width, height } = useWindowDimensions(), { w, language } = useGiftWords();
  const { gifts, error, loading, again } = useGiftCatalog(visible);
  const [code, setCode] = useState<string | null>(null), [turn, setTurn] = useState(0), [sending, setSending] = useState(false), [low, setLow] = useState(0);
  // One display currency for the whole app: the pills here set the same choice, so the tile, the checkout, the banners and the chat agree.
  // Charging is always the exact USD catalog price, so that line stays in sight when another currency is shown.
  const currency = useCurrency((st) => st.currency), currencies = useCurrency((st) => st.currencies), setCurrency = useCurrency((st) => st.setCurrency);
  // Every opening starts afresh, with the gift that was touched to open it.
  const [open, setOpen] = useState(false);
  if (open !== visible) { setOpen(visible); setSending(false); if (visible) { setCode(first ?? null); setTurn((n) => n + 1); } }
  const chosen = gifts?.find((g) => g.code === code) ?? null, columns = width > height ? 7 : 4, across = Math.min(width, 760) - spacing.lg * 2, tile = Math.floor((across - 6 * (columns - 1)) / columns);
  const send = async () => { if (!chosen || sending) return; setSending(true); try { await onSendGift(chosen); } finally { setSending(false); } };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <GlassScrim clear onPress={onClose} style={s.root}>
        {chosen && low > 0 ? <GiftAct key={`${chosen.code}${turn}`} kind={kindOf(chosen.code)} share={0.58} most={230} low={low} /> : null}
        <GlassSheetHost style={[s.sheet, { paddingBottom: insets.bottom + spacing.md }]} onLayout={(e) => setLow(e.nativeEvent.layout.height)}>
          <SheetCornerClose onPress={onClose} />
          <Text style={s.title} accessibilityRole="header">{w.title}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.moneyRow} contentContainerStyle={s.money}>
            {currencies.map(({ code: c }) => (
              <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: currency === c }} accessibilityLabel={`View prices in ${c}`} onPress={() => setCurrency(c)} style={[s.pill, currency === c && s.pillOn]} hitSlop={8}>
                <CurrencyLabel code={c} width={16} textStyle={[s.pillText, currency === c && s.pillTextOn]} />
              </Pressable>
            ))}
          </ScrollView>
          {loading ? (
            <View style={s.state}><ActivityIndicator color={colors.accent} /><Text style={s.stateText}>Loading gifts…</Text></View>
          ) : error ? (
            <View style={s.state}><Text style={s.stateText}>{error}</Text><Pressable style={s.pill} onPress={again} accessibilityRole="button" hitSlop={8}><Text style={s.pillTextOn}>Retry</Text></Pressable></View>
          ) : !gifts?.length ? (
            <View style={s.state}><Image source={GIFT_ART.GIFT} style={s.art} contentFit="contain" /><Text style={s.stateText}>No gifts available right now. Please check back soon.</Text></View>
          ) : (
            <ScrollView style={{ maxHeight: Math.min(330, height * 0.36) }} contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
              {gifts.map((g, i) => <Tile key={g.code} g={g} order={i} width={tile} on={g.code === code} name={giftName(g.code, g.name, language)} price={formatGiftUsd(g.amountUsd)} onPress={() => { setCode(g.code); setTurn((n) => n + 1); }} />)}
            </ScrollView>
          )}
          <View style={s.foot}>
            <AccentButton title={chosen ? w.send(giftName(chosen.code, chosen.name, language), formatGiftUsd(chosen.amountUsd)) : w.tap} onPress={() => void send()} disabled={!chosen} loading={sending} />
            {chosen && currency !== 'USD' ? <Text style={s.usd}>{formatGiftUsdBase(chosen.amountUsd)} USD</Text> : null}
          </View>
        </GlassSheetHost>
      </GlassScrim>
    </Modal>
  );
}

const useS = makeStyles((c) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { paddingTop: spacing.lg, width: '100%', maxWidth: 760, alignSelf: 'center' },
  title: { fontFamily: fonts.display, fontSize: 21, color: c.text, paddingHorizontal: spacing.lg, paddingRight: 64 },
  moneyRow: { flexGrow: 0, marginTop: spacing.sm }, money: { flexDirection: 'row', gap: 8, paddingHorizontal: spacing.lg, paddingVertical: 4 },
  pill: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, ...glassTile(c) }, pillOn: { borderColor: c.accent, backgroundColor: 'rgba(242,12,143,0.16)' },
  pillText: { fontFamily: fonts.semibold, fontSize: 13, color: c.textSoft }, pillTextOn: { fontFamily: fonts.semibold, fontSize: 13, color: c.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: spacing.lg, paddingTop: 14, paddingBottom: 10 },
  tile: { alignItems: 'center', paddingTop: 10, paddingBottom: 9, paddingHorizontal: 3, borderRadius: 18, borderWidth: 1.5, borderColor: 'transparent', overflow: 'hidden' },
  art: { width: 54, height: 54 }, name: { marginTop: 7, fontFamily: fonts.semibold, fontSize: 14, color: c.text, textAlign: 'center' }, price: { fontFamily: fonts.medium, fontSize: 13, color: c.textSoft, textAlign: 'center' }, priceOn: { color: onFill },
  foot: { paddingHorizontal: spacing.lg, paddingTop: 10 }, usd: { marginTop: 6, textAlign: 'center', fontFamily: fonts.regular, fontSize: 13, color: c.textSoft },
  state: { minHeight: 170, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: spacing.xl }, stateText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: c.textSoft, textAlign: 'center' },
}));
