/** What happened, day by day. Pressing a line goes straight to what it is about. Reading and removing are decided in notifications.tsx. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import type { AppNotification, NotificationType } from '@/features/notifications/api';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { formatPrice } from '@/utils/format';
import { Ask, Btn, Choice, feel, Missing, Nothing, Pen, Shape, T, useLook, type Icon } from '../kit';
import { localeOf } from '../locale';
import { Dots, Page, showDeeds, type Deed } from '../page';
import { capital, dayOf, THING_WORDS } from '../things';
import { useTalkWords } from '../words/talk';
import { usePhoneTalk } from './words';

const SIGN: Record<NotificationType, Icon> = { payment: 'cash-outline', tip: 'gift-outline', gift: 'gift-outline', bonus: 'gift-outline', streamfee: 'radio-outline', security: 'lock-closed-outline', message: 'chatbubble-outline', album: 'images-outline', review: 'star-outline', event: 'calendar-outline', booking: 'calendar-outline', photobook: 'book-outline', photographer: 'camera-outline' };
const YESTERDAY = { en: 'Yesterday', fr: 'Hier', es: 'Ayer' };
export type NewsView = { all: AppNotification[]; list: AppNotification[]; loading: boolean; failed: boolean; again: () => Promise<unknown> | void; unread: number; kinds: { key: string; label: string; count?: number }[]; kind: string; setKind: (k: string) => void; open: (n: AppNotification) => void; seen: (id: string) => void; readAll: () => void; gone: (n: AppNotification) => void; clearRead: () => void; clearAll: () => void; tryAlert: () => void };

export default function News({ s }: { s: NewsView }) {
  const w = useTalkWords(), n = w.news, p = usePhoneTalk(), l = useLook(), { tr } = useSharedT(), language = useLanguage((x) => x.language), [ask, setAsk] = useState<'read' | 'all' | null>(null), loc = localeOf(language);
  const dayName = (d?: string) => { const at = d ? dayOf(d) : null; if (!at || Number.isNaN(at.getTime())) return ''; const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5); return days <= 0 ? THING_WORDS[language].today : days === 1 ? YESTERDAY[language] : capital(at.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })); };
  const days: { name: string; list: AppNotification[] }[] = [];
  for (const x of s.list) { const name = dayName(x.createdAt); if (days.at(-1)?.name !== name) days.push({ name, list: [] }); days.at(-1)!.list.push(x); }
  const deeds: (Deed | false)[] = [s.unread > 0 && { word: n.readAll, icon: 'checkmark-done', go: s.readAll }, { word: p.alerts, icon: 'notifications-outline', go: s.tryAlert }, s.all.some((x) => x.read) && { word: n.clear, icon: 'trash-outline', go: () => setAsk('read') }, s.all.length > 0 && { word: n.clearAll, icon: 'trash-outline', bad: true, go: () => setAsk('all') }];
  const of = (x: AppNotification): (Deed | false)[] => [!x.read && { word: n.markOne, icon: 'checkmark', go: () => s.seen(String(x.id)) }, { word: n.gone, icon: 'trash-outline', bad: true, go: () => s.gone(x) }];
  const row = (x: AppNotification, j: number) => {
    const title = tr(x.title), body = (x.message || x.body || '').trim(), at = x.createdAt ? new Date(x.createdAt).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }) : '', say = body && body.toLowerCase() !== x.title.toLowerCase() ? tr(body) : '';
    return (
      <View key={String(x.id)} style={{ flexDirection: 'row', alignItems: 'flex-start', borderTopWidth: j ? 1 : 0, borderColor: l.rule }}>
        <Pressable accessibilityRole="button" accessibilityLabel={[x.read ? '' : n.isNew, title, say, at].filter(Boolean).join(', ')} onPress={() => { feel(); s.open(x); }} onLongPress={() => showDeeds(title, of(x))} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', gap: 14, paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ width: 30, alignItems: 'center', paddingTop: 1 }}><Ionicons name={SIGN[x.type] ?? 'notifications-outline'} size={24} color={x.read ? l.mute : l.navy} />{!x.read && <View style={{ position: 'absolute', top: -1, right: 0, width: 10, height: 10, borderRadius: 5, backgroundColor: l.pink }} />}</View>
          <View style={{ flex: 1, gap: 2 }}><T b style={{ fontSize: 18 }}>{title}</T>{!!say && <T c={x.read ? l.soft : l.ink}>{say}</T>}<T k="fine" c={l.soft}>{[at, x.amount ? formatPrice(x.amount) : ''].filter(Boolean).join(' · ')}</T></View>
        </Pressable>
        <View style={{ paddingTop: 6 }}><Dots name={title} deeds={of(x)} /></View>
      </View>
    );
  };
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ headerShown: true, title: '', headerRight: () => <Dots name={n.title.replace(/[{}]/g, '')} deeds={deeds} /> }} />
      <Page onRefresh={s.again}>
        {!s.loading && !s.all.length && !s.failed ? <Nothing title={n.none} line={n.noneLine} /> : <>
          <View style={{ gap: 6, paddingTop: 8 }}><Pen text={n.title} />{!s.loading && !s.failed && <T c={l.soft}>{s.unread > 0 ? n.unread(s.unread) : n.seen}</T>}</View>
          {s.all.length > 0 && <View style={{ paddingTop: 16 }}><Choice label={n.kind} value={s.kind} onChange={s.setKind} options={s.kinds.map((k) => [k.key, k.label, k.count || undefined])} /></View>}
          {s.loading ? <View style={{ gap: 14, paddingTop: 22 }}><Shape h={74} /><Shape h={74} /><Shape h={74} /></View>
            : s.failed && !s.all.length ? <Missing say={n.missing} again={w.again} onAgain={() => void s.again()} />
            : !days.length ? <View style={{ gap: 12, paddingTop: 24 }}><T>{s.kind === 'unread' ? n.seen : n.noKind}</T><Btn title={n.all} tone="line" small onPress={() => s.setKind('all')} /></View>
            : days.map((d, i) => <View key={`${d.name}${i}`} style={{ paddingTop: 26 }}><T k="h3">{d.name}</T>{d.list.map(row)}</View>)}
        </>}
      </Page>
      <Ask open={!!ask} title={ask === 'read' ? n.sureRead : n.sureAll} line={ask === 'read' ? n.sureReadLine : n.sureAllLine} yes={n.yes} no={w.cancel} onClose={() => setAsk(null)} onYes={() => { const k = ask; setAsk(null); if (k === 'read') s.clearRead(); else s.clearAll(); }} />
    </View>
  );
}
