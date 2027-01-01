/** Somebody to trust with the day: their face, their work, what it costs, and the first free Saturday under the thumb. */
import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brackets, Btn, F, feel, FIXED, Ink, Pen, Print, Round, Sheet, T, useLook } from './kit';
import { pic } from './sample';
import { useWords } from './words';

const FACE = require('../../assets/sign/photographer.webp');
const WORK = ['32005355', '34060932', '6450169', '37967337', '34521459', '2074911'];
const METAL = [FIXED.silver, FIXED.gold, FIXED.diamond];
/** January 2027 begins on a Friday. */
const LEAD = 4, TAKEN = new Set([2, 5, 9, 14, 15, 20, 23, 28]);

export default function Profile({ back, sheet }: { back: () => void; /** Opens with the calendar, for a picture of it. */ sheet?: boolean }) {
  const l = useLook(), all = useWords(), w = all.profile, safe = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions(), [open, setOpen] = useState(!!sheet), [kept, setKept] = useState(false), [day, setDay] = useState<number | null>(16), p = W * 0.6;
  // A name is written by hand as large as it fits on one line; a long one is set in type.
  const pen = Math.min(38, (W - 52) / (w.name.length * 0.66));
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: safe.bottom + 118 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: safe.top + 4, paddingHorizontal: 10 }}><Round icon="chevron-back" label={all.back} onPress={back} /><View style={{ flexDirection: 'row' }}><Round icon="chatbubble-outline" label={w.write} /><Round icon={kept ? 'heart' : 'heart-outline'} label={w.keep} onPress={() => setKept(!kept)} /><Round icon="share-outline" label={all.album.share} /></View></View>
        <View style={{ height: p * 1.24, marginTop: 2 }}>
          <Print src={FACE} w={p} h={p * 1.08} turn={-4} edge={9} style={{ position: 'absolute', left: 20, top: 6 }} />
          <Print src={pic('2074911')} w={W * 0.36} h={W * 0.4} turn={5} style={{ position: 'absolute', right: 18, top: p * 0.52 }} />
        </View>
        <View style={{ paddingHorizontal: 20, gap: 5 }}>
          <View accessible accessibilityRole="header" accessibilityLabel={w.name} style={{ marginTop: 8, marginBottom: 4 }}>{pen >= 25 ? <Ink word={w.name} size={pen} plain={l.ink} /> : <T part k="h1">{w.name}</T>}</View>
          <T b>{w.kinds}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4 }}><Fact icon="location-outline" text={w.city} /><Fact icon="star" text={w.stars} gold /></View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 26, paddingBottom: 12 }}><Pen text={w.work} k="h2" /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={W * 0.62 + 10} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          {WORK.map((id, i) => <Pressable key={id} accessibilityRole="imagebutton" accessibilityLabel={`${i + 1}`}><Image source={{ uri: pic(id) }} style={{ width: W * 0.62, height: W * 0.78, borderRadius: 10 }} contentFit="cover" contentPosition={{ left: '50%', top: '25%' }} transition={200} /></Pressable>)}
        </ScrollView>

        <View style={{ paddingHorizontal: 20, paddingTop: 28, gap: 12 }}>
          <Pen text={w.packs} k="h2" />
          {w.pack.map(([name, price, what], i) => (
            <Pressable key={name} accessibilityRole="button" accessibilityLabel={`${name}, ${price}, ${what}`} onPress={() => { feel(); setOpen(true); }} style={({ pressed }) => ({ borderRadius: 14, overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }], boxShadow: '0 8px 18px -10px rgba(0,0,0,0.5)' })}>
              <LinearGradient colors={[...METAL[i]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.8 }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 74, paddingHorizontal: 18, paddingVertical: 12, gap: 12 }}>
                <View style={{ flex: 1 }}><T k="h3" c={FIXED.metalInk} accessibilityRole="none">{name}</T><T c={FIXED.metalInk}>{what}</T></View><T k="h3" c={FIXED.metalInk} accessibilityRole="none">{price}</T>
              </LinearGradient>
            </Pressable>
          ))}
          <View style={{ marginTop: 18, gap: 8 }}><T k="h2" accessibilityRole="none">{w.said}</T><T k="fine">{w.who}</T></View>
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: safe.bottom + 12, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: l.dial, borderTopWidth: 1, borderColor: l.edge }}>
        <View style={{ flex: 1 }}><T k="h3" accessibilityRole="none">{w.from}</T><T k="fine" c={l.good}>{w.free}</T></View>
        <Btn title={w.book} onPress={() => setOpen(true)} style={{ minWidth: 112 }} />
      </View>

      <Sheet open={open} onClose={() => setOpen(false)} title={w.sheet} high={H < 760 ? 0.84 : 0.7}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, gap: 14 }}>
          <T c={l.soft}>{w.today}</T>
          <T k="h3">{w.month}</T>
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row' }}>{w.days.map((d, i) => <T key={i} k="fine" style={{ flex: 1, textAlign: 'center' }}>{d}</T>)}</View>
            {[0, 1, 2, 3, 4].map((week) => (
              <View key={week} style={{ flexDirection: 'row' }}>{[0, 1, 2, 3, 4, 5, 6].map((i) => {
                const n = week * 7 + i - LEAD + 1, there = n >= 1 && n <= 31, taken = TAKEN.has(n), on = n === day;
                return (
                  <View key={i} style={{ flex: 1, alignItems: 'center' }}>{there && (
                    <Pressable disabled={taken} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: taken }} accessibilityLabel={`${n} ${w.month}${taken ? `, ${w.taken}` : ''}`} onPress={() => { feel(); setDay(n); }} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
                      <Brackets on={on} arm={11} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Text maxFontSizeMultiplier={1.6} style={{ fontFamily: on || i === 5 ? F.bold : F.text, fontSize: 20, color: taken ? l.mute : on ? l.pinkInk : l.ink, textDecorationLine: taken ? 'line-through' : 'none', opacity: taken ? 0.6 : 1 }}>{n}</Text></Brackets>
                    </Pressable>
                  )}</View>
                );
              })}</View>
            ))}
          </View>
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 14 }}><Btn title={day ? w.go(day) : w.goBare} wide tone={day ? 'pink' : 'line'} /></View>
      </Sheet>
    </View>
  );
}

function Fact({ icon, text, gold }: { icon: 'location-outline' | 'star'; text: string; gold?: boolean }) {
  const l = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name={icon} size={17} color={gold ? FIXED.gold[2] : l.soft} /><T c={l.soft}>{text}</T></View>;
}
