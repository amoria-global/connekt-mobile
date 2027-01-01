/** One photobook: the book in its box, what there is to do with it now, its way so far, and its photos. */
import { useCallback, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FallbackImage } from '@/features/gallery/FallbackImage';
import { keepBookLook, type PhotobookDetail, type PhotobookPhoto } from '@/features/photobooks/api';
import { pbCopy, photoCountLabel, type CopyKey } from '@/features/photobooks/copy';
import { DragTile } from '@/features/photobooks/DragTile';
import { dropIndex, moveId } from '@/features/photobooks/reorder';
import { sourcesOf, statusInfo, timelineOf, type NextAction } from '@/features/photobooks/model';
import { useLanguage } from '@/store/language';
import { formatPrice } from '@/utils/format';
import { named, useGo } from '../home/parts';
import { Ask, Btn, feel, Field, FIXED, Sheet, T, useLook } from '../kit';
import { Block, Dots, Facts, Page, Stamps, useWhen, type Deed } from '../page';
import { LookSheet, useDesign } from '../photos/looks';
import { Viewer } from '../photos/Viewer';
import { useBookWords } from '../words/books';
import { useDesignWords, type Design } from '../words/designs';
import { Box, Cover, Reader } from './Book';
import { bodyOf } from './pages';

export type BookDeeds = { send: () => Promise<boolean>; accept: () => Promise<boolean>; changes: (note: string) => Promise<boolean>; resubmit: () => Promise<boolean>; close: () => Promise<boolean>; save: () => Promise<boolean>; remove: () => Promise<boolean>; pay: () => void; order: (ids: string[]) => void };
type Q = 'send' | 'accept' | 'resubmit' | 'close' | 'remove';
type Props = { book: PhotobookDetail; photos: PhotobookPhoto[]; received: boolean; canEdit: boolean; dirty: boolean; busy: boolean; error: string | null; action: NextAction; digital: boolean; deeds: BookDeeds; refresh: () => Promise<unknown> };

