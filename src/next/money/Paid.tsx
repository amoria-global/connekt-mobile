/** What somebody paid, every transaction, the payroll report, and one payment as the paper it is. What may be paid is decided in the pages. */
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { formatMoney, formatPrice } from '@/utils/format';
import type { GiftPayment, PaymentRecord, StreamingPayment } from '@/features/payments/api';
import type { PaymentsSummary } from '@/features/payments/summary';
import type { Movement } from '@/features/wallet/api';
import { useSharedT } from '@/i18n/sharedStrings';
import { named, useGo } from '../home/parts';
import { Btn, Choice, Field, FIXED, Missing, Nothing, Pen, Shape, T, useLook } from '../kit';
import { Block, Page } from '../page';
import { useMoneyWords } from '../words/money';
import { Entry, Figures, Heed, signed, useShortDay, type Tone } from './Book';
import { useCash } from './words';

type Kind = 'paid' | 'pending' | 'failed' | 'unfinished';
const TONE: Record<Kind, Tone> = { paid: 'good', pending: 'wait', failed: 'bad', unfinished: 'plain' };
export type PaidView = {
  organizer: boolean; part: 'events' | 'streaming' | 'gifts'; setPart: (p: 'events' | 'streaming' | 'gifts') => void; loading: boolean; bad: boolean; again: () => Promise<unknown> | void; list: PaymentRecord[] | null; total: number; kindOf: (p: PaymentRecord) => Kind; owed: (p: PaymentRecord) => boolean; kind: 'all' | 'paid' | 'pending' | 'failed'; setKind: (k: 'all' | 'paid' | 'pending' | 'failed') => void; counts: Record<'all' | 'paid' | 'pending' | 'failed', number>;
  sums: PaymentsSummary | null; /** Only the newest page is counted. */ partial: boolean; pay: (p: PaymentRecord) => void; asking: boolean; tickets: StreamingPayment[]; ticketSum: string; gifts: GiftPayment[]; giftSum: string; out: () => void;
};
/** A bare phone number keeps its first and last three digits. */
export const giver = (raw?: string) => (raw && /^\d{9,}$/.test(raw.replace(/[+\s]/g, '')) ? raw.replace(/(\d{3})\d+(\d{3})$/, '$1••••$2') : raw ?? '');

