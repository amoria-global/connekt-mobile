/** One album: its cover, then the photos in the look somebody chose for them. Press a photo long to begin choosing. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, Share, useWindowDimensions, View, type LayoutRectangle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FallbackImage } from '@/features/gallery/FallbackImage';
import { albumShareUrl } from '@/features/gallery/albumShare';
import { listAlbums, removeMyAlbum, type AlbumDetail, type AlbumFaceStatus, type AlbumImage } from '@/features/gallery/api';
import { saveOriginals } from '@/features/gallery/saveOriginals';
import { getPreferences, setTextPreference } from '@/features/preferences/api';
import { formatPrice } from '@/utils/format';
import { useAsync } from '@/hooks/useAsync';
import { named, useGo } from '../home/parts';
import { useSharedT } from '@/i18n/sharedStrings';
import { Ask, Btn, FIXED, Nothing, Pen, Round, T, useLook } from '../kit';
import { Block, Dots, Facts, showDeeds, useWhen, type Deed } from '../page';
import { useAlbumWords } from '../words/album';
import type { Design } from '../words/designs';
import { useDesignWords } from '../words/designs';
import { usePhotoWords } from '../words/photos';
import { LookSheet, useDesign } from './looks';
import { Viewer } from './Viewer';
import { Part, PART, ROOM, type Photo } from './Wall';

type Owner = { face: AlbumFaceStatus | null; add: () => void; share: () => void; qr?: () => void; who?: () => void; send?: () => void; publish?: () => void; review?: () => void; remove: () => void; takeOut: (id: string) => void };
type Props = { album: AlbumDetail; role: 'Photographer' | 'Coordinator' | 'Client'; back: () => void; refresh: () => Promise<unknown>; loading: boolean; /** What is being done right now: add, send, publish, submit, delete. */ busy: string | null; owner?: Owner; onReport: (id: string) => void; /** Missing where the archive cannot be opened from here. */ onRestore?: () => void };

