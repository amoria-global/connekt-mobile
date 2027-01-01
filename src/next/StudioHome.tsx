/** The studio at a glance: today's shoot, the week as a strip of film, and what waits for an answer. Money is there, but it does not shout. */
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Dial, { DIAL } from './Dial';
import { Btn, F, feel, FIXED, Pen, Print, Round, T, useLook } from './kit';
import { pic } from './sample';
import { useWords } from './words';

/** The week from Monday 28 December: a photo where there is a shoot, true where the day is closed. */
const WEEK: { n: number; shoot?: string; at?: string }[] = [{ n: 28 }, { n: 29, shoot: '13618970', at: '09:00' }, { n: 30 }, { n: 31, shoot: '31733150', at: '10:00' }, { n: 1 }, { n: 2, shoot: '20359964', at: '15:30' }, { n: 3 }];
const NOW = 3;

export default function StudioHome({ go }: { go: (to: 'album' | 'profile') => void }) {
  const l = useLook(), all = useWords(), w = all.studio, d = all.dial, safe = useSafeAreaInsets(), { width: W } = useWindowDimensions(), [closed, setClosed] = useState<number[]>([6]), [seen, setSeen] = useState(false), [answered, setAnswered] = useState(false), calm = useReducedMotion(), film = useRef<ScrollView>(null);
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: DIAL + safe.bottom + 50 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: W * 1.02, justifyContent: 'flex-end' }}>
          <Image source={{ uri: pic('31733150') }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition={{ left: '50%', top: '30%' }} />
          <LinearGradient colors={['rgba(5,8,16,0.62)', FIXED.veil, 'rgba(5,8,16,0.25)', FIXED.deep]} locations={[0, 0.3, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ position: 'absolute', left: 20, right: 10, top: safe.top + 6, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><Pen text={w.hi} k="h2" plain={FIXED.white} /></View><View style={{ flexDirection: 'row', gap: 6 }}><Round icon="search" label={all.search} dark /><Round icon="chatbubble-outline" label={all.home.letters} badge={3} dark /></View></View>
          <View style={{ paddingHorizontal: 20, paddingBottom: 18, gap: 3 }}>
            <View style={{ flexDirection: 'row' }}><View style={{ paddingHorizontal: 11, paddingVertical: 4, borderRadius: 14, backgroundColor: FIXED.white, marginBottom: 4 }}><T b c={FIXED.paperInk}>{w.today}</T></View></View>
            <T k="h1" c={FIXED.white}>{w.shoot}</T><T b c={FIXED.white}>{w.at}</T><T c={FIXED.onDarkSoft}>{w.plan}</T>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Btn title={w.way} icon="navigate" /><Btn title={w.write} icon="chatbubble-outline" tone="glass" /></View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 12, gap: 2 }}><Pen text={w.week} k="h2" /><T c={l.soft}>{w.weekLine}</T></View>
        <ScrollView ref={film} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => film.current?.scrollTo({ x: 104 * (NOW - 0.6), animated: false })} style={{ backgroundColor: FIXED.film }} contentContainerStyle={{ paddingHorizontal: 14 }}>
          {WEEK.map((x, i) => {
            const shut = closed.includes(i), day = w.days[i], state = x.shoot ? x.at! : shut ? w.closed : w.free;
            return (
              <View key={i} style={{ width: 104 }}>
                <Holes />
                <Pressable disabled={!!x.shoot} accessibilityRole="button" accessibilityState={{ selected: shut }} accessibilityLabel={`${day} ${x.n}, ${state}`} onPress={() => { feel('press'); setClosed(shut ? closed.filter((c) => c !== i) : [...closed, i]); }}
                  style={{ height: 118, marginHorizontal: 3, borderRadius: 4, overflow: 'hidden', borderWidth: i === NOW ? 2.5 : 1, borderColor: i === NOW ? 'rgb(255, 98, 178)' : 'rgba(255,255,255,0.18)', backgroundColor: shut ? FIXED.film : 'rgba(255,255,255,0.08)' }}>
                  {x.shoot && <Image source={{ uri: pic(x.shoot) }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" />}
                  {x.shoot && <LinearGradient colors={['rgba(5,8,16,0.5)', FIXED.veil, FIXED.shade]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />}
                  {shut && <Animated.View entering={calm ? undefined : FadeIn.duration(180)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.text, fontSize: 92, lineHeight: 104, color: 'rgba(255,96,121,0.55)' }}>×</Text></Animated.View>}
                  <View style={{ flex: 1, padding: 8, justifyContent: 'space-between' }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T k="fine" b c={FIXED.white} maxFontSizeMultiplier={1.15}>{day}</T><T k="fine" b c={FIXED.white} maxFontSizeMultiplier={1.15}>{x.n}</T></View><T b c={x.shoot ? FIXED.white : FIXED.onDarkSoft} maxFontSizeMultiplier={1.15}>{state}</T></View>
                </Pressable>
                <Holes />
              </View>
            );
          })}
        </ScrollView>

        <View style={{ paddingHorizontal: 20, paddingTop: 30, gap: 16 }}>
          <Pen text={w.waits} k="h2" />
          {!answered && (
            <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
              <Print src={pic('6450169')} w={112} h={124} turn={-3} />
              <View style={{ flex: 1, gap: 2 }}>
                <T k="h3" accessibilityRole="none">{w.ask}</T><T c={l.soft}>{w.askLine}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}><T b>{w.offer}</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="time-outline" size={17} color={l.wait} /><T b c={l.wait}>{w.time}</T></View></View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 9 }}><Btn title={w.yes} small onPress={() => { feel('done'); setAnswered(true); }} /><Btn title={w.see} small tone="line" /></View>
              </View>
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center', borderTopWidth: answered ? 0 : 1, borderColor: l.rule, paddingTop: answered ? 0 : 16 }}>
            <Print src={pic('13618970')} w={112} h={84} turn={2.5} />
            <View style={{ flex: 1, gap: 2 }}><T k="h3" accessibilityRole="none">{w.deliver}</T><T c={l.soft}>{w.deliverLine}</T><Btn title={w.deliverGo} small tone="navy" icon="add" onPress={() => go('album')} style={{ marginTop: 9 }} /></View>
          </View>

          <View style={{ marginTop: 18, paddingTop: 20, borderTopWidth: 1, borderColor: l.rule, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Pen text={w.money} k="h2" /><Btn title={seen ? w.hide : w.show} tone="text" small onPress={() => setSeen(!seen)} /></View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}><View style={{ flex: 1 }}><T c={l.soft}>{w.wallet}</T><Text maxFontSizeMultiplier={1.2} accessibilityLabel={seen ? undefined : w.show} style={{ fontFamily: F.bold, fontSize: 36, lineHeight: 42, color: l.ink }}>{seen ? 'RWF 467,200' : 'RWF ••••••'}</Text><T k="fine">{seen ? w.way2 : ' '}</T></View><Btn title={w.out} tone="line" style={{ marginBottom: 14 }} /></View>
          </View>
        </View>
      </ScrollView>
      <Dial at="studio" rooms={[{ key: 'studio', word: d.studio }, { key: 'bookings', word: d.bookings, badge: 2 }, { key: 'money', word: d.money }, { key: 'you', word: d.you }]} onGo={(k) => { if (k === 'you') go('profile'); }} shutter={{ word: d.add, icon: 'add', onPress: () => go('album') }} />
    </View>
  );
}

/** The holes along the edge of a film. */
const Holes = () => <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', paddingVertical: 7 }}>{[0, 1, 2, 3, 4, 5].map((i) => <View key={i} style={{ width: 9, height: 7, borderRadius: 2, backgroundColor: 'rgba(233,236,242,0.82)' }} />)}</View>;