export default function One({ book: b, photos, received, canEdit, dirty, busy, error, action, digital, deeds, refresh }: Props) {
  const w = useBookWords(), d = useDesignWords(), l = useLook(), go = useGo(), when = useWhen(), lang = useLanguage((s) => s.language), t = (k: CopyKey, p?: Record<string, string | number>) => pbCopy(lang, k, p), { width } = useWindowDimensions();
  const [reading, setReading] = useState(false), [hung, setHung] = useState(-1), [seen, setSeen] = useState(-1), [picking, setPicking] = useState(false), [asking, setAsking] = useState<Q | null>(null), [note, setNote] = useState<string | null>(null), [said, setSaid] = useState<string | null>(null);
  const keep = useCallback((v: Design) => (received ? Promise.resolve() : keepBookLook(b, v === 'own' ? (b.layout === 'gallery-wall' ? 'gallery-wall' : 'grid') : v)), [b, received]), look = useDesign('book', b.id, b.layout ?? null, keep);
  const body = received && canEdit ? 'bench' : bodyOf(b), design: Design = body === 'box' ? look.design : 'own', info = statusInfo(b, received ? 'received' : 'mine'), state = info.raw ?? t(info.key as CopyKey), name = named(b.name), single = design === 'oak' || design === 'black' || design === 'instant', read = () => (single ? setHung(0) : setReading(true)), who = named(b.toName ?? b.senderName ?? ''), other = named(received ? b.senderName ?? '' : b.toName ?? ''), event = !!b.eventId;
  const line = [other && (received ? t('from_who', { name: other }) : w.by(other)), photoCountLabel(lang, photos.length)].filter(Boolean).join(', '), price = formatPrice(b.extraPhotosAmount);
  const wait = action !== 'wait' ? '' : received ? t(b.status === 'PENDING_PAYMENT' ? 'w_pay_photog' : 'w_review_photog') : t(b.status === 'PHOTOGRAPHER_EDITING' ? 'w_editing' : 'w_with', { name: who || '…' });
  const ASK: Record<Q, [string, string, string]> = { send: [t('confirm_send_title'), t('confirm_send_body'), t('act_send')], accept: [t('act_accept'), event ? t('accept_event') : t('accept_plain'), t('act_accept')], resubmit: [t('confirm_resubmit_title'), t('confirm_resubmit_body'), t('act_resubmit')], close: [t('confirm_close_title'), t('act_close_body'), t('act_close')], remove: [t('confirm_delete_title'), t('confirm_delete_body'), t('act_delete')] };
  const yes = async () => { const q = asking!; const ok = await deeds[q](); setAsking(null); if (ok && (q === 'accept' || q === 'send' || q === 'resubmit')) setSaid(q === 'accept' ? w.thanks : w.sent); };
  const more: (Deed | false)[] = [body === 'box' && photos.length > 0 && { word: d.change, icon: 'color-palette-outline', go: () => setPicking(true) }, canEdit && { word: t('add_photos'), icon: 'add', go: () => go(`/photobook/new?addTo=${b.id}`) }, action === 'send' && { word: t('act_delete'), icon: 'trash-outline', bad: true, go: () => setAsking('remove') }, (action === 'edit' || action === 'resubmit') && { word: t('act_close'), icon: 'close-circle-outline', bad: true, go: () => setAsking('close') }];
  const steps = timelineOf(b), size = Math.min(width - 90, 300), cell = Math.floor((width - 40 - 8) / 3), place = (from: number, to: number) => { if (to >= 0 && to < photos.length && to !== from) { feel(); deeds.order(moveId(photos.map((p) => p.id), from, to)); } };
  const shots = photos.filter((p) => p.url ?? p.thumb).map((p) => ({ id: p.id, url: p.thumb ?? p.url, fullUrl: p.url ?? p.thumb, caption: p.caption }));
  const shot = { id: b.id, name: b.name, coverImage: b.coverImage, previews: [photos[0]?.thumb ?? photos[0]?.url, ...(b.previews ?? [])].filter((x): x is string => !!x) };
  return (
    <>
      <Page onRefresh={refresh}>
        <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 22 }}>
          {body === 'bench' ? (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: width - 40, height: 250 }}>{photos.slice(0, 5).map((p, i) => <View key={p.id} style={{ position: 'absolute', left: [6, 118, 214, 52, 168][i], top: [10, 0, 24, 108, 116][i], width: 118, height: 134, padding: 6, backgroundColor: FIXED.paper, transform: [{ rotate: `${[-7, 3, 8, 5, -4][i]}deg` }], boxShadow: '0 5px 10px rgba(0,0,0,0.4)' }}><FallbackImage uri={p.thumb ?? p.url} style={{ flex: 1, backgroundColor: FIXED.hole }} contentFit="cover" contentPosition="top" /></View>)}</View>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={body === 'tied' ? w.tied : w.openBook} disabled={body === 'tied' || !photos.length} onPress={() => { feel('press'); read(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>{design === 'own' ? <Box w={size} tied={body === 'tied'}><Cover book={shot} w={size * 0.62} /></Box> : <Cover book={shot} w={size * 0.86} design={design} />}</Pressable>
          )}
        </View>
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1, gap: 2 }}><T b c={info.bucket === 'needs' ? l.pinkInk : info.bucket === 'done' ? l.good : l.wait}>{state}</T><T k="h1" accessibilityRole="header">{name}</T><T c={l.soft}>{line}</T></View>{more.some(Boolean) && <Dots name={name} deeds={more} />}</View>
          {!!b.description && <T>{b.description}</T>}
          {said && <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, paddingTop: 6 }}><Ionicons name="checkmark-circle" size={22} color={l.good} /><T b style={{ flex: 1 }}>{said}</T></View>}
          {b.status === 'COMPLETED' && !said && <T>{b.closedByPhotographer ? t('w_closed') : t('w_done')}</T>}
          {!!wait && !said && <T>{wait}</T>}{body === 'bench' && action === 'wait' && <T c={l.soft}>{w.benchSay}</T>}
          {!!b.changeRequestNote && (b.status === 'SENT_TO_PHOTOGRAPHER' || b.status === 'PHOTOGRAPHER_EDITING') && <View style={{ borderLeftWidth: 3, borderColor: l.pink, paddingLeft: 12, marginVertical: 6 }}><T>{b.changeRequestNote}</T></View>}
        </View>
        <View style={{ paddingTop: 16, gap: 12 }}>
          {body !== 'bench' && body !== 'tied' && photos.length > 0 && <Btn title={single ? (design === 'instant' ? d.prints : d.wall) : w.openBook} tone={action === 'review' ? 'line' : 'pink'} wide icon={single ? 'images-outline' : 'book-outline'} onPress={read} />}
          {action === 'send' && <><T>{t('act_send_body')}</T><Btn title={t('act_send')} wide busy={busy} onPress={() => setAsking('send')} /></>}
          {action === 'pay' && <><T>{t('act_pay_body')}</T>{digital ? <Btn title={t('act_pay', { price, n: b.extraPhotosCount ?? 0 })} wide onPress={deeds.pay} /> : <T c={l.soft}>{t('pay_on_web')}</T>}</>}
          {action === 'review' && <><T>{t('review_body')} {event ? t('accept_event') : t('accept_plain')}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Btn title={t('act_accept')} busy={busy} style={{ flexGrow: 1 }} onPress={() => setAsking('accept')} /><Btn title={t('act_changes')} tone="line" style={{ flexGrow: 1 }} onPress={() => setNote('')} /></View></>}
          {(action === 'edit' || action === 'resubmit') && <><T>{w.benchGot}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Btn title={t('act_resubmit')} busy={busy} style={{ flexGrow: 1, opacity: photos.length ? 1 : 0.5 }} onPress={() => { if (photos.length) setAsking('resubmit'); }} />{dirty && <Btn title={t('act_save')} tone="line" busy={busy} style={{ flexGrow: 1 }} onPress={() => void deeds.save()} />}</View>{dirty && <T k="fine" c={l.soft}>{w.unsaved}</T>}</>}
          {error && <T accessibilityRole="alert" c={l.red}>{error}</T>}
        </View>
        <Block title={w.journey}><Stamps steps={steps.map((s) => ({ label: t(s.key), note: s.date ? when(s.date) : undefined }))} done={steps.filter((s) => s.state === 'done').length} /></Block>
        <Block title={w.photos}>
          {canEdit && photos.length > 1 && <T c={l.soft}>{w.order}</T>}
          {!photos.length ? <T c={l.soft}>{t('no_photos')}</T> : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, rowGap: canEdit ? 12 : 4 }}>
              {photos.map((p, i) => (
                <DragTile key={p.id} enabled={canEdit} onDrop={(dx, dy) => place(i, dropIndex(i, dx, dy, cell, 4, 3, photos.length))}>
                  <Pressable accessibilityRole="imagebutton" accessibilityLabel={`${w.look} ${i + 1}${p.caption ? `, ${p.caption}` : ''}`} onPress={() => setSeen(shots.findIndex((x) => x.id === p.id))} style={{ width: cell, height: cell * 1.12, backgroundColor: l.hollow }}>
                    {p.thumb ?? p.url ? <FallbackImage uri={p.thumb ?? p.url} fallbackUri={p.url} recyclingKey={p.id} style={{ flex: 1 }} contentFit="cover" contentPosition={{ left: '50%', top: '28%' }} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}><Ionicons name="lock-closed-outline" size={22} color={l.mute} /><T k="fine">{w.locked}</T></View>}
                    {!p.original && !!(p.thumb ?? p.url) && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 2, alignItems: 'center', backgroundColor: FIXED.shade }}><T k="fine" c={FIXED.onDark}>{w.locked}</T></View>}
                  </Pressable>
                  {canEdit && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>{([['chevron-back', w.earlier, -1], ['chevron-forward', w.later, 1]] as const).map(([icon, word, by], k) => <Pressable key={icon} accessibilityRole="button" accessibilityLabel={`${word}, ${i + 1}`} disabled={by < 0 ? !i : i === photos.length - 1} onPress={() => place(i, i + by)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', order: k, opacity: (by < 0 ? !i : i === photos.length - 1) ? 0.3 : 1 } as object}><Ionicons name={icon} size={20} color={l.navy} /></Pressable>)}</View>}
                </DragTile>
              ))}
            </View>
          )}
        </Block>
        <Block title={w.facts} gap={4}><Facts list={[
          !received && [w.layout, design === 'own' ? t(b.layout === 'gallery-wall' ? 'layout_wall' : 'layout_grid') : d.names[design][0]], sourcesOf(b).length > 0 && [w.from, sourcesOf(b).map((s) => t(`src_${s}` as CopyKey)).join(', ')],
          event && b.freePhotosLimit != null && [w.free, String(b.freePhotosLimit)], event && [w.extra, String(b.extraPhotosCount ?? 0)], event && !!b.pricePerExtraPhoto && [w.price, formatPrice(b.pricePerExtraPhoto)],
        ]} /></Block>
      </Page>
      <Reader open={reading} onClose={() => setReading(false)} name={name} line={line} layout={design === 'own' ? b.layout : design} photos={photos} />
      <Viewer photos={shots} index={hung} design={design} onIndexChange={setHung} onClose={() => setHung(-1)} />
      <Viewer photos={shots} index={seen} onIndexChange={setSeen} onClose={() => setSeen(-1)} />
      <LookSheet open={picking} onClose={() => setPicking(false)} kind="book" forAll={!received} design={look.design} photos={photos.slice(0, 4).map((p) => p.thumb ?? p.url ?? '').filter(Boolean)} busy={look.busy} failed={look.failed} onChoose={(v) => void look.choose(v)} />
      <Ask open={!!asking} title={asking ? ASK[asking][0] : ''} line={asking ? ASK[asking][1] : ''} yes={asking ? ASK[asking][2] : ''} no={t('cancel')} red={asking === 'close' || asking === 'remove'} busy={busy} onYes={() => void yes()} onClose={() => setAsking(null)} />
      <Sheet open={note !== null} onClose={() => setNote(null)} title={t('changes_title')} closeLabel={t('cancel')} fit><View style={{ paddingHorizontal: 20, paddingBottom: 18, gap: 14 }}><Field label={t('changes_title')} hint={t('changes_placeholder')} value={note ?? ''} onChange={setNote} multiline maxLength={1000} />{error && <T accessibilityRole="alert" c={l.red}>{error}</T>}<Btn title={t('changes_send')} wide busy={busy} style={{ opacity: note?.trim() ? 1 : 0.5 }} onPress={async () => { if (note?.trim() && await deeds.changes(note)) { setNote(null); setSaid(w.sent); } }} /></View></Sheet>
    </>
  );
}
