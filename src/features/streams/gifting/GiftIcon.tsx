import { Image } from 'expo-image';
import { GIFT_ART } from './giftLooks';

/** The wrapped gift, on the buttons that open the tray. */
export function GiftIcon({ size }: { size: number }) {
  return <Image source={GIFT_ART.GIFT} style={{ width: size, height: size }} contentFit="contain" accessible={false} />;
}
