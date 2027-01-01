/** Who said yes to an event that was sent out: their faces first, one of them close up, and the price that is agreed on. What the server is told is decided in event/candidates.tsx. */
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useContractFirst } from '@/features/deal/contractFirst';
import { CountdownText, SMART_TIER_ORDER, TIER_META, TIER_META_I18N, smartTierOf } from '@/features/hybrid/hybridUi';
import { candidateChargingSummary, type PricedPackageItem } from '@/features/hybrid/offerPresentation';
import type { CandidateSummary, CandidatesResponse } from '@/features/hybrid/types';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { real } from '../deal/draft';
import { named, useGo } from '../home/parts';
import { Btn, F, feel, FIXED, Missing, Pen, Print, Shape, Sheet, T, useLook } from '../kit';
import { localeOf } from '../locale';
import { Block, Page } from '../page';
import { dayOf } from '../things';
import { useAnswerWords } from '../words/answers';
import { useBookingWords, useSignFirst } from '../words/booking';

export type AnswersView = {
  data: CandidatesResponse | null; loading: boolean; booked: boolean; active: boolean; error: string | null; again: () => Promise<unknown> | void; budget: number | null;
  detail: CandidateSummary | null; setDetail: (c: CandidateSummary | null) => void; choosing: CandidateSummary | null; choose: (c: CandidateSummary) => void; stop: () => void;
  packages: PricedPackageItem[]; waiting: boolean; /** They said yes to the client's own price. Otherwise nobody may hold them to it. */ offerAccepted: boolean; suggestedId: string | null; nearestId: string | null; pick: string; setPick: (id: string) => void; agreed: number | null; currency: string; firsts: number[]; first: number; setFirst: (n: number) => void; confirm: () => void; busy: boolean;
  /** Only when a payment is open right now. */ pay?: () => void; openEvent: () => void; repost?: () => void; direct?: () => void; switching: boolean;
};
const FEW = 4;

