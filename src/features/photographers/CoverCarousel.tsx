import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image, type ImageStyle } from 'expo-image';
import { compactSheet } from '@/theme';
import { PHOTOGRAPHER_COVER_PLACEHOLDER } from '@/utils/placeholders';

const COVER_SLIDE_INTERVAL_MS = 4000;

export type CoverCarouselProps = {
  images: string[];
  width: number;
  /** Moves on by itself. Only for a page about one photographer: in a list every card would download all its pictures. */
  auto?: boolean;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
};

/** Which pictures may load: the cover, and the next one only once the person starts to swipe (or the page moves on by itself). */
export function loadedUpTo(reached: number, started: boolean, total: number): number {
  return Math.min(total, started ? reached + 2 : 1);
}

export function CoverCarousel({ images, width, auto = false, style, imageStyle }: CoverCarouselProps) {
  const urls = useMemo(
    () => images.filter((u) => typeof u === 'string' && u.trim().length > 0 && !u.includes('/null')).slice(0, 5),
    [images],
  );
  const [reached, setReached] = useState(0);
  const [started, setStarted] = useState(auto);
  const scroller = useRef<ScrollView>(null);
  const page = useRef(0);
  const w = width > 0 ? width : 400;

  useEffect(() => {
    if (!auto || urls.length < 2) return;
    const timer = setInterval(() => {
      const next = (page.current + 1) % urls.length;
      page.current = next;
      setReached((r) => Math.max(r, next));
      scroller.current?.scrollTo({ x: next * w, animated: next !== 0 });
    }, COVER_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [auto, urls.length, w]);

  if (urls.length === 0) {
    return (
      <View style={[StyleSheet.absoluteFill, style]}>
        <Image source={PHOTOGRAPHER_COVER_PLACEHOLDER} style={[styles.cover, imageStyle]} contentFit="cover" />
      </View>
    );
  }

  const ready = loadedUpTo(reached, started, urls.length);
  return (
    <View style={[StyleSheet.absoluteFill, style]}>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        scrollEnabled={urls.length > 1}
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setStarted(true)}
        onMomentumScrollEnd={(e) => {
          page.current = Math.round(e.nativeEvent.contentOffset.x / w);
          setReached((r) => Math.max(r, page.current));
        }}
      >
        {urls.map((uri, i) => (
          <View key={`${i}-${uri}`} style={[styles.page, { width: w }]}>
            <Image
              source={i < ready ? { uri } : PHOTOGRAPHER_COVER_PLACEHOLDER}
              placeholder={PHOTOGRAPHER_COVER_PLACEHOLDER}
              placeholderContentFit="cover"
              style={[styles.cover, imageStyle]}
              contentFit="cover"
              cachePolicy="memory-disk"
              priority={i === 0 ? 'normal' : 'low'}
              recyclingKey={uri}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = compactSheet({
  page: { height: '100%' },
  cover: { width: '100%', height: '100%' },
});
