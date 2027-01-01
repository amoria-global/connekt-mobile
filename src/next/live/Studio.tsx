/** The room one goes live from: the phone is the camera, so the picture fills it, with one big shutter under the thumb. Every step on the server is decided in the page and in HostEventPage. */
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { StreamerLiveScreenProps } from '@/features/streams/studio/StreamerLiveScreen';
import { formatDuration, formatDurationWords } from '@/features/streams/studio/viewModel';
import { useSay } from '@/features/wishes/Say';
import { NIGHT } from '@/theme/look';
import { named } from '../home/parts';
import { Ask, Btn, Choice, feel, FIXED, Pen, Round, Sheet, T, useLook, type Icon } from '../kit';
import { useAirWords } from '../words/air';
import { Dark, Talk, type Say } from './Room';

const ALL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const, MID = { textAlign: 'center' } as const;
const BEST = [['5 Mbps', '1500 kbps', '854 × 480'], ['10 Mbps', '2500 kbps', '1280 × 720'], ['25 Mbps', '4000 kbps', '1280 × 720'], ['50 Mbps', '6000 kbps', '1920 × 1080']];
export type StudioView = Omit<StreamerLiveScreenProps, 'cameraRef'> & { camera: ReactNode; onAir: boolean; back: () => void; ending: boolean; setEnding: (v: boolean) => void; end: () => void; mic: () => void; cam: () => void; flip: () => void; source: (m: 'browser' | 'obs') => void; /** How many wishes wait for a yes. */ waiting: number; queue: ReactNode; invite: ReactNode; wishWord: string };

export default function Studio({ s }: { s: StudioView }) {
  return <Dark>{s.vm.isEnded ? <Over s={s} /> : <Desk s={s} />}</Dark>;
}

/** One lamp: lit when it is well. */
function Lamp({ name, on, say }: { name: string; on: 'yes' | 'try' | 'no'; say: string }) {
  const c = on === 'yes' ? NIGHT.good : on === 'try' ? NIGHT.wait : FIXED.onDarkSoft;
  return <View accessible accessibilityLabel={`${name}: ${say}`} style={{ flex: 1, flexDirection: 'row', gap: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 7, backgroundColor: on === 'no' ? 'transparent' : c, borderWidth: 2, borderColor: c }} /><View style={{ flex: 1 }}><T b c={FIXED.white}>{name}</T><T k="fine" c={FIXED.onDark} numberOfLines={2}>{say}</T></View></View>;
}
/** A control of the camera itself. */
function Knob({ icon, label, onPress, off }: { icon: Icon; label: string; onPress: () => void; off?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { feel('press'); onPress(); }} style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: off ? FIXED.white : FIXED.glass, borderWidth: 1, borderColor: FIXED.line, opacity: pressed ? 0.7 : 1 })}><Ionicons name={icon} size={24} color={off ? FIXED.live : FIXED.white} /></Pressable>;
}

