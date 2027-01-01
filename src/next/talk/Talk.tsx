/** A conversation. Loading, sending, blocking and reporting are decided in conversation/[id].tsx. Everything behind a long press also has its button. */
import { useCallback, useRef, useState, type RefObject } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlbumCard } from '@/features/inbox/AlbumCard';
import type { TimelineItem } from '@/features/inbox/albumShare';
import type { Message } from '@/features/inbox/api';
import { useLanguage } from '@/store/language';
import { Ask, Btn, F, feel, FIXED, Missing, Pen, Round, Shape, T, useLook } from '../kit';
import { localeOf } from '../locale';
import { showDeeds } from '../page';
import { useTalkWords } from '../words/talk';
import Face from './Face';
import { usePhoneTalk } from './words';

export type TalkView = {
  name: string; avatar?: string; list: TimelineItem<Message>[]; listRef: RefObject<FlatList<TimelineItem<Message>> | null>; loading: boolean; error: string | null; again: () => void; mine: (m: Message) => boolean; draft: string; setDraft: (s: string) => void; sending: boolean; send: () => void; share?: () => void; profile: () => void; typing: boolean;
  report: (m: Message) => void; /** Answers false when the server did not take it. */ change: (m: Message, text: string) => Promise<boolean>; remove: (m: Message) => Promise<boolean>;
};

