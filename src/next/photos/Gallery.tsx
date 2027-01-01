/** All albums. The newest lies open at the top as a sheet of photos, the others as piles of prints. A photographer makes new ones from here. */
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Share, useWindowDimensions, View } from 'react-native';
import { FallbackImage } from '@/features/gallery/FallbackImage';
import { albumShareUrl } from '@/features/gallery/albumShare';
import { listAlbums, removeMyAlbum, type GalleryItem } from '@/features/gallery/api';
import { useCanCreate } from '@/features/events/useCanCreate';
import { useAsync } from '@/hooks/useAsync';
import { useTabBarClearance } from '@/hooks/useScrollClearance';
import { Chip } from '../bridge';
import { named, useGo } from '../home/parts';
import { Ask, Btn, Field, FIXED, Missing, Nothing, Pen, Round, Shape, T, useLook } from '../kit';
import { Dots, showDeeds, useWhen, type Deed } from '../page';
import { Pile } from '../things';
import { useAlbumWords } from '../words/album';
import { usePhotoWords } from '../words/photos';
import { Chips } from '../events/parts';

type Kind = 'all' | 'event' | 'personal' | 'locked';
type Sort = 'newest' | 'oldest' | 'photos_desc' | 'name_asc';
const isEvent = (a: GalleryItem) => (a.kind ?? '').toLowerCase() === 'event', NEW = 12096e5;
const KINDS: Kind[] = ['all', 'event', 'personal', 'locked'], SORTS: Sort[] = ['newest', 'oldest', 'photos_desc', 'name_asc'];