function Desk({ s }: { s: StudioView }) {
  const w = useAirWords(), safe = useSafeAreaInsets(), { height } = useWindowDimensions(), { vm } = s, phone = s.mode === 'browser', [sheet, setSheet] = useState<null | 'people' | 'more'>(null), [side, setSide] = useState<'chat' | 'wishes' | 'invite'>('chat'), [count, setCount] = useState(0);
  const go = s.onGoLive, sending = s.publishStatus === 'publishing', live = s.onAir && vm.isLive, paused = s.onAir && vm.isPaused, lost = phone && s.onAir && s.publishStatus === 'error' && s.cameraError === 'network', broken = phone && s.publishing && s.publishStatus === 'error' && !!s.cameraError && s.cameraError !== 'network', may = phone ? !!s.whipUrl && sending : !!s.whipUrl;
  // Three seconds to breathe in, and to change one's mind.
  useEffect(() => { if (!count) return undefined; const t = setTimeout(() => { if (count === 1) { setCount(0); go(); } else { feel(); setCount(count - 1); } }, 1000); return () => clearTimeout(t); }, [count, go]);
  const says: Say[] = s.chats.map((c) => { const mine = !!s.hostCustomerId && String(c.senderId ?? '') === String(s.hostCustomerId); return { id: c.id, name: c.senderName || c.viewerName || 'Viewer', face: c.avatar, text: c.message, own: mine, gift: (c.chatType ?? c.type ?? '').toUpperCase() === 'GIFT' ? c.giftMeta ?? '{}' : null, answer: mine ? undefined : () => s.onSelectReply(c) }; });
  const last = says.filter((m) => m.text || m.gift).slice(height < 700 ? -2 : -3), people = (k: typeof side) => { setSide(k); setSheet('people'); };
  const state = live ? w.state.live : paused ? w.state.paused : vm.isStopped ? w.state.stopped : may ? w.state.ready : w.state.off;
  const line: ['yes' | 'try' | 'no', string] = !phone ? (vm.connection === 'good' && live ? ['yes', w.arrives] : ['try', w.arrivesNot]) : s.publishStatus === 'error' ? ['no', w.lineBad] : vm.connection === 'weak' || vm.connection === 'reconnecting' ? ['try', w.lineTry] : sending ? ['yes', live ? w.lineOn : w.lineReady] : s.publishing ? ['try', w.lineTry] : ['no', w.lineOff];
  const words = (head: string, more: string) => <><Pen center plain={FIXED.white} text={head} /><T c={FIXED.onDark} style={{ ...MID, fontSize: 17, lineHeight: 24 }}>{more}</T></>;
  const notice = broken ? <>{words(w.off, s.cameraError === 'permission' ? w.denied : s.cameraError === 'notfound' ? w.missing : w.broken)}<View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}><Btn title={w.again2} onPress={s.onRetryCamera} />{s.cameraError === 'permission' && <Btn tone="glass" title={w.settings} onPress={() => { Linking.openSettings().catch(() => undefined); }} />}</View></>
    : paused ? words(w.paused, w.pausedLine)
    : vm.isStopped ? words(w.stopped, w.stoppedLine)
    : lost ? <><T b c={FIXED.white} style={{ ...MID, fontSize: 19, lineHeight: 25 }}>{w.lineGone}</T><Btn title={w.retry} onPress={s.onRetryCamera} /></>
    : !phone && !(live && s.previewHls) ? <T c={FIXED.onDark} style={{ ...MID, fontSize: 18 }}>{w.arrivesNot}</T>
    : phone && s.device.camOff && s.publishing ? <T b c={FIXED.white} style={{ ...MID, fontSize: 18 }}>{w.camOff}</T>
    : phone && !s.publishing && s.whipUrl ? <ActivityIndicator color={FIXED.white} /> : null;
  const busy = s.busy === 'golive' || s.busy === 'end' || s.busy === 'resume', shutter = live ? w.end : paused ? w.resume : vm.isStopped ? w.again : w.go, press = () => { feel('press'); if (live) s.setEnding(true); else if (paused) s.onResume(); else setCount(3); }, off = busy || count > 0 || (!s.onAir && !may);
  return (
    <View style={{ flex: 1, backgroundColor: NIGHT.page }}>
      <View style={ALL}>{s.camera}</View>
      <LinearGradient pointerEvents="none" colors={[FIXED.shade, FIXED.veil, FIXED.veil, FIXED.deep]} locations={[0, 0.2, 0.45, 0.86]} style={ALL} />
      {(!!notice || count > 0) && <View pointerEvents="box-none" style={[ALL, { zIndex: count ? 3 : 0, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 30, paddingBottom: 130, backgroundColor: notice ? FIXED.shade : undefined }]}>{count > 0 ? <View accessibilityLiveRegion="assertive" style={{ alignItems: 'center', gap: 8 }}><T b c={FIXED.white} style={{ fontSize: 19 }}>{w.count}</T><T c={FIXED.white} style={{ fontSize: 130, lineHeight: 142, fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.6}>{count}</T><Btn tone="glass" title={w.stop} onPress={() => setCount(0)} /></View> : notice}</View>}

      <View style={{ paddingTop: safe.top + 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Round dark icon="arrow-back" label={w.back} onPress={s.back} />
        <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 32, paddingHorizontal: 11, borderRadius: 4, backgroundColor: live ? FIXED.live : FIXED.glass }}><T b c={FIXED.white}>{state}</T>{s.onAir && <T b c={FIXED.white} style={{ fontVariant: ['tabular-nums'] }}>{formatDuration(s.seconds)}</T>}</View>
        {s.onAir && <View accessible accessibilityLabel={w.watching(vm.viewerCount)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="eye" size={18} color={FIXED.white} /><T b c={FIXED.white}>{vm.viewerCount.toLocaleString('en-US')}</T></View>}
        <View style={{ flex: 1 }} /><Round dark icon="person-add-outline" label={w.share} onPress={() => people('invite')} />
      </View>
      {!s.onAir && <T b c={FIXED.white} numberOfLines={2} accessibilityRole="header" style={{ fontSize: 23, lineHeight: 28, paddingHorizontal: 20, paddingTop: 16 }}>{named(s.eventTitle)}</T>}
      {!!s.error && <View accessibilityRole="alert" style={{ zIndex: 2, margin: 16, padding: 16, gap: 8, borderRadius: 6, backgroundColor: NIGHT.card }}><T b>{w.failed}</T><T>{s.error}</T><Btn small tone="text" title={w.dismiss} onPress={s.onDismissError} style={{ alignSelf: 'flex-start' }} /></View>}

      <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'flex-end', gap: 14, paddingBottom: Math.max(safe.bottom, 14) + 4 }}>
        {s.onAir && last.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel={w.chat} onPress={() => people('chat')} style={{ paddingHorizontal: 18, gap: 5, maxWidth: 330 }}>{last.map((m) => <T key={m.id} numberOfLines={2} c={FIXED.white} style={{ fontSize: 17, lineHeight: 22 }}><T b c={NIGHT.pinkInk} style={{ fontSize: 17, lineHeight: 22 }}>{named(m.name)} </T>{m.text || '🎁'}</T>)}</Pressable>}
        {s.isPublished === false && !!s.onPublishAgain && <View style={{ marginHorizontal: 16, gap: 8 }}><T c={FIXED.white}>{w.publishLine}</T><Btn small tone="glass" busy={s.busy === 'publish'} title={w.publish} onPress={s.onPublishAgain} style={{ alignSelf: 'flex-start' }} /></View>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 9, paddingHorizontal: 16 }}>{live && <Btn small tone="glass" icon="pause" busy={s.busy === 'pause'} title={w.pause} onPress={s.onPause} style={{ minHeight: 44 }} />}{s.waiting > 0 && <Btn small tone="glass" icon="mail-unread-outline" title={w.waits(s.waiting)} onPress={() => people('wishes')} style={{ minHeight: 44 }} />}<Btn small tone="glass" icon="chatbubbles-outline" title={s.chats.length ? `${w.tabs.chat} ${s.chats.length}` : w.tabs.chat} onPress={() => people('chat')} style={{ minHeight: 44 }} />{!s.waiting && <Btn small tone="glass" icon="mail-outline" title={s.wishWord} onPress={() => people('wishes')} style={{ minHeight: 44 }} />}</ScrollView>
        {(!s.onAir || line[0] !== 'yes') && !broken && <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 20 }}>{phone && <><Lamp name={w.lamps.camera} on={s.device.camOff || !s.publishing ? 'no' : sending ? 'yes' : 'try'} say={s.device.camOff || !s.publishing ? w.cameraOff : sending ? w.cameraOn : w.lineTry} /><Lamp name={w.lamps.sound} on={s.device.micOff || !s.publishing ? 'no' : sending ? 'yes' : 'try'} say={s.device.micOff ? w.soundOff : sending ? w.picOnSound : w.lineTry} /></>}<Lamp name={phone ? w.lamps.line : w.lamps.camera} on={line[0]} say={line[1]} /></View>}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: 16 }}>
          <View style={{ flexDirection: 'row', gap: 10, width: 114, paddingTop: 13 }}>{phone && <><Knob icon={s.device.micOff ? 'mic-off' : 'mic'} label={s.device.micOff ? w.unmute : w.mute} off={s.device.micOff} onPress={s.mic} /><Knob icon={s.device.camOff ? 'videocam-off' : 'videocam'} label={s.device.camOff ? w.picOn : w.picOff} off={s.device.camOff} onPress={s.cam} /></>}</View>
          <Pressable accessibilityRole="button" accessibilityLabel={shutter} accessibilityState={{ disabled: off, busy }} disabled={off} onPress={press} style={({ pressed }) => ({ flexShrink: 1, alignItems: 'center', gap: 5, opacity: off && !busy ? 0.55 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
            <View style={{ width: 78, height: 78, borderRadius: 39, borderWidth: 4, borderColor: FIXED.white, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: live ? 32 : 62, height: live ? 32 : 62, borderRadius: live ? 6 : 31, backgroundColor: FIXED.live, alignItems: 'center', justifyContent: 'center' }}>{busy ? <ActivityIndicator color={FIXED.white} /> : paused && <Ionicons name="play" size={30} color={FIXED.white} style={{ marginLeft: 4 }} />}</View></View>
            <T b c={FIXED.white} style={MID}>{busy ? w.going : !s.onAir && !may ? w.connecting : shutter}</T>
          </Pressable>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, width: 114, paddingTop: 13 }}>{phone && <Knob icon="camera-reverse" label={w.other} onPress={s.flip} />}<Knob icon="options" label={w.more} onPress={() => setSheet('more')} /></View>
        </View>
      </View>

      <Sheet over high={0.9} open={sheet === 'people'} onClose={() => setSheet(null)} title={w.people} closeLabel={w.close}><View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}><Choice label={w.people.replace(/[{}]/g, '')} value={side} onChange={setSide} options={[['chat', w.tabs.chat], ['wishes', s.waiting ? `${s.wishWord} ${s.waiting}` : s.wishWord], ['invite', w.tabs.invite]]} /></View>
        {side === 'chat' ? (says.length || s.onAir ? <Talk s={{ says, open: true, emojis: [], react: () => undefined, draft: s.chatDraft, setDraft: s.onChatDraftChange, send: s.onSendChat, sending: s.chatSending, may: true, bottom: safe.bottom, reply: s.replyingTo ? { name: s.replyingTo.sender, stop: s.onCancelReply } : null }} /> : <T style={{ paddingHorizontal: 20, fontSize: 18, lineHeight: 26 }}>{w.none}</T>)
          : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30, gap: 18 }}>{side === 'wishes' ? s.queue : <>{!!s.inviteToken && <View><T>{w.code}</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><T b selectable style={{ flex: 1, fontSize: 24, lineHeight: 32 }}>{s.inviteToken}</T><Round icon="share-outline" label={w.copy} onPress={s.onShareInvite} /></View></View>}<Btn wide icon="share-outline" title={w.share} onPress={s.onShareStream} />{!!s.inviteToken && <T k="fine">{w.shareLine}</T>}{s.invite}</>}</ScrollView>}
      </View></Sheet>
      <More s={s} open={sheet === 'more'} close={() => setSheet(null)} />
      <Ask open={s.ending} title={w.endSure} line={w.endLine} yes={w.endYes} no={w.stop} busy={s.busy === 'end'} onYes={s.end} onClose={() => s.setEnding(false)} />
    </View>
  );
}

