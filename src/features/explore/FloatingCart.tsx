/**
 * The floating cart: a round button with a count badge at the bottom right, hidden while the cart is empty, with the
 * "Added to cart · Undo" toast to its left and the added thumbnail flying into it. It sits above the screen's bottom
 * inset (and above the tab bar where there is one), never over the bar. Only mounted where the store policy allows buying.
 */
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, Text, Vibration, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, onMedia, radii, spacing, useReducedMotion, useTheme } from '@/theme';
import { useCart } from './cart';

export const CART_FAB = 56;
const RIGHT = 20;

export function FloatingCart({ bottom, onOpen }: { bottom: number; onOpen: () => void }) {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useStyles();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { items, toast, flight, remove, dismissToast } = useCart();
  const count = items.length;
  const show = useRef(new Animated.Value(count > 0 ? 1 : 0)).current;
  const bounce = useRef(new Animated.Value(1)).current;
  const fly = useRef(new Animated.Value(0)).current;
  const lastCount = useRef(count);

  // Slide and fade in after the first add, out when the cart empties.
  useEffect(() => {
    if (reduced) { show.setValue(count > 0 ? 1 : 0); return; }
    Animated.timing(show, { toValue: count > 0 ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [count > 0, reduced, show]); // eslint-disable-line react-hooks/exhaustive-deps

  // The badge bounces on each add; a short tap of vibration confirms it (no native module needed).
  useEffect(() => {
    if (count > lastCount.current) {
      try { Vibration.vibrate(12); } catch { /* no vibrator */ }
      if (!reduced) Animated.sequence([
        Animated.timing(bounce, { toValue: 1.3, duration: 110, useNativeDriver: true }),
        Animated.spring(bounce, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]).start();
    }
    lastCount.current = count;
  }, [count, reduced, bounce]);

  // The toast disappears after 5 seconds.
  useEffect(() => {
    if (!toast) return;
    const h = setTimeout(dismissToast, 5000);
    return () => clearTimeout(h);
  }, [toast, dismissToast]);

  // The thumbnail flies to the button (about 450 ms).
  useEffect(() => {
    if (!flight || reduced) return;
    fly.setValue(0);
    Animated.timing(fly, { toValue: 1, duration: 450, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true }).start();
  }, [flight, reduced, fly]);

  const targetX = width - RIGHT - CART_FAB / 2 - 24;
  const targetY = height - bottom - CART_FAB / 2 - 24;
  const text = toast
    ? toast.kind === 'many' ? t('explore_addedMany').replace('{n}', String(toast.n ?? 0)) : t('explore_addedToCart')
    : '';

  return (
    <View pointerEvents="box-none" style={styles.layer}>
      {flight && !reduced && (
        <Animated.View pointerEvents="none" style={[styles.flyer, {
          left: flight.x, top: flight.y,
          opacity: fly.interpolate({ inputRange: [0, 1], outputRange: [1, 0.15] }),
          transform: [
            { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [0, targetX - flight.x] }) },
            { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [0, targetY - flight.y] }) },
            { scale: fly.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) },
          ],
        }]}>
          <Image source={{ uri: flight.uri }} style={styles.flyImg} contentFit="cover" />
        </Animated.View>
      )}
      <Animated.View pointerEvents={count > 0 ? 'box-none' : 'none'} style={[styles.row, { bottom, opacity: show, transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
        {toast && (
          <View style={styles.toast} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={styles.toastText} numberOfLines={1}>{text}</Text>
            {toast.id && (
              <Pressable onPress={() => { remove(toast.id as string); }} hitSlop={10} accessibilityRole="button" style={styles.undo}>
                <Ionicons name="arrow-undo" size={14} color={colors.link} />
                <Text style={styles.undoText}>{t('explore_undo')}</Text>
              </Pressable>
            )}
          </View>
        )}
        <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${t('explore_cart')} ${count}`} style={styles.fab}>
          <Ionicons name="bag-outline" size={24} color={colors.textOnPrimary} />
          <Animated.View style={[styles.badge, { transform: [{ scale: bounce }] }]}><Text style={styles.badgeText}>{count}</Text></Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  layer: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, elevation: 20 },
  row: { position: 'absolute', right: RIGHT, left: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.sm },
  fab: { width: CART_FAB, height: CART_FAB, borderRadius: CART_FAB / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent },
  badgeText: { color: onMedia.text, fontFamily: fonts.bold, fontSize: 12 },
  toast: { flex: 1, maxWidth: 260, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.full, backgroundColor: c.glassSolid, borderWidth: 1, borderColor: c.borderSoft },
  toastText: { flexShrink: 1, color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  undo: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
  undoText: { color: c.link, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  flyer: { position: 'absolute', width: 56, height: 56, borderRadius: radii.md, overflow: 'hidden', zIndex: 30 },
  flyImg: { flex: 1 },
}));
