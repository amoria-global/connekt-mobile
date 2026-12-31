/** The front row, from anywhere. The stage lights the whole phone, the crowd stands between you and it, and everything to do lies under the thumb. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { previewOrigin } from '@/preview/address';
import { F, feel, FIXED, Pen, Round, T } from './kit';
import { pic } from './sample';
import { useWords } from './words';

const CROWD = require('../../assets/next/crowd.webp');
const FILM = () => `${previewOrigin()}/__pretend/uploads/lv-concert.mp4`;
type Said = { id: number; who: string; face?: string; text: string; gift?: boolean };
const SAID: Said[] = [
  { id: 1, who: 'Aline Uwase', face: '36405505', text: 'Murakoze! We are watching from Musanze.' },
  { id: 2, who: 'Jean Bosco', face: '11544207', text: 'That trumpet!' },
  { id: 3, who: 'Grace Mutesi', face: '20419257', text: '', gift: true },
  { id: 4, who: 'Diane Ingabire', face: '21674913', text: 'Play the slow one again, please.' },
];

export default function Live({ back }: { back: () => void }) {
  const w = useWords().live, all = useWords(), safe = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions(), wide = W > H, calm = useReducedMotion();
  const [said, setSaid] = useState(SAID), [text, setText] = useState(''), [claps, setClaps] = useState<{ id: number; x: number; y: number }[]>([]), end = useRef<ScrollView>(null), count = useRef(10), beat = useSharedValue(1);
  const player = useVideoPlayer(FILM(), (p) => { p.loop = true; p.muted = true; p.play(); });
  useEffect(() => { if (!calm) beat.value = withRepeat(withSequence(withTiming(0.35, { duration: 900 }), withTiming(1, { duration: 900 })), -1); }, [beat, calm]);
  const dot = useAnimatedStyle(() => ({ opacity: beat.value }));
  const clap = (x: number, y: number) => { feel('press'); const id = count.current++; setClaps((c) => [...c.slice(-5), { id, x, y }]); };
  const twice = useMemo(() => Gesture.Tap().numberOfTaps(2).onEnd((e) => { runOnJS(clap)(e.absoluteX, e.absoluteY); }), []);
  const send = () => { if (!text.trim()) return; feel(); setSaid([...said, { id: count.current++, who: 'Keza Uwase', face: '20419257', text: text.trim() }]); setText(''); };
  const stage = wide ? H : Math.min(H * 0.46, W * 1.02), film = <VideoView player={player} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" nativeControls={false} accessibilityLabel={w.name} />;
  const head = (
    <View style={{ position: 'absolute', left: 12, right: 12, top: safe.top + 4, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Round icon="chevron-down" label={all.back} onPress={back} dark />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: FIXED.live }}><Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: FIXED.white }, dot]} /><T b c={FIXED.white} maxFontSizeMultiplier={1.2}>{w.air}</T></View>
      <T b c={FIXED.white} style={{ flex: 1, textShadowColor: FIXED.deep, textShadowRadius: 8 }} numberOfLines={1}>{w.watching}</T>
      <Round icon="tv-outline" label="TV" dark /><Round icon="ellipsis-horizontal" label={all.more} dark />
    </View>
  );
  const hands = claps.map((c) => <Clap key={c.id} x={c.x} y={c.y} />);
  if (wide) return <GestureDetector gesture={twice}><View style={{ flex: 1, backgroundColor: FIXED.black }}>{film}{head}<Image source={CROWD} tintColor={FIXED.black} style={{ position: 'absolute', left: 0, right: 0, bottom: -H * 0.18, height: H * 0.42 }} contentFit="cover" />{hands}</View></GestureDetector>;
  return (
    <View style={{ flex: 1, backgroundColor: FIXED.black }}>
      <Image source={{ uri: `${previewOrigin()}/__pretend/uploads/lv-concert.webp` }} style={{ position: 'absolute', left: -60, right: -60, top: stage * 0.55, height: H - stage * 0.3, opacity: 0.5 }} blurRadius={48} contentFit="cover" />
      <GestureDetector gesture={twice}>
        <View style={{ height: stage }}>
          {film}
          <LinearGradient colors={['rgba(5,8,16,0.55)', FIXED.veil, FIXED.veil]} locations={[0, 0.32, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          {head}
        </View>
      </GestureDetector>
      <Image source={CROWD} tintColor={FIXED.black} pointerEvents="none" style={{ position: 'absolute', left: -W * 0.1, right: -W * 0.1, top: stage - W * 0.2, height: W * 0.36 }} contentFit="cover" contentPosition="top" />
      <LinearGradient pointerEvents="none" colors={[FIXED.black, 'rgba(5,7,12,0.72)', 'rgba(5,7,12,0.55)']} locations={[0, 0.35, 1]} style={{ position: 'absolute', left: 0, right: 0, top: stage + W * 0.14, bottom: 0 }} />

      <View style={{ flex: 1, paddingTop: W * 0.09 }}>
        <View style={{ paddingHorizontal: 18, paddingBottom: 8 }}><Pen text={w.name} k="h2" plain={FIXED.white} /><T k="fine" c={FIXED.onDarkSoft}>{w.where}</T></View>
        <ScrollView ref={end} onContentSizeChange={() => end.current?.scrollToEnd({ animated: !calm })} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 18, paddingBottom: 8, gap: 11 }}>
          {said.map((s) => (
            <Animated.View key={s.id} entering={calm ? undefined : FadeInDown.duration(260)} style={{ flexDirection: 'row', gap: 10 }}>
              <Image source={{ uri: pic(s.face ?? '36405505') }} style={{ width: 34, height: 34, borderRadius: 17 }} contentFit="cover" contentPosition="top" />
              {s.gift ? (
                <LinearGradient colors={[...FIXED.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, paddingLeft: 14, paddingRight: 16, minHeight: 44 }}><T c={FIXED.metalInk}><T b c={FIXED.metalInk}>{s.who}</T> {w.gave}</T><Text style={{ fontSize: 25 }}>🎺</Text></LinearGradient>
              ) : <View style={{ flex: 1 }}><T k="fine" b c={FIXED.onDarkSoft}>{s.who}</T><T c={FIXED.white}>{s.text}</T></View>}
            </Animated.View>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 12, paddingTop: 8, paddingBottom: safe.bottom + 12 }}>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={send} returnKeyType="send" accessibilityLabel={w.say} placeholder={w.say} placeholderTextColor={FIXED.onDarkSoft} style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 24, paddingHorizontal: 18, fontFamily: F.text, fontSize: 18, color: FIXED.white, backgroundColor: FIXED.glass, borderWidth: 1, borderColor: FIXED.line }} />
          {text ? <Round icon="arrow-up" label={w.send} onPress={send} dark /> : <><Round icon="videocam-outline" label={w.moment} dark /><Round icon="gift-outline" label={w.gift} dark /></>}
          <Pressable accessibilityRole="button" accessibilityLabel={w.applause} onPress={() => clap(W - 40, H - safe.bottom - 60)} style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgb(224, 11, 132)', transform: [{ scale: pressed ? 0.9 : 1 }] })}><Text style={{ fontSize: 27 }}>👏🏿</Text></Pressable>
        </View>
      </View>
      {hands}
      <Pressable accessibilityRole="text" style={{ position: 'absolute', right: 14, top: stage - W * 0.2 - 34 }}><Ionicons name="phone-landscape-outline" size={24} color={FIXED.white} accessibilityLabel={w.turn} /></Pressable>
    </View>
  );
}

/** Hands that rise from where the finger was. */
function Clap({ x, y }: { x: number; y: number }) {
  const up = useSharedValue(0), drift = useMemo(() => (x % 7) * 9 - 27, [x]);
  useEffect(() => { up.value = withDelay(10, withTiming(1, { duration: 1300 })); }, [up]);
  const move = useAnimatedStyle(() => ({ opacity: up.value < 0.7 ? 1 : (1 - up.value) / 0.3, transform: [{ translateY: -up.value * 190 }, { translateX: Math.sin(up.value * 5) * 14 + drift * up.value }, { scale: 0.7 + Math.min(up.value * 3, 0.6) }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - 18, top: y - 34 }, move]}><Text style={{ fontSize: 34 }}>👏🏿</Text></Animated.View>;
}
