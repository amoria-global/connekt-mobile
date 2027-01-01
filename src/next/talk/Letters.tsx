/** Messages: who wrote, what they said last, and a way to write first. Which people there are and what is new is decided in (tabs)/inbox.tsx. */
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ChatContact, Conversation } from '@/features/inbox/api';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { DIAL } from '../Dial';
import { named } from '../home/parts';
import { Btn, Choice, feel, Field, FIXED, Missing, Nothing, Shape, Sheet, T, useLook } from '../kit';
import { localeOf } from '../locale';
import { Dots, RoomHead } from '../page';
import { capital, dayOf } from '../things';
import { useTalkWords } from '../words/talk';
import Face from './Face';
import { usePhoneTalk } from './words';

/** "09:12" today, "Tue" this week, "3 Dec" before that. */
export function shortWhen(d: string | undefined, loc: string, now = new Date()): string {
  const at = d ? dayOf(d) : null;
  if (!at || Number.isNaN(at.getTime())) return '';
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5);
  return days <= 0 ? at.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }) : days < 7 ? capital(at.toLocaleDateString(loc, { weekday: 'short' })) : at.toLocaleDateString(loc, { day: 'numeric', month: 'short' });
}

export type LettersView = {
  all: Conversation[]; list: Conversation[]; loading: boolean; failed: boolean; again: () => Promise<unknown> | void; q: string; setQ: (q: string) => void; fresh: boolean; setFresh: (on: boolean) => void; unread: number; readAll: () => void; open: (c: Conversation) => void;
  writing: boolean; setWriting: (on: boolean) => void; people: ChatContact[]; loadingPeople: boolean; who: string; setWho: (q: string) => void; worked: boolean; setWorked: (on: boolean) => void; write: (p: ChatContact) => void;
};

export default function Letters({ s }: { s: LettersView }) {
  const w = useTalkWords(), i = w.inbox, p = usePhoneTalk(), l = useLook(), { tr } = useSharedT(), safe = useSafeAreaInsets(), loc = localeOf(useLanguage((x) => x.language)), [pulled, setPulled] = useState(false), some = s.all.length > 0;
  const pull = async () => { setPulled(true); try { await s.again(); } finally { setPulled(false); } };
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: DIAL + safe.bottom + 90 }} refreshControl={<RefreshControl refreshing={pulled} onRefresh={() => void pull()} tintColor={l.pink} colors={[l.pink]} progressViewOffset={safe.top} />}>
        <RoomHead title={i.title}>{s.unread > 0 && <Dots name={i.title.replace(/[{}]/g, '')} deeds={[{ word: p.readAll, icon: 'checkmark-done', go: s.readAll }]} />}</RoomHead>
        <View style={{ paddingHorizontal: 20, paddingTop: 14, gap: 14 }}>
          {(s.all.length > 6 || !!s.q) && <Field label={i.find} value={s.q} onChange={s.setQ} icon="search" autoCorrect={false} />}
          {some && (s.unread > 0 || s.fresh) && <Choice label={i.which} value={s.fresh ? 'new' : 'all'} onChange={(v) => s.setFresh(v === 'new')} options={[['all', i.all], ['new', i.unread, s.unread || undefined]]} />}
          {!some ? s.loading ? <><Shape h={70} /><Shape h={70} /><Shape h={70} /></> : s.failed ? <Missing say={i.missing} again={w.again} onAgain={() => void s.again()} /> : <Nothing title={i.none} line={i.noneLine}><Btn title={i.new} onPress={() => s.setWriting(true)} /></Nothing>
            : !s.list.length ? <T c={l.soft}>{s.q.trim() ? i.noMatch : i.noUnread}</T>
            : <View>{s.list.map((c, n) => { const fresh = c.unreadCount > 0, name = named(c.name) || i.somebody, last = c.lastMessageType === 'removed' ? i.removed : c.lastMessage || i.empty, when = shortWhen(c.timestamp, loc); return (
              <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={[name, fresh ? i.waiting(c.unreadCount) : '', last, when].filter(Boolean).join(', ')} onPress={() => { feel(); s.open(c); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, borderTopWidth: n ? 1 : 0, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}>
                <View><Face name={name} src={c.avatar} size={56} />{c.isOnline && <View style={{ position: 'absolute', right: 1, bottom: 1, width: 15, height: 15, borderRadius: 8, borderWidth: 2.5, borderColor: l.page, backgroundColor: l.good }} />}</View>
                <View style={{ flex: 1, gap: 1 }}><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}><T b numberOfLines={1} style={{ flex: 1, fontSize: 18 }}>{name}</T><T k="fine" b={fresh} c={fresh ? l.pinkInk : l.soft}>{when}</T></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T b={fresh} c={fresh ? l.ink : l.soft} numberOfLines={2} style={{ flex: 1 }}>{last}</T>{fresh && <View style={{ minWidth: 24, minHeight: 24, paddingHorizontal: 7, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: l.pink }}><T k="fine" b c={FIXED.white}>{c.unreadCount > 99 ? '99+' : String(c.unreadCount)}</T></View>}</View></View>
              </Pressable>); })}</View>}
        </View>
      </ScrollView>
      {some && <View pointerEvents="box-none" style={{ position: 'absolute', right: 18, bottom: DIAL + safe.bottom + 26 }}><Btn title={i.new} icon="create-outline" onPress={() => s.setWriting(true)} /></View>}
      <Sheet open={s.writing} onClose={() => s.setWriting(false)} title={i.who} closeLabel={w.close} high={0.9}>
        <View style={{ paddingHorizontal: 20, gap: 12 }}><Field label={i.findWho} value={s.who} onChange={s.setWho} icon="search" autoCorrect={false} /><Choice label={i.who.replace(/[{}]/g, '')} value={s.worked ? 'worked' : 'all'} onChange={(v) => s.setWorked(v === 'worked')} options={[['all', p.everybody], ['worked', p.worked]]} /></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: safe.bottom + 24 }}>
          {s.loadingPeople && !s.people.length ? <View style={{ gap: 12, paddingTop: 8 }}><Shape h={60} /><Shape h={60} /></View> : !s.people.length ? <T c={l.soft} style={{ paddingTop: 10 }}>{s.who.trim() ? i.noMatch : i.noOne}</T>
            : s.people.map((c, n) => <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={[named(c.name), c.category && tr(c.category)].filter(Boolean).join(', ')} onPress={() => { feel(); s.write(c); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, borderTopWidth: n ? 1 : 0, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}><Face name={named(c.name)} src={c.avatar} size={48} /><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{named(c.name)}</T>{!!c.category && <T c={l.soft}>{tr(c.category)}</T>}</View></Pressable>)}
        </ScrollView>
      </Sheet>
    </View>
  );
}