export default function Answers({ s }: { s: AnswersView }) {
  const w = useAnswerWords(), l = useLook(), { tr } = useSharedT(), language = useLanguage((x) => x.language), { width: W } = useWindowDimensions(), [open, setOpen] = useState<string[]>([]);
  const d = s.data, list = d?.candidates ?? [], tier = (k: (typeof SMART_TIER_ORDER)[number]) => (language === 'en' ? TIER_META[k] : TIER_META_I18N[language][k] ?? TIER_META[k]);
  const kind = (c: CandidateSummary) => [c.photographerType === 'STUDIO' ? w.studio : w.single, c.primarySpecialty && tr(c.primarySpecialty), c.distanceLabel || named(c.city ?? '')].filter(Boolean).join(', ');
  const cost = (c: CandidateSummary) => { const x = candidateChargingSummary(c, s.budget); return x.amount == null ? null : { sum: real(x.amount, x.currency), line: x.isSuggestedPackage ? w.suggests(x.packageName ? named(x.packageName) : '') : w.takes }; };
  const counts = d ? ([[list.length, w.yes], [d.pendingCount ?? 0, w.thinking], [d.declinedCount ?? 0, w.passed], [(d.expiredCount ?? 0) + (d.noLongerAvailableCount ?? 0), w.late]] as [number, (n: number) => string][]).filter(([n]) => n > 0).map(([n, say]) => say(n)).join(' · ') : '';
  const title = !d || list.length ? w.title : s.booked ? w.booked : s.active ? w.waiting : w.over, when = d?.eventDate ? dayOf(d.eventDate).toLocaleDateString(localeOf(language), { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const face = (c: CandidateSummary, size: number) => (c.avatar ? <Print src={c.avatar} w={size} h={Math.round(size * 1.14)} edge={Math.max(3, Math.round(size / 18))} /> : <View style={{ width: size, height: Math.round(size * 1.14), alignItems: 'center', justifyContent: 'center', borderRadius: 4, backgroundColor: l.hollow }}><T k="h2" part>{named(c.name).slice(0, 1)}</T></View>);
  const best = list.length ? SMART_TIER_ORDER.flatMap((k) => list.filter((c) => smartTierOf(c) === k))[0] : null;
  const big = (c: CandidateSummary) => { const x = cost(c); return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${w.look(named(c.name))}. ${kind(c)}${x ? `. ${x.sum}, ${x.line}` : ''}`} onPress={() => { feel(); s.setDetail(c); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 20, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ transform: [{ rotate: '-3deg' }] }}>{face(c, W * 0.38)}</View><View style={{ flex: 1, gap: 3 }}><T k="h2" part>{named(c.name)}</T><T c={l.soft}>{kind(c)}</T>{x && <><T k="h3" accessibilityRole="none" style={{ marginTop: 6 }}>{x.sum}</T><T c={l.soft}>{x.line}</T></>}</View>
    </Pressable>); };
  const row = (c: CandidateSummary, i: number) => { const x = cost(c); return (
    <Pressable key={c.candidateId} accessibilityRole="button" accessibilityLabel={`${w.look(named(c.name))}. ${kind(c)}${x ? `. ${x.sum}, ${x.line}` : ''}`} onPress={() => { feel(); s.setDetail(c); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: l.rule, opacity: pressed ? 0.7 : 1 })}>{face(c, 62)}<View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{named(c.name)}</T><T c={l.soft}>{kind(c)}</T>{x && <T><T b>{x.sum}</T>{`  ${x.line}`}</T>}</View><Ionicons name="chevron-forward" size={20} color={l.soft} /></Pressable>); };
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: '' }} />
      <Page onRefresh={s.again}>
        <View style={{ gap: 6, paddingTop: 8 }}><Pen text={title} />{d && <T c={l.soft}>{[named(d.eventTitle ?? ''), when].filter(Boolean).join(', ')}</T>}{!!counts && <T b>{counts}</T>}{s.active && !!d?.windowExpiresAt && <T c={l.wait}>{`${w.closes} `}<CountdownText to={d.windowExpiresAt} doneText={w.moment} style={{ fontFamily: F.bold, color: l.wait }} /></T>}</View>
        {s.error && d && <T accessibilityRole="alert" c={l.red} style={{ paddingTop: 12 }}>{tr(s.error)}</T>}
        {!d ? s.loading ? <View style={{ gap: 16, paddingTop: 26 }}><Shape h={190} /><Shape h={84} /><Shape h={84} /></View> : <Missing say={s.error ? tr(s.error) : w.bad} again={w.again} onAgain={() => void s.again()} />
          : list.length ? <>
            {best && <View style={{ paddingTop: 30, gap: 14 }}><View><Pen text={tier(smartTierOf(best)).label} k="h3" /><T c={l.soft}>{tier(smartTierOf(best)).hint}</T></View>{big(best)}</View>}
            {SMART_TIER_ORDER.map((k) => { const all = list.filter((c) => smartTierOf(c) === k && c !== best), more = open.includes(k); return all.length > 0 && (
              <Block key={k} gap={2}>{best && smartTierOf(best) === k ? null : <View><Pen text={tier(k).label} k="h3" /><T c={l.soft}>{tier(k).hint}</T></View>}{(more ? all : all.slice(0, FEW)).map(row)}{all.length > FEW && <Btn title={more ? w.fewer : w.more(all.length - FEW)} tone="text" small style={{ alignSelf: 'flex-start' }} onPress={() => setOpen(more ? open.filter((x) => x !== k) : [...open, k])} />}</Block>); })}
          </>
          : s.booked ? <View style={{ gap: 16, paddingTop: 20 }}><T>{w.bookedLine}</T>{s.pay && <Btn title={w.pay} wide onPress={s.pay} />}<Btn title={w.openEvent} tone={s.pay ? 'line' : 'pink'} wide onPress={s.openEvent} /></View>
          : s.active ? <T style={{ paddingTop: 18, fontSize: 18, lineHeight: 26 }}>{w.waitingLine(d.pendingCount ?? 0)}</T>
          : <View style={{ gap: 16, paddingTop: 20 }}><T style={{ fontSize: 18, lineHeight: 26 }}>{`${d.status === 'MATCHING_FAILED' ? w.overNone : w.overLine} ${w.overNext}`}</T>{s.repost && <Btn title={w.repost} wide onPress={s.repost} />}{s.direct && <Btn title={s.switching ? w.switching : w.direct} tone="line" wide busy={s.switching} onPress={s.direct} />}</View>}
      </Page>
      <Sheet open={!!s.detail} onClose={() => s.setDetail(null)} title={named(s.detail?.name ?? '')} closeLabel={w.close} fit>{s.detail ? <One c={s.detail} s={s} kind={kind(s.detail)} cost={cost(s.detail)} tier={tier(smartTierOf(s.detail))} face={face(s.detail, 104)} /> : null}</Sheet>
      <Sheet open={!!s.choosing} onClose={() => { if (!s.busy) s.stop(); }} title={w.price} closeLabel={w.close} high={0.92}>{s.choosing ? <Price s={s} /> : null}</Sheet>
    </View>
  );
}

function One({ c, s, kind, cost, tier, face }: { c: CandidateSummary; s: AnswersView; kind: string; cost: { sum: string; line: string } | null; tier: { label: string; hint: string }; face: React.ReactNode }) {
  const w = useAnswerWords(), l = useLook(), go = useGo();
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 16 }}>
      <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>{face}<View style={{ flex: 1, gap: 2 }}><T b>{tier.label}</T><T c={l.soft}>{[tier.hint, c.matchScore != null ? w.score(c.matchScore) : ''].filter(Boolean).join('. ')}</T><T>{kind}</T>{!!c.rating && !!c.reviewCount && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="star" size={16} color={l.wait} /><T>{`${c.rating.toFixed(1)} (${c.reviewCount})`}</T></View>}</View></View>
      {!!c.about && <T style={{ fontSize: 18, lineHeight: 25 }}>{c.about}</T>}
      {cost && <View><T k="h2" part>{cost.sum}</T><T c={l.soft}>{cost.line}</T></View>}
      <View><T b>{w.gets}</T><T c={l.soft}>{c.deliveryPolicy === 'PHOTOGRAPHER_PACKAGE' ? `${w.theirs(c.packageDeliveryDays)} ${c.packageDeliveryDescription ?? ''}`.trim() : w.asYou}</T></View>
      <View style={{ gap: 10 }}><Btn title={w.choose} wide onPress={() => s.choose(c)} /><Btn title={w.work} tone="line" wide onPress={() => { s.setDetail(null); go(`/photographer/${c.photographerId}`); }} /></View>
    </ScrollView>
  );
}

function Price({ s }: { s: AnswersView }) {
  const w = useAnswerWords(), l = useLook(), early = useContractFirst(), b = useBookingWords(early), sign = useSignFirst(), own = s.budget != null && s.budget > 0, due = s.agreed != null && s.agreed > 0 ? Math.round((s.agreed * s.first) / 100) : null;
  const bare = (p: PricedPackageItem) => [p.durationHours && w.hours(p.durationHours), p.includedPhotos && w.photos(p.includedPhotos), p.includedVideos && w.videos(p.includedVideos), p.deliveryDays && w.days(p.deliveryDays)].filter(Boolean).join(', ');
  const row = (key: string, name: string, sum: string, line: string, mark: string, shut = false) => { const on = s.pick === key; return (
    <Pressable key={key} disabled={shut} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: shut }} accessibilityLabel={[name, sum, line, mark].filter(Boolean).join(', ')} onPress={() => { feel(); s.setPick(key); }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 14, backgroundColor: l.card, borderWidth: on ? 2 : 1, borderColor: on ? l.pink : l.edge, opacity: shut ? 0.55 : 1 }}><Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? l.pinkInk : l.mute} style={{ marginTop: 2 }} /><View style={{ flex: 1, gap: 1 }}><View style={{ flexDirection: 'row', gap: 10 }}><T b style={{ flex: 1, fontSize: 18 }}>{name}</T><T b style={{ fontSize: 18 }}>{sum}</T></View>{!!line && <T c={l.soft}>{line}</T>}{!!mark && <T b c={l.good}>{mark}</T>}</View></Pressable>); };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 18 }}>
        <T c={l.soft}>{early ? sign.today + ': ' + sign.nothing : w.priceLine}</T>
        <View accessibilityRole="radiogroup" accessibilityLabel={w.price.replace(/[{}]/g, '')} style={{ gap: 10 }}>
          {s.waiting && !s.packages.length ? <><Shape h={80} /><Shape h={80} /></> : s.packages.map((p) => row(p.id, named(p.name), p.price != null ? real(p.price, p.currency ?? 'RWF') : '', bare(p), [p.id === s.suggestedId ? w.suggested : '', p.id === s.nearestId ? w.near : ''].filter(Boolean).join('. ')))}
          {!s.waiting && !s.packages.length && <T>{w.none}</T>}
          {own && row('CLIENT_OFFER', w.offer, real(s.budget!, 'RWF'), s.offerAccepted ? w.offerYes : w.offerNo, '', !s.offerAccepted)}
        </View>
        <View style={{ gap: 10 }}><T k="h3">{w.first}</T><View accessibilityRole="radiogroup" accessibilityLabel={w.first} style={{ flexDirection: 'row', gap: 8 }}>{s.firsts.map((p) => { const on = s.first === p; return (
          <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { feel(); s.setFirst(p); }} style={{ flex: 1, minHeight: 92, padding: 12, borderRadius: 14, backgroundColor: on ? FIXED.paper : l.card, borderWidth: on ? 2 : 1, borderColor: on ? l.pink : l.edge }}><T k="h3" accessibilityRole="none" c={on ? FIXED.paperInk : l.ink}>{`${p}%`}</T>{s.agreed != null && <T k="fine" b c={on ? FIXED.paperInk : l.ink}>{real(Math.round((s.agreed * p) / 100), s.currency)}</T>}<T k="fine" c={on ? FIXED.paperSoft : l.soft}>{p === 100 ? w.full : w.rest}</T></Pressable>); })}</View></View>
        <View style={{ flexDirection: 'row', gap: 10 }}><Ionicons name="shield-checkmark-outline" size={22} color={l.good} /><T style={{ flex: 1 }} c={l.soft}>{early ? w.safe : `${w.safe} ${w.about}`}</T></View>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderColor: l.rule }}><Btn wide busy={s.busy || s.waiting} title={s.busy ? w.going : early ? b.payNow('') : due != null ? w.go(real(due, s.currency)) : w.goBare(s.first)} onPress={s.confirm} /></View>
    </View>
  );
}