export default function One({ album: x, role, back, refresh, loading, busy, owner, onReport, onRestore }: Props) {
  const w = usePhotoWords(), a = useAlbumWords(), d = useDesignWords(), l = useLook(), go = useGo(), { tr } = useSharedT(), when = useWhen(), safe = useSafeAreaInsets(), { width: W } = useWindowDimensions();
  const images = x.images, name = named(x.name), asleep = !!x.locked && !images.length, free = !x.rest && !asleep;
  // The page of one album does not carry its share code, the list does.
  const listed = useAsync(useCallback(() => (role === 'Photographer' ? Promise.resolve([]) : listAlbums(role)), [role])), code = listed.data?.find((y) => y.id === x.id)?.shareCode, link = !owner && code ? albumShareUrl({ inviteCode: code }) : null;
  const base = role === 'Photographer' ? '/photographer/preferences' : role === 'Coordinator' ? '/coordinator/preferences' : '/customer/preferences', key = `album_design_${x.id}`, prefs = useAsync(useCallback(() => getPreferences(base), [base]));
  const look = useDesign('album', x.id, prefs.data ? prefs.data[key] ?? null : undefined, useCallback((v: Design) => setTextPreference(base, key, v), [base, key])), design = look.design;
  const [picking, setPicking] = useState(false), [chosen, setChosen] = useState<Set<string> | null>(null), [seen, setSeen] = useState<{ at: number; box?: LayoutRectangle } | null>(null), [saving, setSaving] = useState<{ at: number; of: number } | null>(null), [said, setSaid] = useState<string | null>(null), [asking, setAsking] = useState<'all' | 'remove' | null>(null), [going, setGoing] = useState(false), stop = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { stop.current = true; if (timer.current) clearTimeout(timer.current); }, []);
  const say = (t: string) => { setSaid(t); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setSaid(null), 7000); };

  const parts = useMemo(() => Array.from({ length: Math.ceil(images.length / PART) }, (_, i) => images.slice(i * PART, (i + 1) * PART)), [images]);
  const toggle = useCallback((at: number) => setChosen((s) => { const n = new Set(s ?? []), id = images[at].id; if (n.has(id)) n.delete(id); else n.add(id); return n; }), [images]);
  const choosing = !!chosen, open = useCallback((at: number, box?: LayoutRectangle) => { if (choosing) toggle(at); else setSeen({ at, box }); }, [choosing, toggle]);
  const hold = useCallback((at: number) => {
    const id = images[at].id;
    if (free && !owner) { toggle(at); return; }
    showDeeds(w.look(at + 1), [free && { word: w.choose, icon: 'checkmark-circle-outline', go: () => toggle(at) }, owner ? { word: a.takeOut, icon: 'trash-outline', bad: true, go: () => owner.takeOut(id) } : { word: a.report, icon: 'flag-outline', go: () => onReport(id) }]);
  }, [images, free, owner, toggle, w, a, onReport]);
  const save = async (which: AlbumImage[]) => {
    if (saving || !which.length) return;
    stop.current = false; setSaid(null); setSaving({ at: 1, of: which.length });
    const r = await saveOriginals(which.map((photo) => ({ photo, n: images.indexOf(photo) + 1 })), name, (at) => setSaving({ at, of: which.length }), () => stop.current);
    setSaving(null); say(r.failed.length ? a.some(r.failed.length, r.closed) : w.saved(r.saved));
    if (r.failed.length && which.length > 1 && !r.closed) setChosen(new Set(r.failed.map((f) => f.id))); else setChosen(null);
  };
  const shareOne = (p: Photo) => { const url = p.fullUrl || p.url; if (url) Share.share({ title: name, message: `${w.shareText(name)}\n${link ?? url}` }).catch(() => {}); };
  const shareAll = () => { if (owner) owner.share(); else if (link) Share.share({ title: w.shareTitle(name), message: `${w.shareText(name)}\n${link}` }).catch(() => {}); };
  const remove = async () => { setGoing(true); try { await removeMyAlbum(x.id); setAsking(null); back(); } catch (e) { setAsking(null); say((e as { message?: string }).message || w.removeFail); } finally { setGoing(false); } };

  const price = x.archiveFee ? formatPrice(x.archiveFee, x.archiveCurrency) : null, count = x.photoCount ?? images.length, faces = owner?.face?.collection?.faceCount ?? 0;
  const deeds: (Deed | false | undefined)[] = owner ? [
    !!owner.qr && { word: a.qr, icon: 'qr-code-outline', go: owner.qr }, !!owner.send && { word: a.send, icon: 'paper-plane-outline', go: owner.send }, !!owner.publish && { word: faces ? a.again(faces) : a.search, icon: 'scan-outline', go: owner.publish }, !!owner.who && { word: a.who, icon: x.freeAccessMode === 'PUBLIC' ? 'globe-outline' : 'lock-closed-outline', go: owner.who },
    images.length > 1 && { word: w.choose, icon: 'checkmark-circle-outline', go: () => setChosen(new Set()) }, { word: a.remove, icon: 'trash-outline', bad: true, go: owner.remove },
  ] : [
    free && images.length > 1 && { word: w.saveAll, icon: 'arrow-down-circle-outline', go: () => setAsking('all') }, !asleep && { word: d.change, icon: 'color-palette-outline', go: () => setPicking(true) }, role === 'Client' && !!x.eventId && !asleep && { word: w.changes, icon: 'create-outline', go: () => go(`/event/${x.eventId}`) },
    { word: w.remove, icon: 'trash-outline', bad: true, go: () => setAsking('remove') },
  ];
  const cover = x.coverPhoto || images[0]?.url, room = ROOM[design], inset = design === 'own' || design === 'magazine' ? 0 : 20, names = useCallback((n: number) => (choosing ? w.pick(n) : w.look(n)), [choosing, w]);
  const state = owner && x.isContent && x.approvalStatus ? a.states[x.approvalStatus] : null, waiting = busy === 'add' ? a.adding : null;

  const head = (
    <View>
      <View style={{ height: cover ? W * (asleep ? 0.9 : 1.02) : safe.top + 190, backgroundColor: FIXED.film }}>
        {!!cover && <FallbackImage uri={cover} fallbackUri={x.coverPhoto ? x.coverFull : images[0]?.fullUrl} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: asleep ? 0.45 : 1 }} contentFit="cover" contentPosition="top" transition={220} />}
        <LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.veil, FIXED.deep]} locations={[0, 0.26, 0.48, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 18, gap: 4 }}>
          {state && <T b c={x.approvalStatus === 'REJECTED' ? FIXED.owed : FIXED.onDark}>{state}</T>}
          <Pen text={asleep ? w.sleeping : name} plain={FIXED.white} />
          <T b c={FIXED.onDark}>{asleep ? name : [w.photos(count), !owner && x.photographer && w.by(named(x.photographer)), when(x.date ?? x.receivedDate ?? '')].filter(Boolean).join(', ')}</T>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14, gap: 14 }}>
        {asleep ? <><T>{w.sleepLine(x.lockedAt ? when(x.lockedAt) : null, price)}</T>{onRestore ? <Btn title={price ? `${w.restore}, ${price}` : w.restore} wide onPress={onRestore} /> : <Btn title={a.help} tone="line" wide onPress={() => go('/contact_us')} />}</>
          : x.rest ? <><View style={{ flexDirection: 'row', gap: 12 }}><Ionicons name="lock-closed-outline" size={22} color={l.wait} /><T style={{ flex: 1 }}>{w.restLine(x.rest.by ? when(x.rest.by) : '')}</T></View>{!!x.eventId && <Btn title={w.payRest(formatPrice(x.rest.due ?? 0, x.rest.currency))} wide onPress={() => go(`/event/${x.eventId}`)} />}</>
            : owner ? <><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Btn title={waiting ?? a.add} icon="cloud-upload-outline" busy={busy === 'add'} onPress={owner.add} style={{ flexGrow: 1 }} /><Btn title={owner.review ? a.review : a.share} tone="line" busy={busy === 'submit' || busy === 'publish' || busy === 'send'} onPress={owner.review ?? owner.share} /></View>{!!owner.review && <T k="fine" c={l.soft}>{images.length ? a.reviewLine : a.reviewNone}</T>}{faces > 0 && <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Ionicons name="scan-outline" size={20} color={l.navy} /><T style={{ flex: 1 }}>{a.faces(faces)}</T></View>}</>
              : images.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Btn title={w.choose} icon="checkmark-circle-outline" style={{ flexGrow: 1 }} onPress={() => setChosen(new Set())} /><Btn title={w.makeBook} tone="line" onPress={() => go(`/photobook/new?albumId=${x.id}`)} /></View>}
        {!!x.approvalComment && x.approvalStatus === 'REJECTED' && <T c={l.wait}>{x.approvalComment}</T>}
        {(said || (saving && !choosing)) && <T accessibilityLiveRegion="polite" b>{said ?? w.saving(saving!.at, saving!.of)}</T>}
      </View>
    </View>
  );
  const facts: ([string, string] | false)[] = [
        !owner && !!x.photographer && [w.of, named(x.photographer)], !!x.categoryLabel && !/^(event|personal|paid|free|album)$/i.test(x.categoryLabel) && [w.kind, tr(x.categoryLabel)], !!x.date && [w.when, when(x.date)], !!x.eventLocation && [w.where, named(x.eventLocation)], !owner && !!x.receivedDate && [w.came2, when(x.receivedDate)], !!owner && !!x.isFreeAlbum && [a.who, x.freeAccessMode === 'PUBLIC' ? a.open : a.shut],
  ];
  const tail = (
    <View style={{ paddingHorizontal: 20, backgroundColor: l.page }}>
      {!asleep && !images.length && <Nothing title={owner ? a.none : w.noPhotos} line={owner ? a.noneLine : w.noPhotosLine} />}
      {facts.some(Boolean) && <Block title={w.about} gap={4}><Facts list={facts} /></Block>}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <FlatList data={asleep ? [] : parts} keyExtractor={(_, i) => String(i)} ListHeaderComponent={head} ListFooterComponent={tail} initialNumToRender={2} windowSize={5} maxToRenderPerBatch={2} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: safe.bottom + (choosing ? 110 : 40) }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void refresh()} tintColor={l.pink} colors={[l.pink]} progressViewOffset={safe.top} />}
        renderItem={({ item, index }) => <View style={{ paddingHorizontal: inset, paddingTop: room && !index && inset ? 26 : 0, backgroundColor: room }}><Part photos={item} from={index * PART} width={W - inset * 2} design={design} wish={W * 0.5} chosen={chosen ?? undefined} names={names} onOpen={open} onHold={hold} /></View>} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, top: safe.top + 4, flexDirection: 'row', gap: 8 }}><Round icon="chevron-back" label={w.back} onPress={back} dark /><View style={{ flex: 1 }} />{!asleep && (!!owner || !!link) && <Round icon="share-outline" label={a.share} onPress={shareAll} dark />}<Dots name={w.deeds(name)} deeds={deeds} dark /></View>
      {chosen && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 10, paddingBottom: safe.bottom + 10, gap: 8, backgroundColor: l.float, borderTopWidth: 1, borderColor: l.edge }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1 }} accessibilityLiveRegion="polite"><T b>{saving ? w.saving(saving.at, saving.of) : w.chosen(chosen.size)}</T></View><Btn title={chosen.size === images.length ? w.nothing : w.everything} tone="text" small onPress={() => setChosen(chosen.size === images.length ? new Set() : new Set(images.map((p) => p.id)))} /></View>
          <View style={{ flexDirection: 'row', gap: 10 }}><Btn title={w.stop} tone="line" onPress={() => { stop.current = true; setChosen(null); }} /><Btn title={a.save} icon="arrow-down-circle-outline" busy={!!saving} style={{ flex: 1, opacity: chosen.size ? 1 : 0.5 }} onPress={() => void save(images.filter((p) => chosen.has(p.id)))} /></View>
        </View>
      )}
      <Viewer photos={images} index={seen?.at ?? -1} box={seen?.box} design={design} onIndexChange={(at) => setSeen((s) => (s ? { ...s, at } : s))} onClose={() => setSeen(null)} saving={!!saving} onSave={x.rest ? undefined : (p) => void save(images.filter((i) => i.id === p.id))} onShare={shareOne} onReport={owner ? undefined : (p) => { setSeen(null); onReport(p.id); }} more={owner ? [{ icon: 'trash-outline', word: w.remove, go: (p) => { setSeen(null); owner.takeOut(p.id); } }] : []} />
      <LookSheet open={picking} onClose={() => setPicking(false)} kind="album" design={design} photos={images.slice(0, 4).map((p) => p.url ?? '').filter(Boolean)} busy={look.busy} failed={look.failed} onChoose={(v) => void look.choose(v)} />
      <Ask open={asking === 'all'} title={a.saveAll(images.length)} line={a.saveAllLine} yes={a.saveYes} no={a.not} red={false} onYes={() => { setAsking(null); void save(images); }} onClose={() => setAsking(null)} />
      <Ask open={asking === 'remove'} title={w.removeTitle} line={w.removeLine(name)} yes={w.removeYes} no={a.not} busy={going} onYes={() => void remove()} onClose={() => setAsking(null)} />
    </View>
  );
}
