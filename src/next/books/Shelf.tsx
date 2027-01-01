/** All photobooks: the bound ones stand on planks of oak, the others still lie as loose prints on the workbench. */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useCanCreate } from '@/features/events/useCanCreate';
import { listPhotobooks, listReceivedPhotobooks, type Photobook } from '@/features/photobooks/api';
import { pbCopy, photoCountLabel, type CopyKey } from '@/features/photobooks/copy';
import { bucketCounts, filterBooks, statusInfo, type FilterKey, type Shelf as Side } from '@/features/photobooks/model';
import { useAsync } from '@/hooks/useAsync';
import { useLanguage } from '@/store/language';
import { Chip } from '../bridge';
import { Chips } from '../events/parts';
import { named, useGo } from '../home/parts';
import { Btn, Choice, feel, Field, FIXED, Missing, Nothing, Shape, T, useLook } from '../kit';
import { Block, Line, Page, RoomHead } from '../page';
import { useBookWords } from '../words/books';
import { Cover, lookOf, Plank } from './Book';
import { bodyOf } from './pages';

const FILTERS: [FilterKey, CopyKey][] = [['all', 'f_all'], ['needs', 'f_needs'], ['progress', 'f_progress'], ['done', 'f_done']];

export default function Shelf({ photographer, got = false }: { photographer: boolean; got?: boolean }) {
  const w = useBookWords(), l = useLook(), go = useGo(), lang = useLanguage((s) => s.language), may = useCanCreate(), { width } = useWindowDimensions();
  const [side, setSide] = useState<Side>(photographer && got ? 'received' : 'mine'), [filter, setFilter] = useState<FilterKey>('all'), [q, setQ] = useState('');
  const mine = useAsync(listPhotobooks), theirs = useAsync(useCallback(() => (photographer ? listReceivedPhotobooks() : Promise.resolve([] as Photobook[])), [photographer]));
  const a = mine.refreshQuietly, b = theirs.refreshQuietly;
  // Somebody who comes back from a book sees what became of it.
  useFocusEffect(useCallback(() => { void a(); void b(); }, [a, b]));
  const asked = side === 'received' ? theirs : mine, all = asked.data ?? [], counts = bucketCounts(all, side), list = filterBooks(all, side, filter, q), up = list.filter((x) => bodyOf(x) !== 'bench'), bench = list.filter((x) => bodyOf(x) === 'bench');
  const state = (x: Photobook) => { const i = statusInfo(x, side); return { word: i.raw ?? pbCopy(lang, i.key as CopyKey), hot: i.bucket === 'needs' }; }, open = (x: Photobook) => go(`/photobook/${x.id}${side === 'received' ? '?received=1' : ''}`);
  const rows = up.reduce<Photobook[][]>((r, x, i) => { if (i % 2) r[r.length - 1].push(x); else r.push([x]); return r; }, []), size = (width - 28 - 52 - 24) / 2;
  return (
    <Page onRefresh={() => Promise.all([mine.refresh(), theirs.refresh()])}>
      <View style={{ marginHorizontal: -20 }}><RoomHead title={w.shelfTitle} line={w.shelfLine} /></View>
      {photographer && <View style={{ paddingTop: 18 }}><Choice label={w.shelfTitle} value={side} onChange={(v) => { setSide(v); setFilter('all'); }} options={[['mine', w.mine, mine.data?.length], ['received', w.got, theirs.data?.length]]} /></View>}
      {side === 'mine' && may && all.length > 0 && <View style={{ paddingTop: 18 }}><Btn title={w.make} wide icon="add" onPress={() => go('/photobook/new')} /></View>}
      {all.length > 5 && <View style={{ paddingTop: 16 }}><Field label={w.find} value={q} onChange={setQ} icon="search" returnKeyType="search" /></View>}
      {all.length > 2 && <View style={{ paddingTop: 14, marginHorizontal: -20 }}><Chips label={w.find}>{FILTERS.filter(([k]) => k === 'all' || k === filter || counts[k] > 0).map(([k, t]) => <Chip key={k} label={pbCopy(lang, t)} count={counts[k]} selected={filter === k} onPress={() => setFilter(k)} />)}</Chips></View>}
      {asked.error && <Missing say={w.missing} again={w.again} onAgain={() => void asked.refresh()} />}
      {asked.loading && !asked.data ? <View style={{ paddingTop: 30, flexDirection: 'row', gap: 24 }}><Shape h={size * 1.3} w={size} r={4} /><Shape h={size * 1.3} w={size} r={4} /></View>
        : !all.length ? !asked.error && <View style={{ paddingTop: 34 }}><Plank><View style={{ height: 90 }} /></Plank><View style={{ paddingTop: 10 }}><Nothing title={side === 'received' ? w.gotNone : w.none} line={side === 'received' ? w.gotNoneLine : w.noneLine}>{side === 'mine' && may && <Btn title={w.make} onPress={() => go('/photobook/new')} />}</Nothing></View></View>
          : !list.length ? <Nothing title={w.noMatch} line={w.noMatchLine} /> : null}
      {rows.length > 0 && <Block title={w.ready} gap={34}>{rows.map((r, i) => (
        <View key={i} style={{ marginHorizontal: -6 }}>
          <Plank>{r.map((x) => { const s = state(x); return <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={[named(x.name), s.word, photoCountLabel(lang, x.mediaCount)].filter(Boolean).join(', ')} onPress={() => { feel(); open(x); }} style={({ pressed }) => ({ transform: [{ translateY: pressed ? -5 : 0 }] })}><Cover book={x} w={size} design={lookOf(x.layout)} />{s.hot && <View style={{ position: 'absolute', right: 16, top: -4, width: 20, height: 62, backgroundColor: l.pink, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, boxShadow: '0 4px 6px rgba(0,0,0,0.4)' }} />}</Pressable>; })}</Plank>
          <View style={{ flexDirection: 'row', gap: 24, paddingHorizontal: 26, paddingTop: 12 }}>{r.map((x) => { const s = state(x); return <View key={x.id} style={{ width: size }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><T b numberOfLines={2}>{named(x.name)}</T><T k="fine" b={s.hot} c={s.hot ? l.pinkInk : l.soft}>{s.word}</T></View>; })}</View>
        </View>
      ))}</Block>}
      {bench.length > 0 && <Block title={w.bench} gap={0}>{bench.map((x, i) => { const s = state(x), pics = (x.previews ?? []).slice(0, 3); return <Line key={x.id} top={i > 0} title={named(x.name)} line={[s.word, photoCountLabel(lang, x.mediaCount)].filter(Boolean).join(', ')} onPress={() => open(x)} end={<View style={{ width: 84, height: 62 }}>{[2, 1, 0].map((k) => <View key={k} style={{ position: 'absolute', right: k * 14, top: 2 + k * 2, width: 46, height: 56, padding: 3, backgroundColor: FIXED.paper, transform: [{ rotate: `${[4, -3, -9][k]}deg` }], boxShadow: '0 2px 5px rgba(0,0,0,0.35)' }}>{pics[k] ? <Image source={{ uri: pics[k] }} style={{ flex: 1 }} contentFit="cover" contentPosition="top" /> : <View style={{ flex: 1, backgroundColor: FIXED.hole }} />}</View>)}</View>} />; })}</Block>}
    </Page>
  );
}