export default function Gallery({ role }: { role: 'Photographer' | 'Coordinator' | 'Client' }) {
  const mine = role === 'Photographer', w = usePhotoWords(), a = useAlbumWords(), l = useLook(), go = useGo(), when = useWhen(), { width } = useWindowDimensions(), low = useTabBarClearance(), may = useCanCreate();
  const asked = useAsync(useMemo(() => () => listAlbums(role), [role])), all = useMemo(() => asked.data ?? [], [asked.data]);
  const [kind, setKind] = useState<Kind>('all'), [q, setQ] = useState(''), [finding, setFinding] = useState(false), [sort, setSort] = useState<Sort>('newest'), [gone, setGone] = useState<GalleryItem | null>(null), [busy, setBusy] = useState(false), [wrong, setWrong] = useState<string | null>(null), [now] = useState(() => Date.now());
  const counts = useMemo(() => ({ all: all.length, event: all.filter(isEvent).length, personal: all.filter((x) => !isEvent(x)).length, locked: all.filter((x) => x.locked).length }), [all]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase(), some = all.filter((x) => (kind === 'all' || (kind === 'locked' ? x.locked : kind === 'event' ? isEvent(x) : !isEvent(x))) && (!s || `${x.name} ${x.photographer ?? ''}`.toLowerCase().includes(s)));
    return sort === 'oldest' ? [...some].reverse() : sort === 'photos_desc' ? [...some].sort((x, y) => (y.photoCount ?? 0) - (x.photoCount ?? 0)) : sort === 'name_asc' ? [...some].sort((x, y) => x.name.localeCompare(y.name)) : some;
  }, [all, kind, q, sort]);
  const quiet = kind === 'all' && !q.trim() && sort === 'newest', lead = quiet ? list.find((x) => !x.locked && x.coverPhoto) : undefined, others = lead ? list.filter((x) => x !== lead) : list;
  const fresh = (x: GalleryItem) => !mine && !x.locked && !!x.receivedDate && now - Date.parse(x.receivedDate) < NEW;
  const line = (x: GalleryItem) => (x.locked ? w.archived : [x.photoCount === undefined ? '' : w.photos(x.photoCount), !mine && x.photographer ? w.by(named(x.photographer)) : mine ? when(x.date ?? x.receivedDate ?? '') : ''].filter(Boolean).join(', '));
  const link = (x: GalleryItem) => (x.shareCode ? albumShareUrl({ inviteCode: x.shareCode }) : null), open = (x: GalleryItem) => go(`/album/${x.id}`);
  const deeds = (x: GalleryItem): (Deed | false)[] => [
    { word: w.open, icon: 'images-outline', go: () => open(x) }, !!link(x) && { word: w.share, icon: 'share-social-outline', go: () => { Share.share({ title: w.shareTitle(named(x.name)), message: `${w.shareText(named(x.name))}\n${link(x)}` }).catch(() => {}); } },
    !mine && !x.locked && { word: w.makeBook, icon: 'book-outline', go: () => go(`/photobook/new?albumId=${x.id}`) }, !mine && { word: w.remove, icon: 'trash-outline', bad: true, go: () => { setWrong(null); setGone(x); } },
  ];
  const remove = async () => { if (!gone) return; setBusy(true); try { await removeMyAlbum(gone.id); setGone(null); await asked.refresh(); } catch (e) { setWrong((e as { message?: string }).message || w.removeFail); setGone(null); } finally { setBusy(false); } };
  const size = (width - 40 - 20) / 2, photos = all.reduce((n, x) => n + (x.photoCount ?? 0), 0);

  const head = (
    <View style={{ paddingBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1, gap: 4 }}><Pen text={mine ? a.mine : w.title} />{!!asked.data && all.length > 0 && <T c={l.soft}>{mine ? a.line(all.length, photos) : w.line(all.length, photos)}</T>}</View>
        {all.length > 2 && <Round icon={finding ? 'close' : 'search'} label={finding ? w.close : a.find} onPress={() => { setFinding(!finding); setQ(''); }} />}
        {mine && may && <Pressable accessibilityRole="button" accessibilityLabel={a.make} onPress={() => go('/album/new')} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: l.pink, transform: [{ scale: pressed ? 0.95 : 1 }] })}><T b c={FIXED.white} style={{ fontSize: 30, lineHeight: 34 }}>+</T></Pressable>}
      </View>
      {finding && <View style={{ paddingTop: 10 }}><Field label={mine ? a.find : w.search} value={q} onChange={setQ} icon="search" autoFocus returnKeyType="search" /></View>}
      <View style={{ paddingTop: 14, marginHorizontal: -20 }}><Chips label={a.find}>
        {all.length > 1 && KINDS.filter((k) => k === 'all' || k === kind || (counts[k] > 0 && counts[k] < all.length)).map((k) => <Chip key={k} label={a.kinds[k]} selected={kind === k} count={counts[k]} onPress={() => setKind(k)} />)}
        <Chip key="books" label={a.books} selected={false} onPress={() => go('/photobooks')} />
        {mine && <Chip key="shop" label={a.shop} selected={false} onPress={() => go('/content-albums')} />}
        {all.length > 3 && <Chip key="sort" label={`${a.sorts[sort]} ↓`} accessibilityLabel={`${a.sort}: ${a.sorts[sort]}`} selected={false} onPress={() => showDeeds(a.sort, SORTS.map((s) => ({ word: a.sorts[s], icon: s === sort ? 'checkmark' : undefined, go: () => setSort(s) })))} />}
      </Chips></View>
      {wrong && <T accessibilityRole="alert" c={l.red} style={{ paddingTop: 10 }}>{wrong}</T>}
      {!!asked.error && !!asked.data && <Missing say={w.missing} again={w.again} onAgain={() => void asked.refresh()} />}
      {lead && (
        <View style={{ paddingTop: 20, gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${w.open}: ${named(lead.name)}`} onPress={() => open(lead)} style={({ pressed }) => ({ flexDirection: 'row', gap: 4, height: width * 0.82, padding: 7, borderRadius: 3, backgroundColor: FIXED.paper, boxShadow: '0 14px 26px -12px rgba(0,0,0,0.6)', transform: [{ scale: pressed ? 0.99 : 1 }] })}>
            <View style={{ flex: 1.55 }}><FallbackImage uri={lead.coverPhoto} fallbackUri={lead.coverFull} style={{ flex: 1 }} contentFit="cover" contentPosition="top" transition={180} /></View>
            {(lead.previews?.length ?? 0) > 1 && <View style={{ flex: 1, gap: 4 }}>{lead.previews!.slice(1, 4).map((src) => <FallbackImage key={src} uri={src} style={{ flex: 1 }} contentFit="cover" contentPosition="top" transition={180} />)}</View>}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>{fresh(lead) && <T b c={l.pinkInk}>{w.newest}</T>}<T k="h3">{named(lead.name)}</T><T c={l.soft}>{line(lead)}</T></View>
            <Dots name={w.deeds(named(lead.name))} deeds={deeds(lead)} />
          </View>
        </View>
      )}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <FlatList data={others} keyExtractor={(x) => x.id} numColumns={2} columnWrapperStyle={{ gap: 20 }} ItemSeparatorComponent={() => <View style={{ height: 26 }} />} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" initialNumToRender={6} windowSize={7} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: low + 24 }} refreshControl={<RefreshControl refreshing={asked.loading && !!asked.data} onRefresh={() => void asked.refresh()} tintColor={l.pink} colors={[l.pink]} />} ListHeaderComponent={head}
        renderItem={({ item: x }) => (
          <View style={{ width: size, gap: 2, opacity: x.locked ? 0.72 : 1 }}>
            {x.previews?.length ? <Pile src={x.previews} title={named(x.name)} line={line(x)} fresh={fresh(x) ? w.newest : undefined} size={size} room={34} onPress={() => open(x)} />
              : <Pressable accessibilityRole="button" accessibilityLabel={`${named(x.name)}, ${line(x)}`} onPress={() => open(x)} style={{ gap: 4 }}><View style={{ height: (size - 18) * 1.08 + 20, justifyContent: 'center', paddingHorizontal: 9 }}><View style={{ height: (size - 18) * 1.08, borderRadius: 2, backgroundColor: l.hollow, alignItems: 'center', justifyContent: 'center' }}><T k="h2" c={l.mute}>{named(x.name).charAt(0)}</T></View></View><T b numberOfLines={2} style={{ fontSize: 18 }}>{named(x.name)}</T><T k="fine">{line(x)}</T></Pressable>}
            <View style={{ position: 'absolute', right: -10, top: (size - 18) * 1.08 + 18 }}><Dots name={w.deeds(named(x.name))} deeds={deeds(x)} /></View>
          </View>
        )}
        ListEmptyComponent={
          asked.loading && !asked.data ? <View accessibilityRole="progressbar" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>{[0, 1, 2, 3].map((i) => <Shape key={i} h={size * 1.2} w={size} />)}</View>
            : asked.error && !asked.data ? <Missing say={w.missing} again={w.again} onAgain={() => void asked.refresh()} />
              : !all.length ? <Nothing title={mine ? a.emptyMine : w.empty} line={mine ? a.emptyMineLine : w.emptyLine}>{mine ? may && <Btn title={a.make} onPress={() => go('/album/new')} /> : <><Btn title={w.find} icon="scan-outline" onPress={() => go('/find-my-photos')} /><Btn title={w.book} tone="line" onPress={() => go('/photographers')} /></>}</Nothing>
                : lead ? null : <Nothing title={w.none} line={w.noneLine} />
        } />
      <Ask open={!!gone} title={w.removeTitle} line={gone ? w.removeLine(named(gone.name)) : ''} yes={w.removeYes} no={a.not} busy={busy} onYes={() => void remove()} onClose={() => setGone(null)} />
    </View>
  );
}
