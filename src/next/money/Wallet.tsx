/** The wallet: a card of metal with the sum covered until its owner asks, what is inside, what is still to pay, and what happened. The sums are decided in (tabs)/wallet.tsx. */
import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PendingPayment } from '@/features/analytics/api';
import { DUE_CURRENCY, remaining } from '@/features/client/homeModel';
import type { WalletStats } from '@/features/wallet/moneyView';
import type { MoneyItem } from '@/features/wallet/moneyView';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { formatPrice } from '@/utils/format';
import { DIAL } from '../Dial';
import { named, useGo } from '../home/parts';
import { Btn, Choice, F, Field, FIXED, Missing, Pen, Round, Shape, Sheet, T, useLook, type Icon } from '../kit';
import { localeOf } from '../locale';
import { Facts, Line, RoomHead } from '../page';
import { Card } from '../things';
import { useMoneyWords } from '../words/money';
import { Entry, Heed, signed, useShortDay } from './Book';
import { useCash } from './words';

export type WalletView = {
  who: 'client' | 'photographer' | 'organizer'; stats: WalletStats | null; currency: string; loading: boolean; /** The newest answer did not come. */ stale: boolean; again: () => Promise<unknown> | void; stopped?: { why?: string; since?: string }; /** Inside somebody else's workspace: taking money out and the history stay with the owner. */ shared: boolean; out?: () => void; seen: boolean; setSeen: (on: boolean) => void;
  view: 'now' | 'figures' | 'all'; setView: (v: 'now' | 'figures' | 'all') => void; figures: ReactNode; items: MoneyItem[]; recent: MoneyItem[]; itemsBad: boolean; kinds: string[]; kind: string; setKind: (k: string) => void; q: string; setQ: (q: string) => void; older?: () => void; olderBusy: boolean; olderBad: boolean; ways: [string, Icon, string][];
};

