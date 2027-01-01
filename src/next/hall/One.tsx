/** One event as a guest sees it: its picture on the wall, the clock that runs to it, and the one thing to do. What may be bought, watched or opened is decided in (public)/event/[id].tsx. */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { calendarUrl, eventWhen } from '@/features/events/eventWhen';
import { hostRows } from '@/features/events/hostRows';
import type { PublicEvent } from '@/features/events/types';
import { HELP_HREF } from '@/components/help/GlobalHelpButton';
import { useSharedT } from '@/i18n/sharedStrings';
import { named, useGo } from '../home/parts';
import { Btn, feel, Field, FIXED, Round, Shape, Sheet, T, Ticket, useLook } from '../kit';
import { Block, Red, useWhen } from '../page';
import { useHallWords } from '../words/hall';
import { useSeatWords } from '../words/seat';

/** What is left until it begins, each part over its name. */
export function Until({ at, onZero, dark = true }: { at: number; onZero?: () => void; dark?: boolean }) {
  const w = useHallWords(), l = useLook(), [now, setNow] = useState(() => Date.now()), left = Math.max(0, Math.floor((at - now) / 1000)), over = left === 0;
  useEffect(() => { if (over) { onZero?.(); return; } const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  if (over) return null;
  const parts = ([['d', Math.floor(left / 86400)], ['h', Math.floor(left / 3600) % 24], ['m', Math.floor(left / 60) % 60], ['s', left % 60]] as const).filter(([k, n]) => k !== 'd' || n > 0), c = dark ? FIXED.white : l.ink;
  return <View accessible accessibilityRole="timer" accessibilityLabel={`${w.startsIn} ${parts.slice(0, -1).map(([k, n]) => `${n} ${w.units[k][n === 1 ? 0 : 1]}`).join(' ')}`} style={{ flexDirection: 'row', gap: 20 }}>{parts.map(([k, n]) => <View key={k}><T b c={c} style={{ fontSize: 34, lineHeight: 38, fontVariant: ['tabular-nums'] }}>{String(n).padStart(2, '0')}</T><T c={dark ? FIXED.onDark : l.soft}>{w.units[k][n === 1 ? 0 : 1]}</T></View>)}</View>;
}

export type Way = { say: string; go: () => void; hot?: boolean; busy?: boolean; quiet?: boolean } | { done: string } | null;
export type HallView = {
  e: PublicEvent; about: string; tags: string[]; starts: number | null; state: 'LIVE' | 'UPCOMING' | 'ENDED' | 'CANCELLED'; cost: string; paid: boolean; seat: boolean; mayClaim: boolean; way: Way; short: boolean;
  back: () => void; share: () => void; kept: boolean; keep: () => void; reminder: { may: boolean; on: boolean; busy: boolean; press: () => void }; again: () => void; give: () => void;
  wish: { hero: string; go: () => void; table: ReactNode; at: (y: number) => void } | null; scroller: RefObject<ScrollView | null>; note: string | null;
  claim: { open: boolean; set: (on: boolean) => void; name: string; setName: (v: string) => void; mail: string; setMail: (v: string) => void; busy: boolean; bad: string | null; go: () => void };
  group: { code: string; set: (v: string) => void; busy: boolean; bad: string; go: () => void }; ask: { open: boolean; shut: () => void; mail: string; setMail: (v: string) => void; busy: boolean; bad: string | null; go: () => void };
};

export function HallWait({ lost, again, back }: { lost: false | 'not-found' | 'offline'; again: () => void; back: () => void }) {
  const l = useLook(), safe = useSafeAreaInsets(), c = useSeatWords(), { height } = useWindowDimensions();
  return <View style={{ flex: 1, backgroundColor: l.page }}><View style={{ position: 'absolute', zIndex: 2, left: 14, top: safe.top + 10 }}><Round icon="arrow-back" label={c.back} onPress={back} /></View>{lost ? <View style={{ paddingHorizontal: 20, paddingTop: safe.top + 90 }}><><T k="h2">{c.miss[lost][0]}</T><T style={{ paddingTop: 8, paddingBottom: 22 }}>{c.miss[lost][1]}</T><Btn title={lost === 'offline' ? c.retry : c.back} onPress={lost === 'offline' ? again : back} /></></View> : <View style={{ gap: 18 }}><Shape h={height * 0.6} r={0} /><View style={{ paddingHorizontal: 20, gap: 14 }}><Shape h={30} w="70%" /><Shape h={90} /></View></View>}</View>;
}

export default function HallOne({ s }: { s: HallView }) {
  const { e, state } = s, w = useHallWords(), c = useSeatWords(), l = useLook(), safe = useSafeAreaInsets(), { height } = useWindowDimensions(), when = useWhen(), go = useGo(), { tr } = useSharedT(), [all, setAll] = useState(false), [full, setFull] = useState(!s.short), [coding, setCoding] = useState(false), at = useRef([0, 0]);
  const name = named(e.title), day = when(e.eventDate, undefined, true), hours = [e.startTime, e.endTime].map((x) => (x ?? '').slice(0, 5)).filter(Boolean).join(' - '), hosts = hostRows(e), agenda = state === 'UPCOMING' ? calendarUrl({ ...e, title: e.title, location: e.location }) : null, kind = e.eventCategory?.name;
  const words = [...new Set([kind ? tr(kind) : '', ...s.tags].filter(Boolean))], over = state === 'ENDED' || state === 'CANCELLED', open = full || over;
  const main = s.way && 'say' in s.way ? s.way : null;
  const button = main && (main.hot ? <Red title={main.say} onPress={main.go} /> : <Btn title={main.say} tone={main.quiet ? 'line' : 'pink'} busy={main.busy} onPress={main.go} />);
  const link = (word: string, f: () => void) => <Btn title={word} tone="text" small onPress={f} style={{ alignSelf: 'flex-start' }} />;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <StatusBar style="light" />
      <ScrollView ref={s.scroller} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: safe.bottom + 130 }}>
        <View style={{ minHeight: Math.max(460, height * 0.66), justifyContent: 'flex-end', backgroundColor: FIXED.steel[2] }}>
          {!!e.eventPhoto && <Image source={{ uri: e.eventPhoto }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentFit="cover" contentPosition="top" transition={220} />}
          <LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.shade, FIXED.deep]} locations={[0, 0.24, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ position: 'absolute', top: safe.top + 10, left: 14, right: 14, flexDirection: 'row', gap: 8 }}><Round dark icon="arrow-back" label={c.back} onPress={s.back} /><View style={{ flex: 1 }} /><Round dark icon="help-circle-outline" label={tr('Help')} onPress={() => go(HELP_HREF)} />{s.reminder.may && <Round dark icon={s.reminder.on ? 'notifications' : 'notifications-outline'} label={s.reminder.on ? w.reminded : w.remind} onPress={s.reminder.busy ? undefined : s.reminder.press} />}<Round dark icon="share-outline" label={c.share} onPress={s.share} /><Round dark icon={s.kept ? 'bookmark' : 'bookmark-outline'} label={s.kept ? w.unkeep(name) : w.keep(name)} onPress={s.keep} /></View>
          <View style={{ padding: 20, paddingTop: 120, gap: 10 }}>
            {state === 'LIVE' ? <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 4, borderRadius: 3, backgroundColor: FIXED.live }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: FIXED.white }} /><T b c={FIXED.white}>{w.state.LIVE}</T></View> : over && <T b c={FIXED.white}>{w.state[state]}</T>}
            <T k="h1" c={FIXED.white} accessibilityRole="header" numberOfLines={4}>{name}</T>
            <T c={FIXED.onDark} style={{ fontSize: 18, lineHeight: 24 }}>{[day || w.dateOpen, state === 'UPCOMING' && hours.slice(0, 5), named(e.location)].filter(Boolean).join(', ')}</T>
            {s.starts != null && state === 'UPCOMING' && <Until at={s.starts} onZero={s.again} />}
            {!!s.wish && <Btn title={s.wish.hero} tone="glass" icon="create-outline" onPress={s.wish.go} style={{ alignSelf: 'flex-start', marginTop: 4 }} />}
          </View>
        </View>

        <View style={{ paddingHorizontal: 20 }} onLayout={(x) => { at.current[0] = x.nativeEvent.layout.y; s.wish?.at(at.current[0] + at.current[1]); }}>
          {state === 'ENDED' && <View style={{ paddingTop: 24, gap: 6 }}><T k="h3">{c.ended}</T><T>{c.endedLine}</T></View>}
          {state === 'CANCELLED' && <View style={{ paddingTop: 24, gap: 6 }}><T k="h3" c={l.red}>{c.cancelled}</T><T>{c.cancelledLine}</T></View>}
          {!!s.wish && <View style={{ paddingTop: 30 }} onLayout={(x) => { at.current[1] = x.nativeEvent.layout.y; s.wish?.at(at.current[0] + at.current[1]); }}>{s.wish.table}</View>}
          {!open && <Btn title={c.more} tone="line" wide style={{ marginTop: 26 }} onPress={() => setFull(true)} />}

          {!over && (open || s.paid) && <View style={{ paddingTop: 32, gap: 8 }}>
            <Ticket><View style={{ gap: 3, padding: 18, flex: 1 }}><T c={l.soft}>{s.seat ? c.yours : s.paid ? c.price : c.entry}</T><T b numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 36, lineHeight: 42 }}>{s.cost}</T><T>{s.seat ? c.seatedLine : s.paid ? c.pay : e.hasInviteCode ? c.freeCode : c.freeLine}</T></View></Ticket>
            {s.mayClaim && link(c.had, () => s.claim.set(true))}{s.mayClaim && state === 'LIVE' && link(c.hasCode, () => setCoding(true))}
          </View>}

          {open && <View style={{ paddingTop: 24 }}>
            <Fact name={c.when}><T b style={{ fontSize: 18 }}>{day || c.noDate}</T>{!!hours && <T c={l.soft}>{hours}, {c.kigali}</T>}{!!eventWhen(e).time && !!agenda && link(c.calendar, () => { Linking.openURL(agenda).catch(() => {}); })}</Fact>
            <Fact name={c.where}><T b style={{ fontSize: 18 }}>{named(e.location) || c.online}</T>{!!e.maxGuests && <T c={l.soft}>{c.guests(e.maxGuests.toLocaleString('en-US'))}</T>}{!!e.location && link(c.map, () => { Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.location!)}`).catch(() => {}); })}</Fact>
            {hosts.length > 0 && <Fact name={c.host}><View style={{ gap: 14 }}>{hosts.map((h) => <Pressable key={h.key} disabled={!h.photographerId} accessibilityRole={h.photographerId ? 'button' : undefined} accessibilityLabel={[named(h.name), h.roles.map((r) => c.roles[r]).join(', '), h.photographerId && c.work].filter(Boolean).join(', ')} onPress={() => { feel(); go(`/photographer/${h.photographerId}`); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, opacity: pressed ? 0.6 : 1 })}><View style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', backgroundColor: l.hollow, alignItems: 'center', justifyContent: 'center' }}>{h.image ? <Image source={{ uri: h.image }} style={{ width: 46, height: 46 }} contentFit="cover" /> : <T b c={l.navy}>{h.name.charAt(0).toUpperCase()}</T>}</View><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{named(h.name)}</T><T c={l.soft}>{h.roles.map((r) => c.roles[r]).join(', ')}</T></View>{!!h.photographerId && <Ionicons name="chevron-forward" size={20} color={l.soft} />}</Pressable>)}</View></Fact>}
          </View>}
          {open && (!!s.about || words.length > 0) && <Block title={state === 'ENDED' ? c.aboutPast : c.about}>{!!s.about && <T numberOfLines={all ? undefined : 6} style={{ fontSize: 18, lineHeight: 27 }}>{s.about}</T>}{s.about.length > 280 && link(all ? c.less : c.more, () => setAll(!all))}{words.length > 0 && <T c={l.soft}>{words.join(', ')}</T>}</Block>}
          {state !== 'CANCELLED' && <Btn title={over ? c.giveAfter : c.give} icon="heart-outline" tone="text" onPress={s.give} style={{ alignSelf: 'flex-start', marginTop: 26 }} />}
        </View>
      </ScrollView>

      {!!s.way && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 12, paddingBottom: safe.bottom + 12, backgroundColor: l.page, borderTopWidth: 1, borderColor: l.rule }}>
        <View style={{ flex: 1 }}>{'done' in s.way ? <T b c={l.good}>{s.way.done}</T> : <><T b numberOfLines={1} style={{ fontSize: 18 }}>{state === 'ENDED' ? c.ended : state === 'CANCELLED' ? c.cancelled : s.cost}</T>{!over && <T c={l.soft} numberOfLines={1}>{s.paid ? c.price : c.entry}</T>}</>}</View>{button}
      </View>}
      {!!s.note && <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 20, right: 20, bottom: safe.bottom + 92, padding: 16, borderRadius: 10, backgroundColor: FIXED.paper, boxShadow: '0 14px 34px -12px rgba(0,0,0,0.6)' }}><T b c={FIXED.paperInk}>{s.note}</T></View>}

      <Sheet open={s.claim.open} onClose={() => s.claim.set(false)} title={c.paid.title} closeLabel={c.close} fit><View style={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 20, gap: 16 }}><T c={l.soft}>{c.paid.line}</T><Field label={c.paid.name} value={s.claim.name} onChange={s.claim.setName} autoCapitalize="words" autoComplete="name" /><Field label={c.paid.mail} value={s.claim.mail} onChange={s.claim.setMail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" wrong={s.claim.bad ?? undefined} /><Btn title={c.paid.go} wide busy={s.claim.busy} onPress={s.claim.go} /></View></Sheet>
      <Sheet open={coding} onClose={() => setCoding(false)} title={c.codeW.title} closeLabel={c.close} fit><View style={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 20, gap: 16 }}><T c={l.soft}>{c.codeW.line}</T><Field label={c.codeW.label} value={s.group.code} onChange={s.group.set} autoCapitalize="none" autoCorrect={false} wrong={s.group.bad || undefined} onSubmitEditing={s.group.go} /><Btn title={c.codeW.go} wide busy={s.group.busy} onPress={s.group.code.trim() ? s.group.go : undefined} /></View></Sheet>
      <Sheet open={s.ask.open} onClose={s.ask.shut} title={w.ask.title} closeLabel={w.ask.close} fit><View style={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 20, gap: 16 }}><T c={l.soft}>{w.ask.line(name)}</T><Field label={w.ask.email} value={s.ask.mail} onChange={s.ask.setMail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" wrong={s.ask.bad ?? undefined} /><Btn title={s.ask.busy ? w.ask.busy : w.ask.go} wide busy={s.ask.busy} onPress={s.ask.go} /></View></Sheet>
    </View>
  );
}
const Fact = ({ name, children }: { name: string; children: ReactNode }) => { const l = useLook(); return <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 16, borderTopWidth: 1, borderColor: l.rule }}><T c={l.soft} style={{ width: 82 }}>{name}</T><View style={{ flex: 1, gap: 2 }}>{children}</View></View>; };
