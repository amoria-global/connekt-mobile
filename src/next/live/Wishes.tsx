/** The wishes of an event for whoever hosts it: what people wrote and filmed, the link that brings more, and the films made of the cards. What may be shown, hidden or made is decided where it always was. */
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { formatClock } from '@/features/wishes/composer';
import { sizeLabel, type ClipFormat, type ClipsState } from '@/features/wishes/clips';
import { useSay } from '@/features/wishes/Say';
import type { Wish } from '@/features/wishes/types';
import { named } from '../home/parts';
import { Btn, FIXED, Missing, Shape, T, useLook } from '../kit';
import { Block, Dots, Page, type Deed } from '../page';
import { Pen } from '../kit';
import { useAirWords } from './words';
import type { ReactNode } from 'react';

type Loaded = 'loading' | 'error' | 'ready';
const Grey = () => <View style={{ gap: 12 }}><Shape h={70} /><Shape h={70} /></View>;
const agreed = (w: Pick<Wish, 'consentAt'>, a: ReturnType<typeof useAirWords>) => (w.consentAt ? a.agreed : a.notAgreed);

/** Each wish on paper, with what may be done with it below. Those that wait for a yes come first. */
export function WishList({ state, wishes, busyId, onApprove, onHide, onRetry, onPlay, save }: { state: Loaded; wishes: Wish[]; busyId?: string | null; onApprove: (w: Wish) => void; onHide: (w: Wish) => void; onRetry: () => void; onPlay: (w: Wish) => void; save: (w: Wish) => ReactNode }) {
  const a = useAirWords(), say = useSay(), l = useLook(), waits = (w: Wish) => w.visibility === 'public' && w.status === 'pending', n = wishes.filter(waits).length, list = [...wishes].sort((x, y) => Number(waits(y)) - Number(waits(x)));
  if (state === 'loading') return <Grey />;
  if (state === 'error') return <Missing say={say(a.missing)} again={a.again} onAgain={onRetry} />;
  if (!list.length) return <View style={{ gap: 3 }}><T k="h3">{say(a.none)}</T><T c={l.soft}>{say(a.noneLine)}</T></View>;
  return (
    <View style={{ gap: 26 }}>
      {n > 0 && <T b c={l.wait}>{a.waiting(n)}</T>}
      {list.map((w) => {
        const film = w.type === 'video', who = named(w.authorName), words = w.message && w.message !== '[Video Wish]' ? w.message : '', still = w.visibility === 'private' ? a.only : w.status === 'approved' ? a.shown : w.status === 'hidden' ? a.hidden : a.wait, busy = busyId === w.id;
        return (
          <View key={w.id} style={{ gap: 10 }}>
            {w.cardUrl ? <Image source={{ uri: w.cardUrl }} style={{ width: '100%', aspectRatio: 1500 / 960, borderRadius: 4, backgroundColor: l.hollow }} contentFit="cover" accessibilityLabel={`${say(a.card(who))}: ${w.message}`} />
              : <View style={{ backgroundColor: FIXED.paper, borderRadius: 4, padding: 18, gap: 6, boxShadow: '0 10px 24px -14px rgba(0,0,0,0.55)' }}>{film && <T b c={FIXED.stamp}>{[say(a.video), w.durationSeconds ? formatClock(w.durationSeconds) : ''].filter(Boolean).join(', ')}</T>}{!!words && <T c={FIXED.paperInk} style={{ fontSize: 19, lineHeight: 26 }}>{words}</T>}<T b c={FIXED.paperSoft}>{who}</T></View>}
            <View style={{ gap: 2 }}>{!!w.cardUrl && <T b style={{ fontSize: 18 }}>{who}</T>}<T c={waits(w) ? l.wait : l.soft} b={waits(w)}>{still}</T>{film && <T testID="consent-state" c={l.soft}>{agreed(w, a)}</T>}{film && w.videoStatus === 'PROCESSING' && <T c={l.soft}>{a.making}</T>}</View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{w.visibility === 'public' && w.status !== 'approved' && <Btn title={a.show} small busy={busy} onPress={() => onApprove(w)} />}{film && <Btn title={a.watch} icon="play" tone="line" small onPress={() => onPlay(w)} />}{w.status !== 'hidden' && <Btn title={a.hide} tone="line" small busy={busy} onPress={() => onHide(w)} />}{film && !!w.videoUrl && save(w)}</View>
          </View>
        );
      })}
    </View>
  );
}

/** Videos people sent in the chat while the event was live. */
export function FilmList({ state, videos, onRetry, onPlay, save }: { state: Loaded; videos: Wish[]; onRetry: () => void; onPlay: (w: Wish) => void; save: (w: Wish) => ReactNode }) {
  const a = useAirWords(), l = useLook(), yes = videos.filter((v) => v.consentAt).length;
  return (
    <Block title={a.films}>
      {state === 'loading' ? <Grey /> : state === 'error' ? <Missing say={a.filmsBad} again={a.again} onAgain={onRetry} /> : !videos.length ? <T c={l.soft}>{a.noFilms}</T> : <>
        <T c={l.soft}>{a.filmsLine(yes, videos.length)}</T>
        {videos.map((w, i) => <View key={w.id} style={{ gap: 10, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: l.rule }}><View><T b style={{ fontSize: 18 }}>{named(w.authorName)}{w.durationSeconds ? `, ${formatClock(w.durationSeconds)}` : ''}</T><T testID="consent-state" c={l.soft}>{agreed(w, a)}</T></View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Btn title={a.watch} icon="play" tone="line" small onPress={() => onPlay(w)} />{save(w)}</View></View>)}</>}
    </Block>
  );
}