export default function Paid({ s }: { s: PaidView }) {
  const w = useMoneyWords(), c = useCash(), l = useLook(), go = useGo(), { tr } = useSharedT(), day = useShortDay(), one = s.sums?.totals.length === 1 ? s.sums.totals[0] : null, open = s.sums?.totals.filter((t) => t.pending > 0) ?? [], clear = !!s.list && s.total > 0 && !open.length && !s.organizer;
  const done = (x: string) => /completed|paid|success/i.test(x), wait = <View style={{ gap: 14, paddingTop: 24 }}><Shape h={90} /><Shape h={64} /><Shape h={64} /></View>, miss = <Missing say={w.missing} again={w.again} onAgain={() => void s.again()} />;
  return (
    <Page onRefresh={s.again}>
      <Stack.Screen options={{ title: '' }} />
      <View style={{ gap: 6, paddingTop: 8 }}><Pen text={s.organizer ? w.taken.title : clear ? w.paid.clear : w.paid.title} /><T c={l.soft}>{s.organizer ? w.taken.line : clear ? w.paid.clearLine : w.paid.line}</T></View>
      {s.organizer && <View style={{ paddingTop: 16 }}><Choice label={c.views} value={s.part} onChange={s.setPart} options={[['events', c.bookings], ['streaming', c.tickets], ['gifts', c.gifts]]} /></View>}
      {s.part === 'events' ? <>
        {s.sums && s.sums.totals.length > 0 && <View style={{ paddingTop: 22, gap: 16 }}>
          {open.length > 0 && <Heed><T b style={{ fontSize: 20 }}>{`${w.paid.due}: ${open.map((t) => (one ? formatPrice(t.pending, t.currency) : formatMoney(t.pending, t.currency))).join(' + ')}`}</T><T c={l.soft}>{c.keep}</T></Heed>}
          {one ? <Figures list={[[w.sums.paid, formatPrice(one.paid, one.currency)], [w.sums.all, formatPrice(one.total, one.currency)]]} /> : <View style={{ gap: 8 }}><T c={l.soft}>{c.several}</T><Figures list={s.sums.totals.map((t) => [t.currency, formatMoney(t.total, t.currency)])} /></View>}
          {(s.sums.uncounted > 0 || s.partial) && <T k="fine" c={l.soft}>{[s.partial && c.latestOnly(s.total), s.sums.uncounted > 0 && c.left(s.sums.uncounted)].filter(Boolean).join(' ')}</T>}
        </View>}
        {!s.list ? s.loading ? wait : miss : !s.total ? <Nothing title={w.none} line={w.noneLine} /> : <Block title={w.history} gap={6}>
          <Choice label={w.filter} value={s.kind} onChange={s.setKind} options={(['all', 'pending', 'paid', 'failed'] as const).filter((k) => k === 'all' || k === s.kind || s.counts[k] > 0).map((k) => [k, k === 'all' ? c.all : c.state[k], s.counts[k]])} />
          {!s.list.length ? <T c={l.soft} style={{ paddingTop: 12 }}>{w.noLine}</T> : <View style={{ paddingTop: 6 }}>{s.list.map((p, i) => { const k = s.kindOf(p), pays = k === 'pending' || (k === 'failed' && s.owed(p)); return <Entry key={p.id} top={i > 0} day={day(p.createdAt)} name={named(p.title)} what={p.paymentType ? tr(human(p.paymentType)) : ''} sum={p.amount != null ? formatPrice(p.amount, p.currency) : c.unknown} state={c.state[k]} tone={TONE[k]} onPress={() => go(`/payment/${p.id}`)} deed={pays ? (k === 'failed' ? c.retry : c.pay) : undefined} busy={s.asking} onDeed={() => s.pay(p)} />; })}</View>}
        </Block>}
      </> : s.part === 'streaming' ? <Earned title={w.streams} sum={s.ticketSum} none={w.streamsNone} s={s} wait={wait} miss={miss}>{s.tickets.map((p, i) => <Entry key={p.id} top={i > 0} day={day(p.date)} name={named(p.viewerName) || c.nobody} what={named(p.eventTitle)} sum={formatPrice(p.amount, p.currency)} state={done(p.status) ? c.state.paid : c.state.pending} tone={done(p.status) ? 'good' : 'wait'} />)}</Earned>
        : <Earned title={w.gifts} line={w.share} sum={s.giftSum} none={w.giftsNone} s={s} wait={wait} miss={miss}>{s.gifts.map((g, i) => <Entry key={g.id} top={i > 0} day={day(g.date)} name={giver(g.customerPhone) || c.nobody} what={[named(g.eventTitle), g.giftMessage && `“${g.giftMessage}”`].filter(Boolean).join(' · ')} sum={formatPrice(g.netAmount, g.currency)} state={done(g.status) ? c.state.paid : c.state.pending} tone={done(g.status) ? 'good' : 'wait'} />)}</Earned>}
    </Page>
  );
}
function Earned({ title, line, sum, none, s, wait, miss, children }: { title: string; line?: string; sum: string; none: string; s: PaidView; wait: React.ReactNode; miss: React.ReactNode; children: React.ReactNode[] }) {
  const w = useMoneyWords(), l = useLook();
  return <Block title={title} gap={8}>{s.loading && !children.length ? wait : s.bad && !children.length ? miss : <><T k="h1" part>{sum}</T>{!!line && <T c={l.soft}>{line}</T>}<Btn title={w.withdraw} small style={{ marginVertical: 8 }} onPress={s.out} />{children.length ? <View>{children}</View> : <T c={l.soft}>{none}</T>}</>}</Block>;
}
export const human = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace(/_/g, ' ') : '');

/** Every transaction, newest first. */
export function Moves({ s }: { s: { list: Movement[] | null; nameOf: (m: Movement) => string; loading: boolean; again: () => Promise<unknown> | void; q: string; setQ: (q: string) => void; kinds: [string, string][]; kind: string; setKind: (k: string) => void; older?: () => void; olderBusy: boolean; olderBad: boolean } }) {
  const w = useMoneyWords(), c = useCash(), l = useLook(), { tr } = useSharedT(), day = useShortDay(), looking = !!s.q.trim() || s.kind !== 'all';
  return (
    <Page onRefresh={s.again}>
      <Stack.Screen options={{ title: '' }} />
      <View style={{ gap: 6, paddingTop: 8 }}><Pen text={w.book.title} /><T c={l.soft}>{w.book.line}</T></View>
      {!s.list ? s.loading ? <View style={{ gap: 14, paddingTop: 24 }}><Shape h={64} /><Shape h={64} /><Shape h={64} /></View> : <Missing say={w.missing} again={w.again} onAgain={() => void s.again()} /> : !s.list.length && !looking ? <Nothing title={w.none} line={w.noneLine} /> : <View style={{ paddingTop: 18, gap: 14 }}>
        <Field label={w.search} value={s.q} onChange={s.setQ} icon="search" autoCorrect={false} /><Choice label={w.filter} value={s.kind} onChange={s.setKind} options={s.kinds} />
        {!s.list.length ? <T c={l.soft}>{`${w.no}. ${w.noLine}`}</T> : <View>{s.list.map((m, i) => <Entry key={m.id} top={i > 0} day={day(m.createdAt)} name={tr(s.nameOf(m))} sum={signed(m.direction === 'in' ? 'in' : 'out', formatPrice(Math.abs(m.amount), m.currency))} />)}</View>}
        {s.olderBad && <T accessibilityRole="alert" c={l.red}>{c.olderBad}</T>}{s.older && <Btn title={c.more} tone="line" small busy={s.olderBusy} onPress={s.older} />}
      </View>}
    </Page>
  );
}

