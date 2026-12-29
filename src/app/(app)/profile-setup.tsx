import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { studioWords, type StudioWords } from '@/features/onboarding/studio/copy';
import { Dark, Developing, INK, Line, Pen, picOf, Print, toCapitals } from '@/features/onboarding/studio/parts';
import { useStudio, type Step, type Studio } from '@/features/onboarding/studio/useStudio';
import { useLanguage } from '@/hooks/useLanguage';
import { pickPhoto } from '@/services/imagePicker';
import { useAuth } from '@/store/auth';
import { fonts } from '@/theme';
import { darkroom } from '@/theme/darkroom';

/**
 * The studio: a photographer's profile, made with a few taps. It starts as a dark room under a red lamp; with every answer the print of their own
 * card comes up and the room gets lighter, so nobody counts steps. One question at a time, always a way out, and nothing is lost by leaving.
 * The same as on the website (app/join there).
 */
export default function ProfileSetupScreen() {
  const s = useStudio(), { language } = useLanguage(), c = studioWords(language), router = useRouter(), edge = useSafeAreaInsets(), user = useAuth((x) => x.user), room = useRef<ScrollView>(null);
  const first = toCapitals(user?.firstName ?? ''), own = (user as { preferredUsername?: string } | null)?.preferredUsername, name = toCapitals((own || [user?.firstName, user?.lastName].filter(Boolean).join(' ')).trim());
  const out = () => (router.canGoBack?.() ? router.back() : router.replace('/(tabs)' as Href)), left = s.open.length;
  const said = s.sent ? c.done(first) : s.ready ? ({ kinds: c.kinds, place: c.place, langs: c.langs, years: c.years, contact: c.contact, face: c.face, work: c.work, prices: c.prices, send: c.send } as Record<Step, string[]>)[s.step][0] : '';
  useEffect(() => { if (said) AccessibilityInfo.announceForAccessibility(said.replace(/\*/g, '')); room.current?.scrollTo?.({ y: 0, animated: false }); }, [said]);
  const wrong = s.bad ? c.bad[s.bad] : '';
  useEffect(() => { if (wrong) AccessibilityInfo.announceForAccessibility(wrong); }, [wrong]);

  return (
    <View style={st.room}>
      <StatusBar barStyle="light-content" /><Dark light={s.light} />
      <KeyboardAvoidingView style={st.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[st.top, { paddingTop: edge.top + 8 }]}>
          {!s.sent && s.at > 0 ? <Pressable style={st.round} onPress={() => s.go(s.steps[s.at - 1])} disabled={s.busy} accessibilityRole="button" accessibilityLabel={c.back} hitSlop={8}><Ionicons name="chevron-back" size={22} color={darkroom.white} /></Pressable> : <View style={st.gap} />}
          <Text style={st.count} accessibilityLiveRegion="polite">{s.sent || !s.ready ? '' : left ? c.lamp(left) : c.last}</Text>
          {s.sent ? <View style={st.gap} /> : <Pressable style={st.out} onPress={out} accessibilityRole="button"><Text style={st.outText}>{c.close}</Text></Pressable>}
        </View>
        <ScrollView ref={room} contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {s.sent ? <View style={st.line}><View style={st.rope} /><Print s={s} c={c} name={name} hung /></View> : <Print s={s} c={c} name={name} />}
          {s.sent ? (
            <Animated.View entering={FadeInDown.delay(500).duration(500)}><Pen text={c.done(first)} style={st.h} size={34} /><Text style={st.sub}>{c.doneLine}</Text><Text style={st.h3}>{c.doneSoon}</Text>{c.doneTips.slice(s.packages ? 1 : 0).map((t) => <Text key={t} style={st.tip}>•  {t}</Text>)}</Animated.View>
          ) : s.ready ? (
            <Animated.View key={s.step} entering={FadeInDown.duration(420)}>
              {s.step !== 'send' && (s.at === 0 || (s.back && s.open[0] === s.step)) ? <View style={{ marginBottom: 12 }}><Pen text={s.back ? c.again(first) : c.hello(first)} style={st.hello} size={18} /><Text style={st.small}>{s.back ? c.againLine : c.helloLine}</Text></View> : null}
              {s.asked ? <View style={st.asked} accessibilityRole="alert"><Text style={st.askedHead}>{c.asked}</Text><Text style={st.askedText}>{s.asked}</Text><Text style={st.askedSmall}>{c.askedLine}</Text></View> : null}
              <Question s={s} c={c} name={name} toPrices={() => router.push('/packages' as Href)} />
            </Animated.View>
          ) : null}
        </ScrollView>
        {wrong ? <Pressable style={st.bad} onPress={s.bad === 'load' ? s.retry : undefined} accessibilityRole="alert"><Text style={st.badText}>{wrong}{s.bad === 'load' ? `  ${c.retry}` : ''}</Text></Pressable> : null}
        <LinearGradient colors={['transparent', darkroom.footShade]} style={[st.foot, { paddingBottom: Math.max(edge.bottom, 14) }]}><Foot s={s} c={c} onDone={() => router.replace('/(tabs)/profile' as Href)} /></LinearGradient>
      </KeyboardAvoidingView>
    </View>
  );
}