/** What films, and what is known about the line. */
function More({ s, open, close }: { s: StudioView; open: boolean; close: () => void }) {
  const w = useAirWords(), l = useLook(), [shown, setShown] = useState(false), [best, setBest] = useState(false);
  const way = (m: 'browser' | 'obs', icon: Icon, name: string, line: string) => { const on = s.mode === m; return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { feel('press'); s.source(m); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68 }}><Ionicons name={icon} size={28} color={on ? l.pinkInk : l.soft} /><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{name}</T><T c={l.soft}>{line}</T></View><Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={24} color={on ? l.pinkInk : l.edge} /></Pressable>; };
  const facts = [[w.numbers[0], s.vm.peakViewers > 0 ? s.vm.peakViewers.toLocaleString('en-US') : ''], [w.speed, s.uploadSpeed ?? ''], [w.lamps.line, s.streamHealth ?? '']].filter(([, v]) => v);
  return (
    <Sheet over high={s.mode === 'obs' ? 0.9 : undefined} fit={s.mode !== 'obs'} open={open} onClose={close} title={w.ways} closeLabel={w.close}><ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30, gap: 18 }}>
      <View accessibilityRole="radiogroup">{way('browser', 'phone-portrait-outline', w.camera, w.cameraWay)}{way('obs', 'desktop-outline', w.studio, w.studioWay)}</View>
      {s.mode === 'obs' && <View style={{ gap: 14 }}><T k="h3">{w.link}</T><T selectable={shown} numberOfLines={shown ? undefined : 1} style={{ padding: 14, borderRadius: 6, backgroundColor: l.hollow }}>{s.whipUrl ? (shown ? s.whipUrl : '•'.repeat(28)) : w.connecting}</T><View style={{ flexDirection: 'row', gap: 8 }}><Btn small tone="navy" title={w.pass} onPress={s.onShareWhip} style={{ minHeight: 44 }} /><Btn small tone="line" title={shown ? w.hide : w.show} onPress={() => setShown(!shown)} style={{ minHeight: 44 }} /></View><T k="fine">{w.linkLine}</T>{w.steps.map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 12 }}><T b c={l.pinkInk} style={{ width: 16 }}>{i + 1}</T><T style={{ flex: 1 }}>{x}</T></View>)}<Btn tone="text" title={w.best} icon={best ? 'chevron-up' : 'chevron-down'} onPress={() => setBest(!best)} style={{ alignSelf: 'flex-start' }} />{best && <View>{[w.bestHead, ...BEST].map((r, i) => <View key={r[0]} style={{ flexDirection: 'row', minHeight: 38, alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: l.rule }}>{r.map((x) => <T key={x} b={!i} style={{ flex: 1 }}>{x}</T>)}</View>)}<T k="fine" style={{ paddingTop: 8 }}>{w.bestTip}</T></View>}</View>}
      {facts.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>{facts.map(([k, v]) => <View key={k}><T b style={{ fontSize: 24, lineHeight: 30 }}>{v}</T><T c={l.soft}>{k}</T></View>)}</View>}
    </ScrollView></Sheet>
  );
}