/** What was earned, for the books. A figure nobody sent is not a zero. */
export function Payroll({ s }: { s: { loading: boolean; bad: boolean; again: () => Promise<unknown> | void; currency?: string; figures: { key: string; value: number | null }[]; list: { id: string; date?: string; description?: string; type?: string; amount: number; status?: string; tone?: string }[] | null } }) {
  const w = useMoneyWords(), p = w.payroll, c = useCash(), l = useLook(), { tr } = useSharedT(), day = useShortDay(), name: Record<string, string> = { total: w.sums.all, paid: w.sums.paid, pending: w.sums.open };
  return (
    <Page onRefresh={s.again}>
      <Stack.Screen options={{ title: '' }} />
      <View style={{ gap: 6, paddingTop: 8 }}><Pen text={p.title} /><T c={l.soft}>{w.work.line}</T></View>
      {s.loading ? <View style={{ gap: 14, paddingTop: 24 }}><Shape h={70} /><Shape h={64} /><Shape h={64} /></View> : s.bad ? <Missing say={p.missing} again={w.again} onAgain={() => void s.again()} /> : <View style={{ paddingTop: 22, gap: 26 }}>
        <Figures list={s.figures.map((f) => [name[f.key] ?? f.key, f.value == null ? c.unknown : formatPrice(f.value, s.currency)])} />
        {!s.list ? <Missing say={p.missing} again={w.again} onAgain={() => void s.again()} /> : !s.list.length ? <T c={l.soft}>{p.none}</T> : <View>{s.list.map((e, i) => <Entry key={e.id} top={i > 0} day={day(e.date)} name={named(e.description || (e.type ? tr(human(e.type)) : '')) || w.work.title.replace(/[{}]/g, '')} sum={formatPrice(e.amount, s.currency)} state={e.status ? tr(human(e.status)) : undefined} tone={e.tone === 'error' ? 'bad' : e.tone === 'warning' ? 'wait' : e.tone === 'success' ? 'good' : 'plain'} />)}</View>}
      </View>}
    </Page>
  );
}

/** One payment: a paper receipt that is stamped when it is paid. */
export function Receipt({ s }: { s: { loading: boolean; again: () => Promise<unknown> | void; p: { title: string; type?: string; method?: string; who?: string; day?: string; number?: string; sum?: string; note?: string } | null; paid: boolean; state?: string; pay?: () => void; share: () => void } }) {
  const w = useMoneyWords(), o = w.one, c = useCash(), { tr } = useSharedT(), day = useShortDay(), p = s.p;
  const row = (k: string, v?: string) => (v ? <View key={k} accessible style={{ flexDirection: 'row', gap: 14, paddingVertical: 9, borderTopWidth: 1, borderColor: FIXED.hole }}><T c={FIXED.paperSoft} style={{ width: 112 }}>{k}</T><T b c={FIXED.paperInk} style={{ flex: 1 }}>{v}</T></View> : null);
  return (
    <Page onRefresh={s.again} foot={p && s.pay ? <Btn title={w.paid.pay} wide onPress={s.pay} /> : undefined}>
      <Stack.Screen options={{ title: '' }} />
      {!p ? s.loading ? <View style={{ paddingTop: 12 }}><Shape h={420} /></View> : <Missing say={o.gone} again={w.again} onAgain={() => void s.again()} /> : <View style={{ paddingTop: 12, gap: 22 }}>
        <View style={{ backgroundColor: FIXED.paper, borderRadius: 4, padding: 22, gap: 14, boxShadow: '0 18px 36px -16px rgba(0,0,0,0.6)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Image source={require('../../../assets/images/logo.png')} style={{ width: 40, height: 40, borderRadius: 9 }} /><T b c={FIXED.paperInk} style={{ fontSize: 19 }}>Connekyt</T></View>
          <T k="h2" part c={FIXED.paperInk}>{named(p.title)}</T>
          <View>{[row(o.what, p.type && tr(human(p.type))), row(o.by, p.who && named(p.who)), row(c.method, p.method && human(p.method)), row(o.made, day(p.day, true)), row(o.number, p.number)]}</View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', borderTopWidth: 2, borderStyle: 'dashed', borderColor: FIXED.hole, paddingTop: 14 }}><T c={FIXED.paperSoft}>{s.paid ? o.total : o.open}</T><T k="h1" part c={FIXED.paperInk}>{p.sum ?? c.unknown}</T></View>
          {!!p.note && <T c={FIXED.paperSoft}>{p.note}</T>}
          {s.paid && <View accessible accessibilityLabel={o.stamp} style={{ alignSelf: 'flex-end', marginTop: 4, borderWidth: 3, borderColor: FIXED.stamp, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 4, transform: [{ rotate: '-9deg' }] }}><T b c={FIXED.stamp} style={{ fontSize: 25, lineHeight: 30 }}>{o.stamp}</T></View>}
        </View>
        {!s.paid && !!s.state && <T b>{s.state}</T>}{s.pay && <T>{c.webNote}</T>}
        <Btn title={s.paid ? c.share : c.shareOpen} icon="share-outline" tone="line" wide onPress={s.share} />
      </View>}
    </Page>
  );
}
