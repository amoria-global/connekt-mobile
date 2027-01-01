/** Streams: the last one large, as on a screen, the others below. What people wrote and filmed for you opens from the bottom. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import type { Stream, StreamHistory, StreamVideo } from '@/features/streams/api';
import type { StreamFilter } from '@/features/streams/streamsModel';
import { useSharedT } from '@/i18n/sharedStrings';
import { Chip } from '../bridge';
import { named } from '../home/parts';
import { Ask, Btn, Choice, feel, Field, FIXED, Missing, Nothing, Pen, Shape, Sheet, T, useLook } from '../kit';
import { Dots, Page, Red, useWhen } from '../page';
import { useLiveWords } from '../words/live';
import { Chips } from '../events/parts';
import { useAirWords } from './words';

type Row = { stream: Stream; messages?: number; videos?: number; fresh: number };
export type PastView = {
  rows: Row[] | null; total: number; loading: boolean; bad: boolean; old: boolean; again: () => Promise<unknown> | void; q: string; setQ: (v: string) => void; kinds: string[]; kind: string; setKind: (k: string) => void; phase: StreamFilter; setPhase: (p: StreamFilter) => void; phases: Record<StreamFilter, number> | null; narrowed: boolean; reset: () => void;
  open: (s: Stream) => void; manage?: (s: Stream) => void; drop: (s: Stream) => Promise<void>; show: (kind: 'chats' | 'videos', s: Stream) => void;
  sheet: { kind: 'chats' | 'videos'; stream: Stream; history?: StreamHistory; loading: boolean; bad: boolean; again: () => void } | null; shut: () => void; seen: ReadonlySet<string>; see: (id: string) => void;
};

const Face = ({ src, name }: { src?: string; name: string }) => { const l = useLook(); return <View style={{ width: 42, height: 42, borderRadius: 21, overflow: 'hidden', backgroundColor: l.hollow, alignItems: 'center', justifyContent: 'center' }}>{src ? <Image source={{ uri: src }} style={{ width: 42, height: 42 }} contentFit="cover" /> : <T b c={l.navy}>{name.replace(/^@/, '').charAt(0).toUpperCase()}</T>}</View>; };

function Player({ film }: { film: StreamVideo }) {
  const player = useVideoPlayer({ uri: film.videoUrl }, (p) => { p.loop = false; p.play(); });
  return <View style={{ aspectRatio: 16 / 9, borderRadius: 10, overflow: 'hidden', backgroundColor: FIXED.film }}><VideoView player={player} style={{ flex: 1 }} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} /></View>;
}

export default function Past({ s }: { s: PastView }) {
  const w = useLiveWords(), p = w.past, a = useAirWords(), l = useLook(), when = useWhen(), { tr } = useSharedT(), [ask, setAsk] = useState<Stream | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState(false), [on, setOn] = useState<string | null>(null);
  const drop = async () => { if (!ask) return; setBusy(true); setBad(false); try { await s.drop(ask); setAsk(null); } catch { setAsk(null); setBad(true); } finally { setBusy(false); } };
  const screen = ({ stream: x, messages, videos, fresh }: Row, big: boolean) => {
    const name = named(x.title), live = x.phase === 'live';
    return (
      <View key={`${x.id}-${x.streamId ?? ''}`} style={{ gap: 12, paddingTop: big ? 20 : 26 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={[`${a.open}: ${name}`, live && a.phases.live, fresh > 0 && p.fresh(fresh)].filter(Boolean).join(', ')} onPress={() => { feel(); s.open(x); }} style={({ pressed }) => ({ aspectRatio: big ? 16 / 10 : 16 / 7, borderRadius: 12, overflow: 'hidden', backgroundColor: FIXED.steel[2], opacity: pressed ? 0.85 : 1 })}>
          {!!x.thumbnail && <Image source={{ uri: x.thumbnail }} style={{ flex: 1 }} contentFit="cover" contentPosition="top" transition={160} />}
          <View style={{ position: 'absolute', left: 12, top: 12, flexDirection: 'row', gap: 8 }}>{live && <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 3, backgroundColor: FIXED.live }}><T b k="fine" c={FIXED.white}>{a.phases.live}</T></View>}{fresh > 0 && <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 3, backgroundColor: FIXED.paper }}><T b k="fine" c={FIXED.stamp}>{p.fresh(fresh)}</T></View>}</View>
          <View style={{ position: 'absolute', right: 12, bottom: 12, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: FIXED.shade }}><Ionicons name="play" size={22} color={FIXED.white} /></View>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><T k={big ? 'h2' : 'h3'}>{name}</T><T c={l.soft}>{[when(x.date, x.time), x.eventType && tr(x.eventType), x.duration].filter(Boolean).join(', ')}</T>{big && !!x.photographerName && <T c={l.soft}>{p.by(named(x.photographerName))}</T>}{!!x.viewerCount && <T c={l.soft}><T b>{x.viewerCount.toLocaleString('en-US')}</T> {p.viewers}</T>}</View>
          <Dots name={name} deeds={[{ word: a.open, icon: 'play-outline', go: () => s.open(x) }, s.manage && { word: a.event, icon: 'arrow-forward', go: () => s.manage?.(x) }, { word: p.gone, icon: 'trash-outline', bad: true, go: () => { setBad(false); setAsk(x); } }]} /></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{live && <Red title={a.watch} onPress={() => s.open(x)} />}{x.phase !== 'upcoming' && <><Btn title={videos === undefined ? p.watch : p.clips(videos)} tone={big && !live ? 'pink' : 'line'} small onPress={() => { setOn(null); s.show('videos', x); }} /><Btn title={messages === undefined ? p.read : p.chats(messages)} tone="line" small onPress={() => s.show('chats', x)} /></>}</View>
      </View>
    );
  };
  const sh = s.sheet, h = sh?.history, now = h?.videos.find((v) => v.id === on), who = (n: string) => named((n || p.guest).replace(/^@/, ''));
  return (
    <>
      <Page onRefresh={s.again}>
        <Stack.Screen options={{ title: '' }} />
        {s.bad ? <Missing say={p.missing} again={w.again} onAgain={() => void s.again()} /> : s.loading || !s.rows ? <View style={{ gap: 18, paddingTop: 14 }}><Shape h={44} /><Shape h={230} /><Shape h={130} /></View> : !s.total ? <Nothing title={p.none} line={p.noneLine} /> : <>
          <View style={{ gap: 6, paddingTop: 8, paddingBottom: 14 }}><Pen text={p.title} /><T c={l.soft}>{p.line}</T>{s.old && <T c={l.wait}>{a.older}</T>}{bad && <T accessibilityRole="alert" c={l.red}>{p.failed}</T>}</View>
          {s.total > 4 && <Field label={p.find} icon="search" value={s.q} onChange={s.setQ} returnKeyType="search" />}
          {s.phases && Object.entries(s.phases).filter(([k, n]) => k !== 'all' && n > 0).length > 1 && <View style={{ marginHorizontal: -20 }}><Chips label={a.order}>{(['all', 'live', 'upcoming', 'ended'] as const).filter((k) => k === 'all' || s.phases![k] > 0).map((k) => <Chip key={k} label={a.phases[k]} count={s.phases![k]} selected={s.phase === k} onPress={() => s.setPhase(k)} />)}</Chips></View>}
          {s.total > 4 && s.kinds.length > 1 && <View style={{ paddingTop: 12 }}><Choice label={p.kind} value={s.kind} onChange={s.setKind} options={[['all', p.all], ...s.kinds.map((k) => [k, tr(k)] as [string, string])]} /></View>}
          {!s.rows.length ? <View style={{ paddingTop: 26, gap: 10, alignItems: 'flex-start' }}><T k="h3">{p.no}</T><T c={l.soft}>{p.noLine}</T><Btn title={a.clear} tone="line" small onPress={s.reset} /></View> : s.rows.map((r, i) => screen(r, i === 0 && !s.narrowed))}</>}
      </Page>
      <Ask open={!!ask} title={p.sure} line={p.sureLine(named(ask?.title))} yes={busy ? p.deleting : p.yes} no={w.cancel} busy={busy} onYes={() => void drop()} onClose={() => setAsk(null)} />
      <Sheet open={!!sh} onClose={s.shut} title={sh?.kind === 'videos' ? p.filmed : p.said} closeLabel={w.close}>
        {!!sh && <View style={{ gap: 16, paddingHorizontal: 20, paddingBottom: 20 }}><T c={l.soft}>{named(sh.stream.title)}</T>
          {sh.loading && !h ? <><Shape h={60} /><Shape h={60} /></> : sh.bad || !h ? <Missing say={sh.kind === 'videos' ? a.filmsBad : a.saidBad} again={w.again} onAgain={sh.again} />
            : sh.kind === 'chats' ? !h.messages.length ? <T>{p.noSaid}</T> : h.messages.map((m) => <View key={m.id} accessible style={{ flexDirection: 'row', gap: 12 }}><Face src={m.avatar} name={who(m.username)} /><View style={{ flex: 1 }}><T><T b>{who(m.username)}</T>{'  '}<T c={l.soft} k="fine">{m.time}</T></T><T style={{ fontSize: 18, lineHeight: 25 }}>{m.message || tr(m.chatType ?? '')}</T></View></View>)
              : !h.videos.length ? <T>{p.noFilmed}</T> : <>
                {now && <View style={{ gap: 8 }}>{now.videoUrl ? <Player key={now.id} film={now} /> : <T c={l.soft}>{a.filmBad}</T>}<T b>{[who(now.username), now.duration, now.time].filter(Boolean).join(', ')}</T></View>}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{h.videos.map((v) => { const fresh = !s.seen.has(v.id), n = who(v.username); return (
                  <Pressable key={v.id} accessibilityRole="button" accessibilityLabel={`${p.play(n)}${fresh ? `, ${p.isNew}` : ''}`} accessibilityState={{ selected: on === v.id }} onPress={() => { feel(); setOn(v.id); if (fresh) s.see(v.id); }} style={{ width: '47%', gap: 4 }}>
                    <View style={{ aspectRatio: 4 / 3, borderRadius: 8, overflow: 'hidden', backgroundColor: FIXED.film, borderWidth: on === v.id ? 3 : 0, borderColor: l.pink, alignItems: 'center', justifyContent: 'center' }}>{!!v.thumbnailUrl && <Image source={{ uri: v.thumbnailUrl }} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />}<Ionicons name="play-circle" size={38} color={FIXED.white} />{fresh && <View style={{ position: 'absolute', left: 8, top: 8, paddingHorizontal: 8, borderRadius: 3, backgroundColor: FIXED.paper }}><T b k="fine" c={FIXED.stamp}>{p.isNew}</T></View>}</View>
                    <T b numberOfLines={1}>{n}</T><T c={l.soft} k="fine">{[v.duration, v.time].filter(Boolean).join(', ')}</T>
                  </Pressable>); })}</View></>}
        </View>}
      </Sheet>
    </>
  );
}