const Chip = ({ label, on, onPress, big, quiet }: { label: string; on?: boolean; onPress: () => void; big?: boolean; quiet?: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={({ pressed }) => [st.chip, big && st.chipBig, quiet && !on && st.chipQuiet, on && st.chipOn, pressed && { transform: [{ scale: 0.95 }] }]}><Text style={[st.chipText, big && { fontSize: 19 }, on && { color: INK }]}>{label}</Text></Pressable>
);
const Main = ({ label, onPress, busy, plain }: { label: string; onPress: () => void; busy?: boolean; plain?: boolean }) => <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityState={{ busy: !!busy }} style={({ pressed }) => [st.main, plain && st.plain, (pressed || busy) && { opacity: 0.7 }]}><Text style={st.mainText}>{label}</Text></Pressable>;

function Foot({ s, c, onDone }: { s: Studio; c: StudioWords; onDone: () => void }) {
  if (s.sent) return <Main label={c.toDash} onPress={onDone} />;
  if (!s.ready) return null;
  if (s.step === 'send') return <Main label={s.busy ? c.going : s.open.length ? `${c.missing}: ${s.open.length}` : c.go} busy={s.busy} onPress={() => void s.send()} />;
  if ((s.step === 'face' && !s.faceUrl) || (s.step === 'work' && !s.workUrl)) return null; // the camera is the only button then
  const later = !s.has(s.step) && (s.step === 'years' || s.step === 'prices');
  return <Main label={s.busy ? c.saving : s.step === 'prices' && later ? c.pricesLater : later ? c.later : c.next} plain={later} busy={s.busy} onPress={() => void s.next()} />;
}

/** One question. Where only one answer fits, it goes on by itself after a breath. */
function Question({ s, c, name, toPrices }: { s: Studio; c: StudioWords; name: string; toPrices: () => void }) {
  const [all, setAll] = useState(false), [own, setOwn] = useState(false), year = new Date().getFullYear(), wait = useRef<ReturnType<typeof setTimeout> | null>(null), latest = useRef(s);
  useEffect(() => { latest.current = s; });
  useEffect(() => () => { if (wait.current) clearTimeout(wait.current); }, []);
  const breathe = () => { if (wait.current) clearTimeout(wait.current); wait.current = setTimeout(() => void latest.current.next(), 520); };
  const ask = (w: string[], children: ReactNode) => <><Pen text={w[0]} style={st.h} size={32} /><Text style={st.sub}>{w[1]}</Text>{children}</>;
  const flip = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  switch (s.step) {
    case 'kinds': return ask(c.kinds, <View style={st.kinds}>{s.kinds.map((k, i) => { const n = s.a.kinds.indexOf(k.id), on = n >= 0; return (
      <Pressable key={k.id} style={[st.kind, i < 2 ? st.kindWide : null, on && st.kindOn]} onPress={() => s.put({ kinds: flip(s.a.kinds, k.id) })} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={c.kind(k.name)}>
        <Image source={picOf(k.name)} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />{!on ? <View style={[StyleSheet.absoluteFill, st.under]} /> : null}
        <LinearGradient colors={['transparent', darkroom.kindShade]} style={st.kindFoot}><Text style={st.kindText}>{c.kind(k.name)}</Text></LinearGradient>{on ? <View style={st.kindNo}><Text style={st.kindNoText}>{n + 1}</Text></View> : null}
      </Pressable>); })}{!s.kinds.length ? [0, 1, 2, 3, 4].map((n) => <View key={n} style={[st.kind, n < 2 ? st.kindWide : null]} />) : null}</View>);
    case 'place': { const known = s.cities.includes(s.a.city), list = all ? s.cities : s.cities.slice(0, 8), typing = own || !s.cities.length || (!!s.a.address && !known && !s.a.city && !s.areas.includes(s.a.address)); return ask(c.place, <>
      <Line>{list.map((x) => <Chip key={x} label={x} on={s.a.city === x} onPress={() => { setOwn(false); s.put({ city: x, address: `${x} and nearby areas` }); }} />)}{!all && s.cities.length > 8 ? <Chip quiet label={c.more} onPress={() => setAll(true)} /> : null}<Chip quiet label={c.other} on={typing} onPress={() => { setOwn(true); s.put({ city: '', address: '' }); }} /></Line>
      {typing ? <TextInput style={st.write} value={s.a.address} onChangeText={(v) => s.put({ city: '', address: v })} placeholder={c.placeHint} placeholderTextColor={darkroom.mute} accessibilityLabel={c.placeHint} autoCapitalize="words" returnKeyType="next" onSubmitEditing={() => void s.next()} /> : null}
      {known ? <><Text style={st.h3}>{c.area}</Text><Line>{s.areas.map((x, i) => <Chip key={x} label={c.areaLabels(s.a.city)[i] ?? x} on={s.a.address === x} onPress={() => { s.put({ address: x }); breathe(); }} />)}</Line></> : null}</>); }
    case 'langs': return ask(c.langs, <Line>{Object.entries(c.langNames).map(([k, v]) => <Chip big key={k} label={v} on={s.a.langs.includes(k)} onPress={() => s.put({ langs: flip(s.a.langs, k) })} />)}</Line>);
    case 'years': return ask(c.years, <Line>{Array.from({ length: all ? 30 : 11 }, (_, i) => String(year - i)).map((y, i) => <Chip key={y} label={i === 0 ? c.thisYear : y} on={s.a.since === y} onPress={() => { s.put({ since: y }); breathe(); }} />)}{!all ? <Chip quiet label={c.earlier} onPress={() => setAll(true)} /> : null}</Line>);
    case 'contact': return ask(c.contact, <View style={{ marginTop: 18 }}><PhoneInput dark label={c.contactLabel} onChange={(v) => s.put({ phone: v.isValid ? v.digits : '' })} /></View>);
    case 'face': return ask(c.face, <Pick s={s} c={c} what="face" url={s.faceUrl} />);
    case 'work': { const k = s.names[0] ? c.kind(s.names[0]) : name; return ask(c.work, <><Pick s={s} c={c} what="work" url={s.workUrl} />
      {s.workUrl ? <><Text style={st.h3}>{c.workName}</Text><Line>{c.ideas(k, s.where).map((x) => <Chip key={x} label={x} on={s.a.title === x} onPress={() => s.put({ title: x })} />)}</Line><TextInput style={st.write} value={s.a.title} onChangeText={(v) => s.put({ title: v })} placeholder={c.ideas(k, s.where)[0]} placeholderTextColor={darkroom.mute} accessibilityLabel={c.workName} maxLength={80} autoCapitalize="sentences" />
        <Text style={st.h3}>{c.workYear}</Text><Line>{[0, 1, 2, 3].map((n) => String(year - n)).map((y, i) => <Chip key={y} label={i === 0 ? c.thisYear : y} on={(s.a.year || String(year)) === y} onPress={() => s.put({ year: y })} />)}</Line></> : null}</>); }
    case 'prices': return ask(c.prices, <>{s.packages ? <Text style={st.have}>{c.pricesHave(s.packages)}</Text> : null}<Pressable style={st.paper} onPress={toPrices} accessibilityRole="button"><View style={st.sheet}>{[60, 40, 50, 34].map((w, i) => <View key={i} style={[st.row, { width: `${w}%` }, i === 0 && { backgroundColor: darkroom.navy, height: 9 }]} />)}</View><Text style={st.paperText}>{c.pricesGo}</Text><Ionicons name="chevron-forward" size={20} color={INK} /></Pressable></>);
    default: return <Send s={s} c={c} name={name} />;
  }
}

/** The camera or the album of the phone. What was chosen develops here and on the print. */
function Pick({ s, c, what, url }: { s: Studio; c: StudioWords; what: 'face' | 'work'; url: string }) {
  const take = async () => { const f = await pickPhoto({ quality: what === 'face' ? 0.7 : 0.8 }); if (f) (what === 'face' ? s.setFace : s.setWork)(f); };
  return (
    <View style={[st.pick, what === 'work' && { height: 230 }]}>
      {url ? <Developing key={url} uri={url} style={StyleSheet.absoluteFill} /> : <View style={st.finder} pointerEvents="none">{[0, 1, 2, 3].map((n) => <View key={n} style={[st.corner, n % 2 ? { right: 0, borderRightWidth: 3 } : { left: 0, borderLeftWidth: 3 }, n > 1 ? { bottom: 0, borderBottomWidth: 3 } : { top: 0, borderTopWidth: 3 }]} />)}</View>}
      <Pressable style={url ? st.swap : st.shoot} onPress={() => void take()} accessibilityRole="button" accessibilityLabel={url ? c.another : c.take}><Ionicons name="camera-outline" size={url ? 18 : 22} color={darkroom.white} /><Text style={[st.mainText, url ? { fontSize: 15 } : null]}>{url ? c.another : c.take}</Text></Pressable>
    </View>
  );
}

/** Everything in one sentence they could say themselves; each part can be touched. */
function Send({ s, c, name }: { s: Studio; c: StudioWords; name: string }) {
  const w = c.sentence, list = (x: string[]) => x.map((v, i) => (i === 0 ? v : i === x.length - 1 ? ` ${w.and} ${v}` : `, ${v}`)).join('') || '...';
  const touch = (to: Step, text: string) => <Text style={st.touch} onPress={() => s.go(to)} accessibilityRole="button">{text || '...'}</Text>;
  return (
    <>
      <Pen text={c.send[0]} style={st.h} size={32} /><Text style={st.sub}>{c.send[1]}</Text>
      <Text style={st.say}>{w.i} <Text style={{ fontFamily: fonts.bold }}>{name}</Text>. {w.shoot} {touch('kinds', list(s.names.map((n) => c.many[n] ?? c.kind(n).toLowerCase())))} {w.inn} {touch('place', s.where)}. {w.speak} {touch('langs', list(s.a.langs.map((l) => c.langNames[l] ?? l)))}.{s.steps.includes('years') ? <> {w.sinceI} {touch('years', s.a.since)}.</> : null}</Text>
      <View style={st.both}>{([['face', s.faceUrl], ['work', s.workUrl]] as [Step, string][]).map(([k, url]) => <Pressable key={k} style={st.thumb} onPress={() => s.go(k)} accessibilityRole="button" accessibilityLabel={c.change}>{url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" /> : <Ionicons name="camera-outline" size={26} color={darkroom.white} />}</Pressable>)}</View>
    </>
  );
}

const st = StyleSheet.create({
  room: { flex: 1, backgroundColor: darkroom.black }, flex: { flex: 1 }, top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 8, gap: 8 }, round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: darkroom.glass }, gap: { width: 42, height: 42 },
  count: { flex: 1, textAlign: 'center', color: darkroom.white, fontFamily: fonts.semibold, fontSize: 14 }, out: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 21, backgroundColor: darkroom.glass }, outText: { color: darkroom.white, fontFamily: fonts.semibold, fontSize: 14 },
  scroll: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28, gap: 22 }, h: { color: darkroom.white, fontFamily: fonts.bold, fontSize: 32, lineHeight: 40 }, sub: { marginTop: 5, color: darkroom.soft, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 }, h3: { marginTop: 24, marginBottom: -8, color: darkroom.white, fontFamily: fonts.semibold, fontSize: 17 }, tip: { marginTop: 14, color: darkroom.white, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  hello: { color: darkroom.white, fontFamily: fonts.bold, fontSize: 18, lineHeight: 26 }, small: { color: darkroom.soft, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  asked: { marginBottom: 18, padding: 14, borderRadius: 14, backgroundColor: darkroom.note }, askedHead: { color: INK, fontFamily: fonts.bold, fontSize: 15 }, askedText: { marginVertical: 3, color: INK, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 }, askedSmall: { color: darkroom.noteInk, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 }, kind: { width: '31.6%', height: 128, borderRadius: 14, overflow: 'hidden', backgroundColor: darkroom.hold }, kindWide: { width: '48.8%', height: 146 }, kindOn: { borderWidth: 3, borderColor: darkroom.white }, under: { backgroundColor: darkroom.kindRed }, kindFoot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 34, paddingBottom: 9, alignItems: 'center' }, kindText: { color: darkroom.white, fontFamily: fonts.semibold, fontSize: 15 }, kindNo: { position: 'absolute', right: 6, top: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: darkroom.white }, kindNoText: { color: INK, fontFamily: fonts.bold, fontSize: 14 },
  chip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 24, borderWidth: 1.5, borderColor: darkroom.edge, backgroundColor: darkroom.glass }, chipBig: { minHeight: 56, paddingHorizontal: 22, borderRadius: 28 }, chipQuiet: { backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: darkroom.edgeMore }, chipOn: { backgroundColor: darkroom.white, borderColor: darkroom.white }, chipText: { color: darkroom.white, fontFamily: fonts.semibold, fontSize: 16 },
  write: { minHeight: 54, marginTop: 14, paddingHorizontal: 18, borderRadius: 15, borderWidth: 2, borderColor: darkroom.edgeMore, backgroundColor: darkroom.field, color: darkroom.white, fontFamily: fonts.medium, fontSize: 17 },
  pick: { height: 320, marginTop: 18, borderRadius: 20, overflow: 'hidden', backgroundColor: darkroom.well, alignItems: 'center', justifyContent: 'flex-end' }, finder: { position: 'absolute', top: '13%', bottom: '36%', left: '25%', right: '25%' }, corner: { position: 'absolute', width: 34, height: 34, borderColor: darkroom.pen }, shoot: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, marginBottom: 26, paddingHorizontal: 26, borderRadius: 26, backgroundColor: darkroom.go }, swap: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, margin: 12, paddingHorizontal: 16, borderRadius: 22, backgroundColor: darkroom.overPhoto },
  have: { marginTop: 16, color: darkroom.white, fontFamily: fonts.semibold, fontSize: 16 }, paper: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18, padding: 16, borderRadius: 18, backgroundColor: darkroom.white }, sheet: { width: 62, height: 80, gap: 7, padding: 10, borderRadius: 4, backgroundColor: darkroom.sheet, transform: [{ rotate: '-4deg' }] }, row: { height: 6, borderRadius: 3, backgroundColor: darkroom.sheetLine }, paperText: { flex: 1, color: INK, fontFamily: fonts.bold, fontSize: 18 },
  say: { marginTop: 18, color: darkroom.white, fontFamily: fonts.regular, fontSize: 23, lineHeight: 38 }, touch: { color: darkroom.penSoft, fontFamily: fonts.bold, textDecorationLine: 'underline' }, both: { flexDirection: 'row', gap: 12, marginTop: 20 }, thumb: { width: 104, height: 104, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: darkroom.glass },
  line: { paddingTop: 34 }, rope: { position: 'absolute', left: -20, right: -20, top: 26, height: 2, backgroundColor: darkroom.rope, transform: [{ rotate: '-1.5deg' }] },
  bad: { marginHorizontal: 16, marginBottom: 6, padding: 13, borderRadius: 14, backgroundColor: darkroom.wrong }, badText: { color: INK, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 }, foot: { paddingTop: 16, paddingHorizontal: 20 }, main: { minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 27, backgroundColor: darkroom.go }, plain: { backgroundColor: darkroom.glassMore }, mainText: { color: darkroom.white, fontFamily: fonts.bold, fontSize: 17 },
});