/** The link and the code, side by side. */
export function Invite({ code, onShare, onSave, saving, note }: { code: ReactNode; onShare: () => void; onSave: () => void; saving: boolean; note: 'kept' | 'denied' | 'bad' | null }) {
  const a = useAirWords(), say = useSay(), l = useLook();
  return (
    <Block title={a.invite}>
      <T c={l.soft}>{a.inviteLine}</T>
      <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}><View accessible accessibilityRole="image" accessibilityLabel={say(a.qrSay)} style={{ width: 124, height: 124, padding: 8, borderRadius: 4, backgroundColor: FIXED.paper }}>{code}</View><View style={{ flex: 1, gap: 10 }}><Btn title={a.share} tone="navy" small onPress={onShare} /><Btn title={a.qr} tone="line" small busy={saving} onPress={onSave} /></View></View>
      {note && <T accessibilityLiveRegion="polite" c={note === 'kept' ? l.good : l.soft}>{note === 'kept' ? a.qrDone : note === 'denied' ? a.qrNo : a.qrBad}</T>}
    </Block>
  );
}

/** Two films of the cards, each wide for a screen and tall for a phone. */
export function Clips({ state, lost, again, busy, waiting, note, make, save, share, shuffle }: { state: ClipsState | null; lost: boolean; again: () => void; busy: string | null; waiting: boolean; note: string | null; make: (c: number, f: ClipFormat) => void; save: (c: number, f: ClipFormat) => void; share: (c: number, f: ClipFormat) => void; shuffle: () => void }) {
  const a = useAirWords(), say = useSay(), l = useLook(), ready = state?.available && state.cardWishes > 0;
  return (
    <Block title={a.clips}>
      <T c={l.soft}>{say(a.clipsLine)}</T>
      {!state ? lost ? <Missing say={a.clipsBad} again={a.again} onAgain={again} /> : <Grey /> : !state.available ? <T>{a.off}</T> : !state.cardWishes ? <T>{a.noCards}</T> : state.clips.map((c) => (
        <View key={c.clip} style={{ paddingTop: 10 }}><T k="h3">{a.clip(c.clip)}</T><T c={l.soft}>{a.clipLine(state.clipSeconds, c.cardsShown)}</T>
          {(['landscape', 'portrait'] as const).map((f) => {
            const s = c.formats[f], name = f === 'landscape' ? a.wide : a.tall, mine = busy === `${c.clip}-${f}`, off = busy !== null, done = s.status === 'READY', full = `${a.clip(c.clip)}, ${name}`;
            return <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: l.rule, marginTop: f === 'landscape' ? 8 : 0 }}>
              <View style={{ width: 46, alignItems: 'center' }}><View style={{ width: f === 'landscape' ? 44 : 25, height: f === 'landscape' ? 25 : 44, borderRadius: 3, borderWidth: 2, borderColor: done ? l.pinkInk : l.mute, backgroundColor: done ? l.hollow : undefined }} /></View>
              <View style={{ flex: 1 }}><T b>{name}</T><T c={s.status === 'FAILED' ? l.red : l.soft}>{s.status === 'RENDERING' ? a.busy : s.status === 'FAILED' ? a.failed : [f === 'landscape' ? a.wideLine : a.tallLine, done && sizeLabel(s.bytes)].filter(Boolean).join(', ')}</T></View>
              {done ? <><Btn title={a.give} tone="navy" small busy={busy === `${c.clip}-${f}-share`} onPress={off ? undefined : () => share(c.clip, f)} /><Dots name={full} deeds={[{ word: a.get, icon: 'download-outline', off, go: () => save(c.clip, f) } as Deed]} /></> : s.status !== 'RENDERING' && <Btn title={s.status === 'FAILED' ? a.again : a.make} tone="line" small busy={mine} onPress={off ? undefined : () => make(c.clip, f)} />}
            </View>;
          })}
        </View>))}
      {ready && state.clips.some((c) => c.created) && <Btn title={a.shuffle} icon="shuffle-outline" tone="text" small onPress={busy || waiting ? undefined : shuffle} />}
      {ready && state.cardWishes < 8 && <T c={l.soft}>{a.few}</T>}
      {!!note && <T accessibilityLiveRegion="polite">{note}</T>}
    </Block>
  );
}

export default function Wishes({ name, again, children }: { name: string; again: () => void; children: ReactNode }) {
  const a = useAirWords(), say = useSay(), l = useLook(), other = say('Wishes') !== 'Wishes';
  return <Page onRefresh={again}><Stack.Screen options={{ title: '' }} /><View style={{ gap: 6, paddingTop: 8, paddingBottom: 24 }}><Pen text={other ? `{${say('Wishes')}}` : a.title} /><T b>{named(name)}</T><T c={l.soft}>{say(a.line)}</T></View>{children}</Page>;
}