/** After the show: what it was, in three numbers. */
function Over({ s }: { s: StudioView }) {
  const w = useAirWords(), say = useSay(), safe = useSafeAreaInsets(), [asks, setAsks] = useState(false), { summary: m } = s, rows = [[w.numbers[0], m.peakViewers.toLocaleString('en-US')], ...(m.durationSec != null ? [[w.numbers[1], formatDurationWords(m.durationSec)]] : []), [w.numbers[2], m.comments.toLocaleString('en-US')]];
  return (
    <View style={{ flex: 1, backgroundColor: NIGHT.page, paddingTop: safe.top + 8, paddingBottom: Math.max(safe.bottom, 16) + 8 }}>
      <View style={{ paddingHorizontal: 14 }}><Round icon="arrow-back" label={w.back} onPress={s.onExit} /></View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20, gap: 14, justifyContent: 'center' }}><T b c={NIGHT.soft} style={{ fontSize: 18 }}>{named(s.eventTitle)}</T><Pen k="h1" text={w.ended} /><T style={{ fontSize: 18, lineHeight: 26 }}>{say(w.endedLine)}</T><View style={{ paddingTop: 20 }}>{rows.map(([k, v], i) => <View key={k} accessible style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: NIGHT.rule }}><T c={NIGHT.soft} style={{ fontSize: 18 }}>{k}</T><T b style={{ fontSize: 34, lineHeight: 42 }}>{v}</T></View>)}</View>{!!s.error && <T accessibilityRole="alert" c={NIGHT.red}>{s.error}</T>}</ScrollView>
      <View style={{ paddingHorizontal: 20, gap: 8 }}><Btn wide title={w.done} onPress={s.onExit} /><Btn tone="text" busy={s.busy === 'reset'} title={w.fresh} onPress={() => setAsks(true)} style={{ alignSelf: 'center' }} /></View>
      <Ask open={asks} red={false} title={w.freshSure} line={w.freshLine} yes={w.freshYes} no={w.stop} onYes={() => { setAsks(false); s.onReset(); }} onClose={() => setAsks(false)} />
    </View>
  );
}
