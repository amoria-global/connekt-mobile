/** Events somebody hosts and streams themselves. The same posters as everywhere, with one button: go live. */
import { useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import type { EventItem } from '@/features/events/types';
import type { HostedBucket } from '@/features/hosting/hostFlow';
import type { PublishAction, UnpublishImpact } from '@/features/hosting/publishFlow';
import { sayFor } from '@/features/wishes/naming';
import { named } from '../home/parts';
import { Ask, Btn, Choice, Missing, Nothing, Pen, Shape, T, useLook } from '../kit';
import { Dots, Page, Poster, Red, useWhen } from '../page';
import { useLiveWords } from '../words/live';
import { useAirWords } from './words';

type Row = { event: EventItem; live: boolean; over: boolean; soon: boolean; hidden: boolean; canGo: boolean; listing: 'PENDING' | 'APPROVED' | 'REJECTED' | null; action: PublishAction; invites?: boolean };
export type HostedView = {
  may: boolean | null; why?: 'role' | 'yet'; mayBad: boolean; askMay: () => void; tab: HostedBucket; setTab: (t: HostedBucket) => void; counts: Record<HostedBucket, number>; rows: Row[] | null; bad: boolean; again: () => Promise<unknown> | void; make: () => void;
  open: (e: EventItem) => void; go: (e: EventItem) => void; wishes: (e: EventItem) => void; impact: (e: EventItem) => Promise<UnpublishImpact | undefined>; hide: (e: EventItem) => Promise<void>; show: (e: EventItem) => Promise<void>;
};

export default function Hosted({ s }: { s: HostedView }) {
  const w = useLiveWords(), m = w.mine, a = useAirWords(), l = useLook(), when = useWhen(), [ask, setAsk] = useState<EventItem | null>(null), [hit, setHit] = useState<UnpublishImpact | undefined>(), [busy, setBusy] = useState(false), [bad, setBad] = useState<string | null>(null);
  const run = async (id: string, f: () => Promise<void>) => { setBusy(true); setBad(null); try { await f(); setAsk(null); } catch { setBad(id); setAsk(null); } finally { setBusy(false); } };
  const sure = (e: EventItem) => { setHit(undefined); setBad(null); setAsk(e); void s.impact(e).then(setHit).catch(() => undefined); }, struck = a.affected(hit?.bookings ?? 0, hit?.ticketsSold ?? 0);
  if (s.mayBad) return <Page onRefresh={s.askMay}><Stack.Screen options={{ title: '' }} /><Missing say={m.missing} again={w.again} onAgain={s.askMay} /></Page>;
  if (s.may === false) return <Page><Stack.Screen options={{ title: '' }} /><Nothing title={m.noHost} line={s.why === 'role' ? m.noHostRole : m.noHostYet} /></Page>;
  return (
    <>
      <Page onRefresh={s.again} foot={s.may ? <Btn title={m.make} icon="add" wide tone={s.rows?.some((r) => r.canGo) ? 'navy' : 'pink'} onPress={s.make} /> : undefined}>
        <Stack.Screen options={{ title: '' }} />
        <View style={{ gap: 6, paddingTop: 8, paddingBottom: 18 }}><Pen text={m.title} /><T c={l.soft}>{m.line}</T></View>
        <Choice<HostedBucket> label={m.which} value={s.tab} onChange={s.setTab} options={(['upcoming', 'live', 'ended'] as const).map((k) => [k, m.tabs[k], s.counts[k] || undefined])} />
        {s.bad && !s.rows ? <Missing say={m.missing} again={w.again} onAgain={() => void s.again()} /> : !s.rows || s.may === null ? <View style={{ gap: 16, paddingTop: 22 }}><Shape h={260} /><Shape h={260} /></View>
          : !s.rows.length ? <Nothing title={m.empty[s.tab]} line={m.emptyLine[s.tab]} /> : s.rows.map((r) => {
            const e = r.event, name = named(e.title), say = sayFor(e), state = r.live ? '' : r.over ? m.over : r.soon ? m.soon : '', list = r.hidden ? m.hidden : r.listing === 'APPROVED' ? a.onPage : r.listing === 'REJECTED' ? a.offPage : r.listing === 'PENDING' ? a.review : '';
            return (
              <View key={e.id} style={{ paddingTop: 24, gap: 12 }}>
                <Poster height={r.over ? 190 : 250} src={e.coverImage} name={name} date={e.eventDate?.slice(0, 10)} live={r.live ? m.onAir : undefined} small={state} line={[(e.startTime ?? '').slice(0, 5), named(e.location)].filter(Boolean).join(', ')} label={`${a.see}: ${name}, ${when(e.eventDate, undefined, true)}`} onPress={() => s.open(e)} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>{!!list && <T b={r.hidden} c={r.hidden || r.listing === 'PENDING' ? l.wait : r.listing === 'REJECTED' ? l.red : l.soft}>{list}</T>}{bad === e.id && <T accessibilityRole="alert" c={l.red}>{a.bad}</T>}</View>
                  {r.canGo && <Red title={r.live ? m.back : m.go} onPress={() => s.go(e)} />}
                  <Dots name={name} deeds={[{ word: a.see, icon: 'arrow-forward', go: () => s.open(e) }, { word: say(m.wishes), icon: 'chatbubbles-outline', go: () => s.wishes(e) }, r.action.kind === 'unpublish' && { word: m.hide, icon: 'eye-off-outline', go: () => sure(e) }, r.action.kind === 'republish' && { word: m.show, icon: 'eye-outline', off: busy, go: () => void run(e.id, () => s.show(e)) }, r.action.kind === 'blocked' && { word: m.stopFirst, icon: 'radio-outline', off: true, go: () => {} }]} />
                </View>
              </View>
            );
          })}
      </Page>
      <Ask open={!!ask} title={m.sure} line={[sayFor(ask)(m.sureLine), struck].filter(Boolean).join(' ')} yes={busy ? m.hiding : m.yes} no={w.cancel} busy={busy} onYes={() => { if (ask) void run(ask.id, () => s.hide(ask)); }} onClose={() => setAsk(null)} />
    </>
  );
}