export default function Talk({ s }: { s: TalkView }) {
  const w = useTalkWords(), i = w.inbox, p = usePhoneTalk(), l = useLook(), safe = useSafeAreaInsets(), language = useLanguage((x) => x.language), box = useRef<View>(null), field = useRef<TextInput>(null), [off, setOff] = useState(0), [edit, setEdit] = useState<{ m: Message; text: string } | null>(null), [gone, setGone] = useState<Message | null>(null), [busy, setBusy] = useState(false), [wrong, setWrong] = useState('');
  const measure = useCallback(() => { box.current?.measureInWindow((_x, y) => setOff(Math.max(0, Math.round(y)))); }, []);
  const text = edit ? edit.text : s.draft, can = !!text.trim() && !s.sending && !busy, clock = (d?: string) => { const at = d ? new Date(d) : null; return at && !Number.isNaN(at.getTime()) ? at.toLocaleTimeString(localeOf(language), { hour: '2-digit', minute: '2-digit' }) : ''; };
  const go = async () => { if (!can) return; feel(); setWrong(''); if (!edit) { s.send(); return; } if (edit.text.trim() === edit.m.text) { setEdit(null); return; } setBusy(true); const ok = await s.change(edit.m, edit.text.trim()); setBusy(false); if (ok) setEdit(null); else setWrong(p.changed); };
  const take = async () => { if (!gone) return; setBusy(true); const ok = await s.remove(gone); setBusy(false); setGone(null); setWrong(ok ? '' : p.removed); };
  const deeds = (m: Message) => showDeeds(i.deeds, s.mine(m) ? [{ word: i.edit, icon: 'create-outline', go: () => { setEdit({ m, text: m.text }); setTimeout(() => field.current?.focus(), 80); } }, { word: i.gone, icon: 'trash-outline', bad: true, go: () => setGone(m) }] : [{ word: p.report, icon: 'flag-outline', bad: true, go: () => s.report(m) }], m.text);
  const bubble = (m: Message) => {
    const own = s.mine(m), at = clock(m.timestamp), waits = String(m.id).startsWith('temp-');
    if (m.type === 'removed') return <View style={{ alignSelf: own ? 'flex-end' : 'flex-start', paddingVertical: 8 }}><T c={l.soft}>{i.removed}</T></View>;
    if (m.type === 'album_share' && m.albumShare) return <View style={{ alignSelf: own ? 'flex-end' : 'flex-start', width: '82%', gap: 8 }}>{m.albumShare.albumIds.map((id) => <AlbumCard key={id} albumId={id} mine={own} />)}{!!m.albumShare.note && <Said own={own} text={m.albumShare.note} />}<T k="fine" c={l.soft} style={{ alignSelf: own ? 'flex-end' : 'flex-start' }}>{at}</T></View>;
    return (
      <View style={{ alignItems: own ? 'flex-end' : 'flex-start', gap: 2 }}>
        <View style={{ maxWidth: '88%', flexDirection: own ? 'row-reverse' : 'row', alignItems: 'center', gap: 2 }}>
          <Pressable accessible accessibilityLabel={`${own ? i.you(m.text) : `${s.name}: ${m.text}`}${at ? `, ${at}` : ''}`} onLongPress={waits ? undefined : () => { feel('press'); deeds(m); }} style={{ flexShrink: 1 }}><Said own={own} text={m.text} /></Pressable>
          {!waits && <Pressable accessibilityRole="button" accessibilityLabel={i.deeds} hitSlop={8} onPress={() => { feel(); deeds(m); }} style={{ width: 30, height: 40, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="ellipsis-vertical" size={16} color={l.mute} /></Pressable>}
        </View>
        <T k="fine" c={l.soft}>{[at, own ? (waits ? i.sending : m.isRead ? i.read : i.sent) : ''].filter(Boolean).join(', ')}</T>
      </View>);
  };
  return (
    <View ref={box} onLayout={measure} style={{ flex: 1, backgroundColor: l.page }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={off}>
        {s.loading && !s.list.length ? <View style={{ flex: 1, padding: 20, gap: 14, justifyContent: 'flex-end' }}><View style={{ width: '56%' }}><Shape h={48} /></View><View style={{ alignSelf: 'flex-end', width: '60%' }}><Shape h={70} /></View><View style={{ width: '42%' }}><Shape h={48} /></View></View>
          : s.error && !s.list.length ? <View style={{ flex: 1, padding: 20 }}><Missing say={s.error} again={w.again} onAgain={s.again} /></View>
          : <FlatList ref={s.listRef} data={s.list} keyExtractor={(x) => x.key} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 18, paddingBottom: 14, gap: 12 }}
              ListHeaderComponentStyle={{ flexGrow: 1 }} ListHeaderComponent={<View style={{ alignItems: 'center', gap: 10, paddingTop: 26, paddingBottom: 18 }}><Face name={s.name} src={s.avatar} size={92} />{!s.list.length && <Pen text={i.hello} k="h2" />}<T c={l.soft} style={{ textAlign: 'center' }}>{i.helloLine(s.name)}</T><Btn title={i.profile} tone="line" small style={{ alignSelf: 'center' }} onPress={s.profile} /></View>}
              renderItem={({ item }) => (item.kind === 'date' ? <T b c={l.soft} style={{ textAlign: 'center', paddingTop: 12 }}>{item.label}</T> : bubble(item.message))} />}
        <View style={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: (s.typing ? 0 : safe.bottom) + 10, gap: 8, borderTopWidth: 1, borderColor: l.rule, backgroundColor: l.page }}>
          {!!wrong && <T accessibilityRole="alert" c={l.red} style={{ paddingHorizontal: 8 }}>{wrong}</T>}
          {edit && <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 8 }}><T b style={{ flex: 1 }}>{p.changing}</T><Btn title={w.cancel} tone="text" small onPress={() => { setEdit(null); setWrong(''); }} /></View>}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            {s.share && !edit && <Round icon="images-outline" label={p.share} onPress={s.share} />}
            <TextInput ref={field} value={text} onChangeText={(v) => (edit ? setEdit({ ...edit, text: v }) : s.setDraft(v))} multiline numberOfLines={Platform.OS === 'web' ? 1 : undefined} maxLength={2000} accessibilityLabel={i.type} placeholder={i.type} placeholderTextColor={l.soft} style={{ flex: 1, minHeight: 48, maxHeight: 150, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 24, borderWidth: 1.5, borderColor: l.edge, backgroundColor: l.card, color: l.ink, fontFamily: F.text, fontSize: 18 }} />
            <Pressable accessibilityRole="button" accessibilityLabel={edit ? w.save : i.send} accessibilityState={{ disabled: !can, busy: s.sending || busy }} disabled={!can} onPress={() => void go()} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: can ? l.pink : l.hollow, transform: [{ scale: pressed ? 0.94 : 1 }] })}><Ionicons name={edit ? 'checkmark' : 'arrow-up'} size={24} color={can ? FIXED.white : l.mute} /></Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
      <Ask open={!!gone} title={i.sure} line={i.sureLine} yes={i.yes} no={w.cancel} busy={busy} onYes={() => void take()} onClose={() => setGone(null)} />
    </View>
  );
}

function Said({ own, text }: { own: boolean; text: string }) {
  const l = useLook();
  return <View style={{ alignSelf: own ? 'flex-end' : 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderBottomRightRadius: own ? 5 : 20, borderBottomLeftRadius: own ? 20 : 5, backgroundColor: own ? l.fill : l.card, borderWidth: own ? 0 : 1, borderColor: l.edge }}><T c={own ? FIXED.white : l.ink} style={{ fontSize: 18, lineHeight: 24 }}>{text}</T></View>;
}