export default function Wallet({ s, due }: { s: WalletView; due?: ReactNode }) {
  const w = useMoneyWords(), o = w.wallet, c = useCash(), l = useLook(), { tr } = useSharedT(), safe = useSafeAreaInsets(), go = useGo(), loc = localeOf(useLanguage((x) => x.language)), day = useShortDay(), [pulled, setPulled] = useState(false), [open, setOpen] = useState<MoneyItem | null>(null);
  const pull = async () => { setPulled(true); try { await s.again(); } finally { setPulled(false); } }, money = (n: number) => formatPrice(n, s.currency), sum = (m: MoneyItem) => signed(m.direction, s.seen ? formatPrice(m.amount, m.originalCurrency || s.currency) : '••••'), cards = s.stats?.cards.filter((x) => !x.hidden) ?? [];
  const entry = (m: MoneyItem, i: number) => <Entry key={m.id} top={i > 0} day={day(m.timestamp)} name={tr(m.title)} what={tr(m.tag)} sum={sum(m)} tone={m.direction === 'in' ? 'good' : 'plain'} onPress={() => setOpen(m)} />;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: DIAL + safe.bottom + 50 }} refreshControl={<RefreshControl refreshing={pulled} onRefresh={() => void pull()} tintColor={l.pink} colors={[l.pink]} progressViewOffset={safe.top} />}>
        <RoomHead title={o.title} line={o[s.who]} />
        <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 22 }}>
          {!s.stats ? s.loading ? <><Shape h={190} /><Shape h={60} /><Shape h={60} /></> : <Missing say={o.missing} again={w.again} onAgain={() => void s.again()} /> : <>
            {s.stale && <Heed>{c.old}</Heed>}
            {s.stopped && <Heed><T b>{o.stopped}</T><T>{[s.stopped.why && tr(s.stopped.why), s.stopped.since && o.since(s.stopped.since)].filter(Boolean).join('. ')}</T></Heed>}
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}><View accessible accessibilityLabel={`${s.stats.hero.label}: ${s.seen ? money(s.stats.hero.value) : c.covered}`} style={{ flex: 1 }}><T c={FIXED.onDark}>{s.stats.hero.label}</T><Text maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.bold, fontSize: 40, lineHeight: 47, color: FIXED.white, fontVariant: ['tabular-nums'] }}>{s.seen ? money(s.stats.hero.value) : '••••••'}</Text></View><Round icon={s.seen ? 'eye-off-outline' : 'eye-outline'} label={s.seen ? c.hide : c.show} dark onPress={() => s.setSeen(!s.seen)} /></View>
              {s.stats.pendingChip && <View accessible accessibilityLabel={`${s.stats.pendingChip.label}: ${s.seen ? money(s.stats.pendingChip.value) : c.covered}`}><T k="fine" c={FIXED.onDark}>{s.stats.pendingChip.label}</T><T b c={FIXED.white} style={{ fontSize: 21, lineHeight: 26 }}>{s.seen ? money(s.stats.pendingChip.value) : '••••••'}</T></View>}
              {s.out && <Btn title={o.out} style={{ marginTop: 6 }} onPress={s.out} />}
            </Card>
            <Choice label={c.views} value={s.view} onChange={s.setView} options={s.shared ? [['now', c.now], ['figures', c.months]] : [['now', c.now], ['figures', c.months], ['all', c.all]]} />
            {s.view === 'figures' ? s.seen ? <View style={{ marginHorizontal: -20 }}>{s.figures}</View> : <Btn title={c.show} icon="eye-outline" tone="line" onPress={() => s.setSeen(true)} /> : s.view === 'all' ? <View style={{ gap: 14 }}>
              <Field label={w.search} value={s.q} onChange={s.setQ} icon="search" autoCorrect={false} />
              {s.kinds.length > 2 && <Choice label={w.filter} value={s.kind} onChange={s.setKind} options={s.kinds.map((k) => [k, tr(k)])} />}
              {s.itemsBad ? <Missing say={w.missing} again={w.again} onAgain={() => void s.again()} /> : !s.items.length ? <T c={l.soft}>{s.q.trim() || s.kind !== 'All' ? `${w.no}. ${w.noLine}` : c.none}</T> : <View>{s.items.map(entry)}</View>}
              {s.olderBad && <T accessibilityRole="alert" c={l.red}>{c.olderBad}</T>}{s.older && <Btn title={c.more} tone="line" small busy={s.olderBusy} onPress={s.older} />}
            </View> : <>
              {due}
              {cards.length > 0 && <View style={{ gap: 6 }}><Pen text={o.inside} k="h2" />{cards.map((x, i) => <View key={x.label} accessible accessibilityLabel={`${x.label}: ${s.seen ? money(x.value) : c.covered}`} style={{ flexDirection: 'row', gap: 14, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: l.rule }}><T style={{ flex: 1, fontSize: 18 }}>{x.label}</T><T b style={{ fontSize: 18, fontVariant: ['tabular-nums'] }}>{s.seen ? money(x.value) : '••••••'}</T></View>)}</View>}
              {s.shared ? <T c={l.soft}>{o.shared}</T> : <>
                <View style={{ gap: 4 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Pen text={c.latest} k="h2" />{s.recent.length > 0 && <Btn title={c.seeAll} tone="text" small onPress={() => s.setView('all')} />}</View>{s.itemsBad ? <T accessibilityRole="alert">{w.missing}</T> : !s.recent.length ? <T c={l.soft}>{c.none}</T> : s.recent.map(entry)}</View>
                <View>{s.ways.map(([word, icon, to], i) => <Line key={to} top={i > 0} icon={icon} title={word} onPress={() => go(to)} />)}</View>
              </>}
            </>}
          </>}
        </View>
      </ScrollView>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? tr(open.title) : ''} closeLabel={w.again} fit>{open ? <View style={{ paddingHorizontal: 20, paddingBottom: safe.bottom + 20, gap: 12 }}><T k="h1" part c={open.direction === 'in' ? l.good : l.ink}>{sum(open)}</T><Facts list={[[w.payroll.cols[0], new Date(open.timestamp).toLocaleString(loc, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })], [w.payroll.cols[1], open.subtitle ?? ''], [w.payroll.cols[2], tr(open.tag)]]} /></View> : null}</Sheet>
    </View>
  );
}

/** What a client still has to pay, each with its own button. */
export function StillToPay({ list, loading, bad, again, pay, seen }: { list: PendingPayment[]; loading: boolean; bad: boolean; again: () => void; pay: (p: PendingPayment) => void; seen: boolean }) {
  const w = useMoneyWords(), c = useCash(), day = useShortDay();
  if (loading) return <Shape h={90} />;
  if (bad) return <Missing say={w.missing} again={w.again} onAgain={again} />;
  if (!list.length) return null;
  return <View style={{ gap: 4 }}><Pen text={w.paid.due} k="h2" />{list.map((p, i) => <Entry key={p.id} top={i > 0} day={p.dueDate ? c.due(day(p.dueDate.slice(0, 10))) : ''} name={named(p.eventName)} what={named(p.photographerName)} sum={seen ? formatPrice(remaining(p), DUE_CURRENCY) : '••••'} state={p.status === 'failed' ? c.failed : p.status === 'partially_paid' ? c.rest : undefined} tone={p.status === 'failed' ? 'bad' : 'wait'} deed={p.status === 'failed' ? c.retry : c.pay} onDeed={() => pay(p)} />)}</View>;
}
