/**
 * Under the picture: who gave most, and the gifts themselves, one touch away. `whole` says that every gift of the stream is known; when
 * only the last messages were loaded there is no order to be honest about, so the givers are left out. Sums are never shown.
 */
import { memo, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { GiftCatalogItem } from '@/features/streams/api';
import { useCurrency } from '@/store/currency';
import { fonts, makeStyles, onFill } from '@/theme';
import { giftLight, giftPlaces } from '@/theme/gifts';
import { GIFT_ART, giftName, kindOf, topGivers, useGiftWords } from './giftLooks';
import { parseGiftMeta } from './giftMeta';
import { formatGiftUsd } from './giftMoney';
import { GiftFace } from './GiftOverlay';
import { useGiftCatalog } from './useGiftCatalog';

export const GiftBar = memo(function GiftBar({ given, whole, onOpen }: { given: { senderName: string; amountUsd: number }[]; whole: boolean; onOpen: (code: string | null) => void }) {
  const s = useS(), { w, language } = useGiftWords(), { gifts } = useGiftCatalog(), top = useMemo(() => (whole ? topGivers(given) : []), [given, whole]);
  useCurrency((st) => st.currency); // the prices follow the display currency
  if (!gifts?.length) return null;
  const price = (g: GiftCatalogItem) => formatGiftUsd(g.amountUsd);
  return (
    <View style={s.bar}>
      {/* The one who gave most stands before the other two, with a crown and the name. */}
      {top.length ? (
        <Pressable onPress={() => onOpen(null)} style={s.top} accessibilityRole="button" accessibilityLabel={`${w.top}: ${top.map((x) => `${x.name}, ${w.count(x.gifts)}`).join('; ')}`}>
          <View style={s.faces}>{top.map((x, i) => <View key={x.name} style={[s.ring, { borderColor: giftPlaces[i], zIndex: 3 - i, marginLeft: i ? -11 : 0 }]}><GiftFace name={x.name} size={i ? 24 : 30} /></View>)}<Image source={GIFT_ART.CROWN} style={s.crown} contentFit="contain" /></View>
          <Text style={s.name} numberOfLines={1}>{top[0].name}</Text>
        </Pressable>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.shelf}>
        {gifts.map((g) => (
          <Pressable key={g.code} onPress={() => onOpen(g.code)} accessibilityRole="button" accessibilityLabel={w.send(giftName(g.code, g.name, language), price(g))} style={({ pressed }) => [s.gift, pressed && { transform: [{ scale: 0.92 }] }]}>
            <LinearGradient colors={[`${giftLight[kindOf(g.code)].b}99`, `${giftLight[kindOf(g.code)].b}1f`]} style={StyleSheet.absoluteFill} />
            <Image source={GIFT_ART[kindOf(g.code)]} style={s.art} contentFit="contain" />
            <Text style={s.price} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{price(g)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
});

/** A gift among the messages of the chat: a card in its own light. */
export function GiftLine({ giftMeta, fallback }: { giftMeta?: string | null; /** The row's own text, for a row nobody can read. */ fallback?: string }) {
  const s = useS(), { w, language } = useGiftWords(), gift = parseGiftMeta(giftMeta), kind = kindOf(gift?.code), light = giftLight[kind];
  return (
    <LinearGradient colors={[light.b, `${light.b}8c`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.line}>
      <View style={s.lineText}><Text style={s.sent}>{gift ? w.sent(giftName(gift.code, gift.name, language)) : fallback || w.sent(giftName(null, undefined, language))}</Text>{gift?.message ? <Text style={s.words}>{gift.message}</Text> : null}</View>
      <Image source={GIFT_ART[kind]} style={s.lineArt} contentFit="contain" />
    </LinearGradient>
  );
}

const useS = makeStyles((c) => ({
  bar: { flexDirection: 'row', alignItems: 'center', paddingBottom: 8 },
  top: { width: 88, paddingLeft: 14, paddingTop: 8, alignItems: 'center', gap: 3 }, faces: { flexDirection: 'row', alignItems: 'center' }, ring: { padding: 1.5, borderWidth: 2, borderRadius: 20, backgroundColor: c.background }, crown: { position: 'absolute', left: -5, top: -11, width: 22, height: 22, zIndex: 4, transform: [{ rotate: '-12deg' }] }, name: { fontFamily: fonts.semibold, fontSize: 12.5, color: c.text },
  shelf: { gap: 7, paddingHorizontal: 14 }, gift: { width: 72, alignItems: 'center', gap: 3, paddingTop: 7, paddingBottom: 6, paddingHorizontal: 4, borderRadius: 16, overflow: 'hidden', backgroundColor: c.card }, art: { width: 38, height: 38 }, price: { fontFamily: fonts.bold, fontSize: 13, color: c.text },
  line: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 3, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 14 }, lineText: { flex: 1, minWidth: 0 }, sent: { fontFamily: fonts.bold, fontSize: 14, color: onFill }, words: { fontFamily: fonts.regular, fontStyle: 'italic', fontSize: 14, color: onFill }, lineArt: { width: 42, height: 42, marginVertical: -8 },
}));
