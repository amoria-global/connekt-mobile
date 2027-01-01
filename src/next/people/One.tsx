/** Somebody to trust with the day: their face, their work, what it costs, when they are free, and what others say about them. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookmarkPhotographer, getBookedDates, getPhotographer, listBookmarkedPhotographers, reportPhotographer, unbookmarkPhotographer, type BookedDate } from '@/features/photographers/api';
import { portfolioImages, profileFacts } from '@/features/photographers/profileFacts';
import { dayKey } from '@/features/photographer/schedule';
import { useModeration } from '@/features/moderation/useModeration';
import { listPhotographerReviews } from '@/features/reviews/api';
import { useAsync } from '@/hooks/useAsync';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import Calendar from '../Calendar';
import Book, { type From } from '../deal/Book';
import { freeSaturdays, real } from '../deal/draft';
import { metalIn, Pack } from '../deal/Pack';
import { named, useGo } from '../home/parts';
import { Ask, Btn, Field, feel, FIXED, Ink, Missing, Pen, Print, Round, Shape, Sheet, T, useLook } from '../kit';
import { Dots, Page } from '../page';
import { Viewer } from '../photos/Viewer';
import { dayOf } from '../things';
import { useBookingWords } from '../words/booking';
import { useFindWords } from '../words/find';
import { useWhoWords } from '../words/who';
import { localeOf } from '../locale';

const REASONS = ['Inappropriate content', 'No-show', 'Poor communication', 'Quality issues', 'Misleading profile', 'Other'];
const link = (id: string) => `https://www.connekyt.com/user/photographers/view-profile?id=${encodeURIComponent(id)}`;

export default function One({ id, organizer }: { id: string; organizer: boolean }) {
  const w = useWhoWords(), c = useFindWords(), b = useBookingWords(false), l = useLook(), go = useGo(), router = useRouter(), safe = useSafeAreaInsets(), { tr } = useSharedT(), { width: W } = useWindowDimensions(), language = useLanguage((s) => s.language);
  const asked = useAsync(useCallback(() => getPhotographer(id), [id])), said = useAsync(useCallback(() => listPhotographerReviews(id), [id])), p = asked.data;
  const [kept, setKept] = useState(false), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { let here = true; listBookmarkedPhotographers().then((r) => { if (here) setKept(r.some((x) => x.id === id)); }).catch(() => {}); return () => { here = false; }; }, [id]);
  const keep = async () => { if (busy) return; const was = kept; setBusy(true); setKept(!was); setNote(null); try { await (was ? unbookmarkPhotographer(id) : bookmarkPhotographer(id)); } catch { setKept(was); setNote(w.keepFail); } finally { setBusy(false); } };

  // The days somebody has already. They change when anybody books, so they are asked again whenever the page comes back.
  const [month, setMonth] = useState(() => dayKey(new Date()).slice(0, 7)), [days, setDays] = useState<BookedDate[]>([]), [round, setRound] = useState(0), [today] = useState(() => dayKey(new Date()));
  useFocusEffect(useCallback(() => setRound((n) => n + 1), []));
  useEffect(() => {
    let here = true;
    const [y, m] = month.split('-').map(Number), far = new Date(y, m + 2, 0);
    getBookedDates(id, today, dayKey(far), { includePartial: true }).then((r) => { if (here) setDays(r); }).catch(() => {});
    return () => { here = false; };
  }, [id, month, round, today]);
  const full = useMemo(() => new Set(days.filter((d) => d.isFullDay !== false).map((d) => (d.date ?? d.eventDate ?? '').slice(0, 10))), [days]), some = useMemo(() => new Map(days.filter((d) => d.isFullDay === false).map((d) => [(d.date ?? d.eventDate ?? '').slice(0, 10), 1])), [days]);

  const [from, setFrom] = useState<From | null>(null), [seen, setSeen] = useState(-1), [all, setAll] = useState(false), [blocking, setBlocking] = useState(false), [reporting, setReporting] = useState(false);
  const blocked = useModeration((s) => s.blockedIds.has(id)), block = useModeration((s) => s.block), unblock = useModeration((s) => s.unblock), loadBlocks = useModeration((s) => s.load);
  useEffect(() => { void loadBlocks(); }, [loadBlocks]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/(app)/photographers' as never)), top = { paddingTop: safe.top + 4 };
  if (!p) return (
    <Page style={top}><Stack.Screen options={{ headerShown: false }} />
      <View style={{ marginLeft: -10 }}><Round icon="chevron-back" label={b.back} onPress={back} /></View>
      {asked.error ? <Missing say={w.missing} again={w.retry} onAgain={() => void asked.refresh()} /> : <View style={{ gap: 18, paddingTop: 10 }}><Shape h={W * 0.66} w={W * 0.56} r={4} /><Shape h={40} w="70%" /><Shape h={20} w="50%" /><Shape h={260} /></View>}
    </Page>
  );

  const name = named(p.name), facts = profileFacts(p), work = portfolioImages(p), face = p.avatar ?? p.coverImage ?? work[0], second = work.find((x) => x !== face), A = W * 0.58;
  const kinds = (p.specialties ?? []).map((k) => (c.kindName(k) !== k ? c.kindName(k) : tr(k))).join(', '), packs = [...p.packages].sort((x, y) => (x.price ?? 0) - (y.price ?? 0)), low = packs.find((x) => x.price), saturday = freeSaturdays(full, 1)[0], reviews = (said.data ?? []).filter((r) => r.comment || r.rating);
  // A name is written by hand as large as it fits on one line; a long one is set in type.
  const pen = Math.min(38, (W - 84) / (name.length * 0.66)), talk = () => go(`/conversation/${id}?name=${encodeURIComponent(p.name)}`), stars = (r: string) => (language === 'en' ? r : r.replace('.', ','));
  const shoot = (x: string, i: number) => <Pressable key={x} accessibilityRole="imagebutton" accessibilityLabel={c.works(name) + `, ${i + 1}`} onPress={() => { feel(); setSeen(i); }}><Image source={{ uri: x }} style={{ width: W * 0.62, height: W * 0.78, borderRadius: 4, backgroundColor: l.hollow }} contentFit="cover" contentPosition="top" transition={200} /></Pressable>;
  const fact = (icon: 'location-outline' | 'star' | 'camera-outline', text: string) => <View key={text} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name={icon} size={17} color={icon === 'star' ? l.wait : l.soft} /><T c={l.soft}>{text}</T></View>;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Page pad={false} style={top} onRefresh={async () => { await Promise.all([asked.refresh(), said.refresh()]); setRound((n) => n + 1); }}
        foot={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ flex: 1 }}><T k="h3" accessibilityRole="none">{low ? w.from(real(low.price!, low.currency)) : w.ask}</T>{!!saturday && <T k="fine" b c={l.good}>{c.free(dayOf(saturday).toLocaleDateString(localeOf(language), { day: 'numeric', month: 'long' }))}</T>}</View><Btn title={w.book} onPress={() => setFrom({})} style={{ minWidth: 118 }} /></View>}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10 }}>
          <Round icon="chevron-back" label={b.back} onPress={back} />
          <View style={{ flexDirection: 'row' }}><Round icon="chatbubble-outline" label={w.write} onPress={talk} /><Round icon={kept ? 'heart' : 'heart-outline'} label={kept ? c.unkeep(name) : c.keep(name)} onPress={() => void keep()} />
            <Dots name={w.deeds(name)} deeds={[{ word: w.share, icon: 'share-social-outline', go: () => { Share.share({ message: `${w.shareText(name)}\n${link(id)}` }).catch(() => {}); } }, { word: w.report, icon: 'flag-outline', go: () => setReporting(true) }, { word: blocked ? w.unblock : w.block, icon: 'ban-outline', bad: !blocked, go: () => { if (blocked) void unblock(id).catch(() => setNote(w.failed)); else setBlocking(true); } }]} /></View>
        </View>
        {note && <T accessibilityRole="alert" c={l.red} style={{ paddingHorizontal: 20 }}>{note}</T>}
        {face ? <View style={{ height: A * 1.25, marginTop: 2 }}><Print src={face} w={A} h={A * 1.06} turn={-4} edge={9} style={{ position: 'absolute', left: 20, top: 6 }} />{second && <Print src={second} w={W * 0.36} h={W * 0.4} turn={5} style={{ position: 'absolute', right: 18, top: A * 0.5 }} />}</View> : <View style={{ height: 14 }} />}
        <View style={{ paddingHorizontal: 20, gap: 5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginBottom: 4 }}><View accessible accessibilityRole="header" accessibilityLabel={name} style={{ flexShrink: 1 }}>{pen >= 25 ? <Ink word={name} size={pen} plain={l.ink} /> : <T part k="h1">{name}</T>}</View>{p.isVerified && <Ionicons name="checkmark-circle" size={22} color={l.navy} accessibilityLabel={c.verified} />}</View>
          {!!kinds && <T b>{kinds}</T>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4 }}>{!!p.location && fact('location-outline', named(p.location))}{facts.rating ? fact('star', w.stars(facts.rating, facts.reviews)) : null}{facts.shoots ? fact('camera-outline', c.jobs(facts.shoots)) : null}</View>
        </View>

        {work.length > 0 && <><View style={{ paddingHorizontal: 20, paddingTop: 30, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Pen text={w.work} k="h2" />{work.length > 2 && <Btn title={w.all(work.length)} tone="text" small onPress={() => setSeen(0)} />}</View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={W * 0.62 + 10} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>{work.slice(0, 12).map(shoot)}</ScrollView></>}

        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ paddingTop: 32, gap: 14 }}><View style={{ gap: 4 }}><Pen text={w.packs} k="h2" /><T c={l.soft}>{packs.length ? w.today : w.packsNone}</T></View>{packs.map((x, i) => <Pack key={x.id} p={x} metal={metalIn(x.name, i, packs.length)} c={b} button onPress={() => { feel(); setFrom({ packageId: x.id }); }} />)}{!packs.length && <Btn title={w.write} tone="navy" onPress={talk} />}</View>
          <View style={{ paddingTop: 32, gap: 14 }}><View style={{ gap: 4 }}><Pen text={w.when} k="h2" /><T c={l.soft}>{w.whenLine}</T></View><Calendar one marks={some} value={null} from={today} taken={full} onMonth={setMonth} onChange={(d) => { if (d) setFrom({ day: d }); }} />{some.size > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: FIXED.live }} /><T k="fine">{w.some}</T></View>}</View>
          {!!p.bio && <View style={{ paddingTop: 32, gap: 10 }}><Pen text={w.about} k="h2" /><T style={{ fontSize: 18, lineHeight: 26 }}>{p.bio}</T></View>}
          <View style={{ paddingTop: 32, gap: 18 }}>
            <Pen text={w.said} k="h2" />
            {reviews.slice(0, all ? undefined : 3).map((r, i) => (
              <View key={r.id} accessible style={{ gap: 6, paddingTop: i ? 18 : 0, borderTopWidth: i ? 1 : 0, borderColor: l.rule }}>
                {!!r.comment && <T k={i ? 'body' : 'h3'} accessibilityRole="none" style={i ? { fontSize: 18, lineHeight: 25 } : undefined}>{r.comment}</T>}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T c={l.soft}>{[named(r.reviewerName ?? tr('Client')), r.createdAt && dayOf(r.createdAt).toLocaleDateString(localeOf(language), { month: 'long', year: 'numeric' })].filter(Boolean).join(', ')}</T>{r.rating > 0 && <View accessibilityLabel={`${r.rating} / 5`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name="star" size={15} color={l.wait} /><T b>{stars(String(r.rating))}</T></View>}</View>
              </View>))}
            {!reviews.length && <T c={l.soft}>{w.saidNone}</T>}
            {!all && reviews.length > 3 && <Btn title={w.more} tone="line" onPress={() => setAll(true)} />}
          </View>
        </View>
      </Page>

      <Viewer photos={work.map((url, i) => ({ id: String(i), url }))} index={seen} onIndexChange={setSeen} onClose={() => setSeen(-1)} />
      <Book open={!!from} from={from ?? undefined} who={{ id, name: p.name, face, packages: p.packages }} organizer={organizer} onClose={() => { setFrom(null); setRound((n) => n + 1); }} />
      <Ask open={blocking} title={w.blockAsk(name)} line={w.blockLine} yes={w.block} no={w.no} onYes={() => { setBlocking(false); void block(id).catch(() => setNote(w.failed)); }} onClose={() => setBlocking(false)} />
      <Report id={id} open={reporting} onClose={() => setReporting(false)} />
    </View>
  );
}

function Report({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const w = useWhoWords(), l = useLook(), [why, setWhy] = useState(''), [text, setText] = useState(''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState(false), [done, setDone] = useState(false);
  const shut = () => { onClose(); setDone(false); setWrong(false); }, send = async () => { if (!why) return; setBusy(true); setWrong(false); try { await reportPhotographer(id, why, text); setDone(true); setText(''); setWhy(''); } catch { setWrong(true); } finally { setBusy(false); } };
  return (
    <Sheet open={open} onClose={shut} title={w.reportTitle} closeLabel={w.close} fit>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 14 }}>
        {done ? <><T accessibilityRole="alert">{w.reportDone}</T><Btn title={w.close} tone="navy" wide onPress={shut} /></> : <><T c={l.soft}>{w.reportLine}</T>
          <View accessibilityRole="radiogroup">{REASONS.map((r, i) => <Pressable key={r} accessibilityRole="radio" accessibilityState={{ checked: why === r }} onPress={() => { feel(); setWhy(r); }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: l.rule }}><Ionicons name={why === r ? 'radio-button-on' : 'radio-button-off'} size={22} color={why === r ? l.pinkInk : l.mute} /><T b={why === r} style={{ flexShrink: 1, fontSize: 18 }}>{w.reasons[r]}</T></Pressable>)}</View>
          <Field label="" hint={w.reportHint} value={text} onChange={setText} multiline maxLength={1000} />{wrong && <T accessibilityRole="alert" c={l.red}>{w.failed}</T>}<Btn title={w.reportGo} wide tone={why ? 'pink' : 'line'} busy={busy} onPress={() => void send()} /></>}
      </ScrollView>
    </Sheet>
  );
}
