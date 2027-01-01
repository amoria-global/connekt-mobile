/** A lens that finds focus. Then the photo is hung on the line with the others, and the door is open. */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brackets, Btn, F, feel, FIXED, OUT, Pen, Print, T, useLook } from './kit';
import { pic } from './sample';
import { useWords } from './words';

const LOGO = require('../../assets/images/logo.png');

export default function Opening({ onIn, hold }: { onIn: () => void; /** Stays at the lens, for a picture of it. */ hold?: boolean }) {
  const { width: W, height: H } = useWindowDimensions(), calm = useReducedMotion(), still = !!calm && !hold;
  const [locked, setLocked] = useState(still), [open, setOpen] = useState(still), sharp = useSharedValue(still ? 1 : 0), hung = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return undefined;
    sharp.value = withDelay(500, withTiming(1, { duration: 700, easing: OUT }));
    const a = setTimeout(() => { setLocked(true); feel('done'); }, 950);
    const b = hold ? undefined : setTimeout(() => { hung.value = withTiming(1, { duration: 760, easing: OUT }); setOpen(true); }, 1900);
    return () => { clearTimeout(a); if (b) clearTimeout(b); };
  }, [still, hold, hung, sharp]);
  const soft = useAnimatedStyle(() => ({ opacity: 1 - sharp.value }));
  const lens = useAnimatedStyle(() => ({ opacity: interpolate(hung.value, [0, 0.7, 1], [1, 1, 0]), transform: [{ translateY: interpolate(hung.value, [0, 1], [0, -H * 0.27]) }, { scale: interpolate(hung.value, [0, 1], [1, 0.38]) }] }));
  const door = useAnimatedStyle(() => ({ opacity: interpolate(hung.value, [0.4, 1], [0, 1], 'clamp') }));
  const full = { position: 'absolute' as const, left: 0, top: 0, width: W, height: H };
  return (
    <View style={{ flex: 1, backgroundColor: FIXED.black }}>
      <Animated.View style={[{ flex: 1 }, door]} pointerEvents={open ? 'auto' : 'none'}><Door onIn={onIn} /></Animated.View>
      <Animated.View pointerEvents={open ? 'none' : 'auto'} style={[full, lens]}>
        <Image source={{ uri: pic('32005355') }} style={full} contentFit="cover" />
        <Animated.View style={[full, soft]}><Image source={{ uri: pic('32005355') }} style={full} contentFit="cover" blurRadius={26} /></Animated.View>
        <View style={{ position: 'absolute', left: W * 0.24, top: H * 0.38, width: W * 0.56, height: W * 0.46 }}><Brackets on={locked} arm={28} thick={3} color={FIXED.white} style={{ flex: 1 }} /></View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 74, alignItems: 'center', gap: 8 }}>
          <Image source={LOGO} style={{ width: 62, height: 62 }} contentFit="contain" />
          <Text style={{ fontFamily: F.bold, fontSize: 40, color: FIXED.white, textShadowColor: FIXED.deep, textShadowRadius: 14 }}>Connekyt</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const LINE = [['36405505', 0.04, 62, -5, 1], ['32005355', 0.33, 84, 2, 1.18], ['11544207', 0.7, 60, 6, 0.98]] as const;

/** The line with three prints above; everything to press below, where the thumb is. */
function Door({ onIn }: { onIn: () => void }) {
  const l = useLook(), w = useWords().open, safe = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions(), [mail, setMail] = useState(''), top = Math.max(262, H * 0.43), p = Math.min(W * 0.33, H * 0.17);
  const other = (icon: 'logo-google' | 'logo-apple', name: string) => (
    <Pressable key={name} accessibilityRole="button" accessibilityLabel={name} onPress={() => { feel(); onIn(); }} style={{ flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: l.edge, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={19} color={l.ink} /><T k="label">{name}</T></Pressable>
  );
  return (
    <ScrollView style={{ flex: 1, backgroundColor: l.page }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={{ height: top, overflow: 'hidden', backgroundColor: l.dark ? l.pale : l.hollow }}>
        <View style={{ position: 'absolute', left: -40, right: -40, top: safe.top - 26, height: 100, borderBottomWidth: 1.5, borderColor: l.tick, borderBottomLeftRadius: W, borderBottomRightRadius: W }} />
        {LINE.map(([id, x, y, turn, s], i) => (
          <View key={id} style={{ position: 'absolute', left: W * x, top: safe.top + y, zIndex: i === 1 ? 2 : 1 }}>
            <Print src={pic(id)} w={p * s} h={p * s * 1.2} turn={turn} />
            <View style={{ position: 'absolute', left: (p * s) / 2 - 5, top: -13, width: 10, height: 28, borderRadius: 2, backgroundColor: FIXED.gold[2], boxShadow: '0 2px 3px rgba(0,0,0,0.4)' }} />
          </View>
        ))}
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 22, paddingTop: 20, paddingBottom: safe.bottom + 14, gap: 13 }}>
        <View style={{ gap: 5, marginBottom: 'auto' }}><Pen text={w.hello} /><T c={l.soft}>{w.line}</T></View>
        <Pressable accessibilityRole="button" onPress={() => { feel('done'); onIn(); }} style={({ pressed }) => ({ minHeight: 60, borderRadius: 30, paddingLeft: 7, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: l.pink, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
          <Image source={{ uri: pic('20419257') }} style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: FIXED.white }} contentFit="cover" contentPosition="top" />
          <T k="h3" c={FIXED.white} style={{ flex: 1 }} accessibilityRole="none">{w.face}</T><Ionicons name="scan-outline" size={25} color={FIXED.white} />
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: l.edge, backgroundColor: l.card, paddingLeft: 20, paddingRight: 4 }}>
          <TextInput value={mail} onChangeText={setMail} accessibilityLabel={w.mail} placeholder={w.mail} placeholderTextColor={l.mute} autoCapitalize="none" autoComplete="username" keyboardType="email-address" style={{ flex: 1, minWidth: 0, height: 50, fontFamily: F.text, fontSize: 18, color: l.ink }} />
          <Btn title={w.on} tone="navy" small onPress={onIn} style={{ minHeight: 44, borderRadius: 22, alignSelf: 'center' }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>{other('logo-google', 'Google')}{other('logo-apple', 'Apple')}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 18 }}><Btn title={w.guest} tone="text" small onPress={onIn} /><Btn title={w.fresh} tone="text" small onPress={onIn} /></View>
      </View>
    </ScrollView>
  );
}
