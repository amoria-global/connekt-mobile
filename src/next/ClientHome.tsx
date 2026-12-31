/** The table at home: what has just arrived lies on top, then what waits for a signature, then the day that comes next. */
import { useMemo, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Dial, { DIAL } from './Dial';
import { Btn, F, feel, FIXED, Pen, Print, Round, T, useLook } from './kit';
import { ALBUM, pic } from './sample';
import { useWords } from './words';

const TABLE = { night: require('../../assets/next/table-night.webp'), day: require('../../assets/next/table-day.webp') };
const TURN = [-3, 4, -6];

/** Prints on each other. The top one is pulled aside and goes under the others. */
function Pile({ onOpen, W }: { onOpen: () => void; W: number }) {
  const w = useWords().home, [at, setAt] = useState(0), x = useSharedValue(0), pw = Math.min(W * 0.66, 290), ph = pw * 1.16;
  const pull = useMemo(() => Gesture.Pan().activeOffsetX([-10, 10]).failOffsetY([-14, 14]).onUpdate((e) => { x.value = e.translationX; }).onEnd((e) => {
    if (Math.abs(e.translationX) > 84 || Math.abs(e.velocityX) > 620) x.value = withTiming(Math.sign(e.translationX) * W, { duration: 200 }, () => { runOnJS(feel)('tick'); runOnJS(setAt)(at + 1); x.value = 0; });
    else x.value = withSpring(0, { damping: 16 });
  }), [W, at, x]);
  const top = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${TURN[0] + x.value / 18}deg` }] }));
  const under = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(Math.abs(x.value), [0, W], [0.96, 1], 'clamp') }] }));
  const id = (n: number) => ALBUM[(at + n) % ALBUM.length];
  return (
    <GestureDetector gesture={pull}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${w.album}. ${w.came}. ${w.open}`} accessibilityHint={w.flick} onPress={onOpen} style={{ height: ph + 78, alignItems: 'center' }}>
        <View style={{ position: 'absolute', top: 16 }}><Print src={pic(id(2))} w={pw} h={ph} turn={TURN[2]} /></View>
        <Animated.View style={[{ position: 'absolute', top: 12 }, under]}><Print src={pic(id(1))} w={pw} h={ph} turn={TURN[1]} /></Animated.View>
        <Animated.View key={at} style={[{ position: 'absolute', top: 8 }, top]}><Print src={pic(id(0))} w={pw} h={ph} words={w.album} /></Animated.View>
      </Pressable>
    </GestureDetector>
  );
}

export default function ClientHome({ go }: { go: (to: 'album' | 'live' | 'profile') => void }) {
  const l = useLook(), all = useWords(), w = all.home, d = all.dial, safe = useSafeAreaInsets(), { width: W } = useWindowDimensions(), onTable = l.dark ? FIXED.onDark : l.ink;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: DIAL + safe.bottom + 50 }} showsVerticalScrollIndicator={false}>
        <ImageBackground source={l.dark ? TABLE.night : TABLE.day} resizeMode="cover" style={{ paddingTop: safe.top + 6, paddingBottom: 20, overflow: 'hidden' }} imageStyle={{ opacity: l.dark ? 0.95 : 0.75 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 10 }}><T k="label" c={onTable} style={{ flex: 1 }}>{w.hi}</T><Round icon="search" label={all.search} /><Round icon="chatbubble-outline" label={w.letters} badge={2} /></View>
          <View style={{ paddingHorizontal: 20, paddingTop: 2, paddingBottom: 12 }}><Pen text={w.fresh} plain={onTable} /></View>
          <Pile W={W} onOpen={() => go('album')} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, gap: 12 }}><T b c={onTable} style={{ flex: 1 }}>{w.came}</T><Btn title={w.open} small onPress={() => go('album')} /></View>
        </ImageBackground>

        <View style={{ paddingHorizontal: 20, paddingTop: 26, gap: 14 }}>
          <Pen text={w.waits} k="h2" />
          <Paper />
          <View style={{ marginTop: 14 }}><Pen text={w.next} k="h2" /></View>
          <Pass />
          <Pressable accessibilityRole="button" accessibilityLabel={`${w.live}, ${w.liveName}`} onPress={() => { feel(); go('live'); }} style={{ marginTop: 4, height: 132, borderRadius: 14, overflow: 'hidden', justifyContent: 'flex-end', padding: 14 }}>
            <Image source={{ uri: pic('6569952') }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition={{ left: '50%', top: '30%' }} /><View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5,8,16,0.36)' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: FIXED.live }} /><T b c={FIXED.white}>{w.live}</T></View><T k="h2" c={FIXED.white} accessibilityRole="none">{w.liveName}</T>
          </Pressable>
          <Btn title={w.book} tone="line" icon="camera-outline" wide onPress={() => go('profile')} style={{ marginTop: 6 }} />
        </View>
      </ScrollView>
      <Dial at="home" rooms={[{ key: 'home', word: d.home }, { key: 'photos', word: d.photos }, { key: 'events', word: d.events, badge: 1 }, { key: 'you', word: d.you }]} onGo={(k) => { if (k === 'photos') go('album'); if (k === 'events') go('live'); }} shutter={{ word: d.me, icon: 'scan', onPress: () => undefined }} />
    </View>
  );
}

/** A real sheet with the line to sign on, because that is what waits. */
function Paper() {
  const w = useWords().home;
  return (
    <View style={{ padding: 18, paddingTop: 16, borderRadius: 3, backgroundColor: FIXED.paper, transform: [{ rotate: '-0.7deg' }], boxShadow: '0 1px 2px rgba(0,0,0,0.2), 0 14px 26px -12px rgba(0,0,0,0.5)' }}>
      <T k="h3" c={FIXED.paperInk} accessibilityRole="none">{w.sign}</T><T c={FIXED.paperSoft}>{w.signLine}</T>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginTop: 16 }}>
        <View style={{ flex: 1, borderBottomWidth: 1.5, borderColor: FIXED.paperInk, paddingBottom: 2 }}><Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 24, lineHeight: 26, color: FIXED.live }}>×</Text></View>
        <Btn title={w.signGo} small />
      </View>
    </View>
  );
}

/** The next day as an admission ticket: a photo, a perforation, and the days left on the stub. */
function Pass() {
  const l = useLook(), w = useWords().home;
  const hole = (side: 'top' | 'bottom') => <View style={{ position: 'absolute', right: 90, [side]: -11, width: 20, height: 20, borderRadius: 10, backgroundColor: l.page, borderWidth: 1, borderColor: l.rule }} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${w.nextName}, ${w.where}, 12 ${w.left}`} onPress={() => feel()} style={{ flexDirection: 'row', minHeight: 132, borderRadius: 12, overflow: 'hidden', backgroundColor: l.dark ? l.card : l.pale, borderWidth: 1, borderColor: l.rule }}>
      <Image source={{ uri: pic('31733150') }} style={{ width: 96 }} contentFit="cover" contentPosition="top" />
      <View style={{ flex: 1, padding: 13, gap: 3, justifyContent: 'center' }}><T k="h3" accessibilityRole="none">{w.nextName}</T><T c={l.soft}>{w.where}</T><T k="fine">{w.by}</T></View>
      <View style={{ width: 100, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: l.edge, alignItems: 'center', justifyContent: 'center' }}><Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 48, lineHeight: 50, color: l.pinkInk }}>12</Text><T k="fine" style={{ textAlign: 'center', paddingHorizontal: 6 }}>{w.left}</T></View>
      {hole('top')}{hole('bottom')}
    </Pressable>
  );
}
