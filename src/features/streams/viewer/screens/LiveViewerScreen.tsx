import { Naming, useSay } from '@/features/wishes/Say';
import { useSharedT } from '@/i18n/sharedStrings';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
  type TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from '@/utils/safeScreenOrientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GiftCheckoutSheet } from '@/features/streams/gifting/GiftCheckoutSheet';
import { GiftBigShow, GiftOverlay } from '@/features/streams/gifting/GiftOverlay';
import { GiftBar } from '@/features/streams/gifting/GiftBar';
import { GiftTray } from '@/features/streams/gifting/GiftTray';
import type { GiftCatalogItem, StreamChat } from '@/features/streams/api';
import { giftsEnabled } from '@/features/payments/policy';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useFloatingReactions } from '../hooks/useFloatingReactions';
import { useStreamChat } from '../hooks/useStreamChat';
import { useStreamPlayback } from '../hooks/useStreamPlayback';
import { useViewerChrome } from '../hooks/useViewerChrome';
import type { ChatMode, LiveViewerUIState, PlaybackPhase, ReplyTarget } from '../types';
import { isGiftChat, mapStreamToViewerModel } from '../utils';
import { CHAT_SIDE_WIDTH, V, VIDEO_ASPECT, WIDE_BREAKPOINT } from '../viewerTheme';
import { ChatOverlayFeed } from '../components/ChatOverlayFeed';
import { LiveChat } from '../components/LiveChat';
import { LiveOptionsMenu } from '../components/LiveOptionsMenu';
import { LiveOverlay } from '../components/LiveOverlay';
import { LiveVideoSurface } from '../components/LiveVideoSurface';
import { ReactionOverlay, ReactionRail } from '../components/ReactionOverlay';
import { ShareSheet } from '../components/ShareSheet';
import { EventHeader, EventInfo, EventTabs, LivePlayer, WishesPanel, WatchOnTv, AccessChip, LiveScrubber, type LiveTab } from '@/features/live/sections';
import { useLiveEventInfo } from '@/features/live/liveEventInfo';
import { useAppFlag } from '@/features/live/appFlags';
import { LiveHostRow } from '@/features/live/v2/LiveHostRow';
import { LiveMoreSheet } from '@/features/live/v2/LiveMoreSheet';
import { LiveQrCard } from '@/features/live/v2/LiveQrCard';
import { WatchOnTvSheet } from '@/features/live/sections';
import { useAuth } from '@/store/auth';
import { ReportSheet } from '@/features/moderation/ReportSheet';
import { RateStreamSheet } from '@/features/streams/RateStreamSheet';
import { reportContent } from '@/features/moderation/api';
import { buildStreamShareUrl } from '../utils';
import { RoundButton } from '../components/LiveOverlay';
import { StreamStateOverlay } from '../components/StreamStateOverlay';
import { ViewerError, ViewerSkeleton } from '../components/ViewerStates';

import { onMedia } from '@/theme';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { HostLine: (require('@/next/live/Room') as typeof import('@/next/live/Room')).HostLine, Talk: (require('@/next/live/Room') as typeof import('@/next/live/Room')).Talk, Air: (require('@/next/live/Room') as typeof import('@/next/live/Room')).Air, Curtain: (require('@/next/live/Room') as typeof import('@/next/live/Room')).Curtain, RoomMenu: (require('@/next/live/Room') as typeof import('@/next/live/Room')).RoomMenu, RoomTabs: (require('@/next/live/Room') as typeof import('@/next/live/Room')).RoomTabs, Wait: (require('@/next/hall/One') as typeof import('@/next/hall/One')).HallWait, Btn: (require('@/next/kit') as typeof import('@/next/kit')).Btn } : null;
type UIAction =
  | { type: 'set'; patch: Partial<LiveViewerUIState> }
  | { type: 'toggle'; key: 'chatOpen' | 'fullscreen' };

const initialUI: LiveViewerUIState = {
  controlsVisible: true,
  chatOpen: true,
  fullscreen: false,
  showShareSheet: false,
  showOptions: false,
};

function uiReducer(s: LiveViewerUIState, a: UIAction): LiveViewerUIState {
  if (a.type === 'set') return { ...s, ...a.patch };
  return { ...s, [a.key]: !s[a.key] };
}

/** What the older rail sent as keys, as the faces people press. */
const EMOJI: Record<string, string> = { '❤️': 'heart', '🔥': 'flame', '👏': 'clap', '⭐': 'star', '🚀': 'rocket' };
function Tabs(p: { value: LiveTab; onChange: (t: LiveTab) => void }) {
  const say = useSay();
  return next ? <next.RoomTabs {...p} wishes={say('Wishes & Memories')} /> : null;
}
/** What the picture says while there is none. */
function Between({ src, phase, retrying, retry, back }: { src?: string | null; phase: PlaybackPhase; retrying: boolean; retry: () => void; back: () => void }) {
  const { tr } = useSharedT();
  if (!next || phase === 'playing') return null;
  if (phase === 'buffering') return <ActivityIndicator color={onMedia.text} size="large" style={StyleSheet.absoluteFill} />;
  const kind = phase === 'ended' ? 'ended' : phase === 'waiting' ? 'waiting' : phase === 'connecting' ? 'starting' : 'line';
  return <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, backgroundColor: onMedia.black }]}>{src ? <Image source={{ uri: src }} contentFit="cover" style={[StyleSheet.absoluteFill, { opacity: 0.45 }]} /> : null}<next.Curtain small kind={kind} busy={phase === 'connecting' || retrying}>{phase === 'error' || phase === 'reconnecting' ? <next.Btn small tone="glass" title={tr('Try again')} busy={retrying} onPress={retry} /> : phase === 'ended' ? <next.Btn small tone="glass" title={tr('Back')} onPress={back} /> : null}</next.Curtain></View>;
}

export default function LiveViewer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LiveViewerScreen key={id} />;
}

function LiveViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();

  const pb = useStreamPlayback(id);
  const model = useMemo(() => mapStreamToViewerModel(id, pb.data), [id, pb.data]);
  const chat = useStreamChat(pb.data?.eventId);
  const { items: floating, burst } = useFloatingReactions(reduced);

  const eventInfo = useLiveEventInfo(pb.data?.eventId);
  // The new live layout (reference: one screen for app and web). Remote switch, off unless app-flags.json turns it on.
  const v2Flag = useAppFlag('liveViewerV2', useAuth((a) => a.user?.email ?? null)), v2 = !!next || v2Flag;
  const [v2Sheet, setV2Sheet] = useState<null | 'more' | 'qr' | 'tv'>(null);
  const [reportStreamOpen, setReportStreamOpen] = useState(false);
  const [rateStreamOpen, setRateStreamOpen] = useState(false);
  const [tab, setTab] = useState<LiveTab>('live');
  const [ui, dispatch] = useReducer(uiReducer, initialUI);
  const [mode, setMode] = useState<ChatMode>('all');
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState<ReplyTarget | null>(null);
  const [giftTray, setGiftTray] = useState(false);
  const [giftFirst, setGiftFirst] = useState<string | null>(null);
  const [giftPay, setGiftPay] = useState<GiftCatalogItem | null>(null);
  const [keyboardUp, setKeyboardUp] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const lastTap = useRef(0);

  const fs = ui.fullscreen;
  const wide = width >= WIDE_BREAKPOINT && !fs;
  const pinned = pb.phase !== 'playing';
  const chrome = useViewerChrome(pinned, reduced);
  const canControl = pb.phase === 'playing' || pb.phase === 'buffering';

  /* ── keyboard (hide the info block so chat input + list keep room) ── */
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () =>
      setKeyboardUp(true),
    );
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setKeyboardUp(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  /* ── fullscreen + orientation ── */
  const enterFullscreen = useCallback(async () => {
    dispatch({ type: 'set', patch: { fullscreen: true } });
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    } catch {
      /* unsupported (web / restricted), stays immersive in current orientation */
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    dispatch({ type: 'set', patch: { fullscreen: false } });
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (fs) exitFullscreen();
    else enterFullscreen();
  }, [fs, enterFullscreen, exitFullscreen]);

  useEffect(() => {
    if (!fs) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      exitFullscreen();
      return true;
    });
    return () => sub.remove();
  }, [fs, exitFullscreen]);

  useEffect(
    () => () => {
      // Always hand orientation back to the app default when leaving the viewer.
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => undefined);
    },
    [],
  );

  /* ── interactions (all map to the existing handlers) ── */
  const react = useCallback(
    (key: string) => {
      burst(key);
      chat.sendReaction(key);
    },
    [burst, chat],
  );

  const onVideoTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      react('heart');
      chrome.show();
      return;
    }
    lastTap.current = now;
    chrome.toggle();
  }, [react, chrome]);

  const onSend = useCallback(async () => {
    const ok = await chat.sendMessage(draft, reply?.sender);
    if (ok) {
      setDraft('');
      setReply(null);
    }
  }, [chat, draft, reply]);

  const onReplyTo = useCallback((c: StreamChat) => {
    setReply({ id: c.id, sender: c.sender || 'Viewer', text: c.message });
    inputRef.current?.focus();
  }, []);

  const openShare = useCallback(() => dispatch({ type: 'set', patch: { showShareSheet: true } }), []);
  const openOptions = useCallback(() => dispatch({ type: 'set', patch: { showOptions: true } }), []);
  const openGifts = useCallback((code: string | null) => { setGiftFirst(code); setGiftTray(true); }, []);
  const openGift = useCallback(() => openGifts(null), [openGifts]);
  const toggleChat = useCallback(() => dispatch({ type: 'toggle', key: 'chatOpen' }), []);
  const goBack = useCallback(() => router.back(), [router]);

  const shownChats = useMemo(() => (mode === 'gifts' ? chat.chats.filter(isGiftChat) : chat.chats), [chat.chats, mode]);

  /* ── screen-level states ── */
  if (next && !pb.data) return <><Stack.Screen options={{ headerShown: false }} /><next.Wait lost={pb.loading ? false : 'offline'} again={() => pb.refresh()} back={goBack} /></>;
  if (pb.loading && !pb.data) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar style="light" />
        <ViewerSkeleton />
      </>
    );
  }
  if (pb.error && !pb.data) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar style="light" />
        <ViewerError
          message="Something went wrong while loading this live stream."
          onRetry={() => pb.refresh()}
          onBack={goBack}
        />
      </>
    );
  }

  const statusLabel = pb.phase === 'ended' ? 'ENDED' : model.isLive ? undefined : pb.phase === 'waiting' ? 'OFFLINE' : 'CONNECTING';

  const video = (
    <LiveVideoSurface
      player={pb.player}
      hasSource={!!pb.playUrl}
      whep={
        pb.engine === 'whep' && pb.whepUrl
          ? { url: pb.whepUrl, nonce: pb.whepNonce, handleRef: pb.whepRef, onStatus: pb.onWhepStatus }
          : undefined
      }
      fullscreen={fs}
      onTap={onVideoTap}
    >
      {next ? <Between src={eventInfo?.coverUrl ?? pb.data?.thumbnail} phase={pb.phase} retrying={pb.retrying} retry={pb.retry} back={goBack} /> : <StreamStateOverlay phase={pb.phase} retrying={pb.retrying} onRetry={pb.retry} onBack={goBack} />}
      <GiftOverlay
        events={chat.giftEvents}
        bannerBottom={fs ? 64 : 48}
        big={fs}
        style={styles.clip}
      />
      <ReactionOverlay items={floating} rightInset={(fs ? insets.right : 0) + (fs ? 76 : 14)} bottom={fs ? 64 : 56} />
      {fs && pb.phase === 'playing' ? (
        <ChatOverlayFeed chats={chat.chats} left={insets.left + 12} bottom={fs ? 64 : 56} />
      ) : null}
      <LiveOverlay
        opacity={chrome.opacity}
        visible={chrome.visible}
        insetTop={fs ? 4 : 0}
        insetLeft={fs ? insets.left : 0}
        insetRight={fs ? insets.right : 0}
        live={model.isLive && pb.phase !== 'ended'}
        statusLabel={statusLabel}
        viewerCount={model.viewerCount}
        muted={pb.muted}
        playing={pb.playing}
        fullscreen={fs}
        canControl={canControl}
        showBack={fs || v2}
        accessChip={eventInfo && !v2 ? <AccessChip access={eventInfo.access} /> : undefined}
        topExtra={v2 && !fs && model.eventId ? <RoundButton icon="tv-outline" label="Watch on TV" onPress={() => setV2Sheet('tv')} /> : undefined}
        scrubber={<LiveScrubber atLive={model.isLive && pb.phase === 'playing'} onGoLive={() => { if (!(model.isLive && pb.phase === 'playing')) pb.retry(); }} />}
        onBack={fs ? exitFullscreen : goBack}
        onMore={v2 ? () => setV2Sheet('more') : openOptions}
        onShare={openShare}
        onToggleMute={pb.toggleMute}
        onTogglePlay={pb.togglePlay}
        onToggleFullscreen={toggleFullscreen}
      />
    </LiveVideoSurface>
  );

  const sheets = (
    <>
      <ShareSheet
        visible={ui.showShareSheet}
        onClose={() => dispatch({ type: 'set', patch: { showShareSheet: false } })}
        eventId={model.eventId}
        title={model.title}
        reducedMotion={reduced}
      />
      <LiveOptionsMenu
        visible={ui.showOptions}
        onClose={() => dispatch({ type: 'set', patch: { showOptions: false } })}
        reducedMotion={reduced}
        chatOpen={ui.chatOpen}
        canGift={giftsEnabled}
        onShare={openShare}
        onToggleChat={toggleChat}
        onRefresh={pb.retry}
        onGift={openGift}
      />
      {v2 && model.eventId ? (
        <>
          {next ? <next.RoomMenu open={v2Sheet === 'more'} close={() => setV2Sheet(null)} ways={{ tv: () => setV2Sheet('tv'), qr: () => setV2Sheet('qr'), invite: eventInfo?.allowWishInvites ? () => setTab('wishes') : undefined, refresh: pb.retry, rate: () => setRateStreamOpen(true), report: () => setReportStreamOpen(true) }} /> : <LiveMoreSheet
            visible={v2Sheet === 'more'}
            onClose={() => setV2Sheet(null)}
            reducedMotion={reduced}
            onTv={() => setV2Sheet('tv')}
            onQr={() => setV2Sheet('qr')}
            onInvite={eventInfo?.allowWishInvites ? () => setTab('wishes') : undefined}
            onRefresh={pb.retry}
            onReport={() => setReportStreamOpen(true)}
            onRate={() => setRateStreamOpen(true)}
          />}
          <RateStreamSheet
            visible={rateStreamOpen}
            onClose={() => setRateStreamOpen(false)}
            eventId={model.eventId}
            subject={model.title}
          />
          <ReportSheet
            visible={reportStreamOpen}
            onClose={() => setReportStreamOpen(false)}
            targetType="STREAM"
            subject={model.title}
            submit={(reason, description) => reportContent('STREAM', model.eventId, reason, description)}
          />
          <LiveQrCard
            visible={v2Sheet === 'qr'}
            onClose={() => setV2Sheet(null)}
            eventId={model.eventId}
            title={model.title}
            link={buildStreamShareUrl(model.eventId)}
            cover={eventInfo?.coverUrl}
            live={model.isLive && pb.phase !== 'ended'}
            onTv={() => setV2Sheet('tv')}
          />
          <WatchOnTvSheet eventId={model.eventId} title={model.title} visible={v2Sheet === 'tv'} onClose={() => setV2Sheet(null)} />
        </>
      ) : null}
      {fs ? null : <GiftBigShow events={chat.giftEvents} />}
      <GiftTray
        first={giftFirst}
        visible={giftTray}
        onClose={() => setGiftTray(false)}
        onSendGift={(g) => {
          setGiftTray(false);
          setGiftPay(g);
        }}
      />
      <GiftCheckoutSheet
        visible={!!giftPay}
        onClose={() => setGiftPay(null)}
        eventId={pb.data?.eventId ?? id}
        gift={giftPay}
        eventTitle={pb.data?.title}
      />
    </>
  );

  /* ── Fullscreen / immersive ── */
  if (fs) {
    return (
      <View style={styles.fsRoot}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar hidden />
        {video}
        <View
          pointerEvents="box-none"
          style={[styles.fsRail, { right: insets.right + 12, bottom: 56 }]}
        >
          <ReactionRail onReact={react} onGift={giftsEnabled ? openGift : undefined} vertical />
        </View>
        {sheets}
      </View>
    );
  }

  const host = model.creatorName.trim().toLowerCase();
  const chatPanel = next ? (
    <next.Talk s={{ says: shownChats.map((c) => ({ id: c.id, name: c.sender || 'Viewer', text: c.message, host: !!host && (c.sender ?? '').trim().toLowerCase() === host, gift: isGiftChat(c) ? c.giftMeta ?? '{}' : null, answer: isGiftChat(c) ? undefined : () => onReplyTo(c) })), love: () => react('heart'), open: ui.chatOpen, toggle: toggleChat, emojis: keyboardUp ? [] : Object.keys(EMOJI), react: (e) => react(EMOJI[e]), draft, setDraft, send: onSend, sending: chat.sending, may: true, bottom: insets.bottom, gifts: { on: mode === 'gifts', toggle: () => setMode(mode === 'gifts' ? 'all' : 'gifts') }, reply: reply ? { name: reply.sender, stop: () => setReply(null) } : null, line: chat.connection === 'reconnecting' ? 'back' : chat.connection === 'unavailable' ? 'gone' : 'ok', again: chat.retryConnection, input: inputRef }} />
  ) : (
    <LiveChat
      chats={shownChats}
      totalCount={chat.chats.length}
      mode={mode}
      onModeChange={setMode}
      giftCount={chat.giftCount}
      connection={chat.connection}
      onRetryConnection={chat.retryConnection}
      creatorName={model.creatorName}
      collapsed={!ui.chatOpen}
      onToggleCollapsed={toggleChat}
      draft={draft}
      onDraftChange={setDraft}
      onSend={onSend}
      sending={chat.sending}
      reply={reply}
      onReply={onReplyTo}
      onCancelReply={() => setReply(null)}
      inputRef={inputRef}
      bottomInset={insets.bottom}
    />
  );

  const watchOnTv = model.eventId ? <WatchOnTv eventId={model.eventId} title={model.title} /> : undefined;
  const info = next ? <next.HostLine title={model.title} hostName={eventInfo?.hostName ?? model.creatorName} hostImage={eventInfo?.hostAvatar} live={model.isLive && pb.phase !== 'ended'} onGift={giftsEnabled ? openGift : undefined} onLike={() => react('heart')} /> : v2 ? (
    <LiveHostRow
      title={model.title}
      hostName={eventInfo?.hostName ?? model.creatorName}
      avatar={eventInfo?.hostAvatar}
      live={model.isLive && pb.phase !== 'ended'}
      viewerCount={model.viewerCount}
      onGift={giftsEnabled ? openGift : undefined}
      onLike={() => react('heart')}
    />
  ) : (
    <EventInfo
      title={model.title}
      tagline={eventInfo?.tagline}
      location={eventInfo?.location}
      hostName={eventInfo?.hostName ?? model.creatorName}
      live={model.isLive && pb.phase !== 'ended'}
      viewerCount={model.viewerCount}
    />
  );
  const gifts = giftsEnabled ? <GiftBar given={chat.givenGifts} whole={chat.giftsWhole} onOpen={openGifts} /> : null;
  const wishes = (
    <Naming event={eventInfo?.naming}><WishesPanel eventId={model.eventId} title={model.title} closed={eventInfo?.wishesClosed} invites={eventInfo?.allowWishInvites} bottomInset={insets.bottom} /></Naming>
  );

  /* ── Tablet / desktop: video + info left, chat right ── */
  if (wide) {
    return (
      <View style={styles.root}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar style="light" />
        <View style={styles.wideRow}>
          <View style={styles.wideMain}>
            <EventHeader title={model.title} onBack={goBack} onShare={openShare} topInset={insets.top} extra={watchOnTv} />
            <LivePlayer>{video}</LivePlayer>
            {info}
            {gifts}
            <Naming event={eventInfo?.naming}>{next ? <Tabs value={tab} onChange={setTab} /> : <EventTabs value={tab} onChange={setTab} />}</Naming>
            {tab === 'live' ? (
              <View style={styles.railRow}>
                <ReactionRail onReact={react} onGift={giftsEnabled ? openGift : undefined} />
              </View>
            ) : (
              wishes
            )}
          </View>
          <View style={[styles.sideChat, { width: CHAT_SIDE_WIDTH, paddingTop: insets.top }]}>{chatPanel}</View>
        </View>
        {sheets}
      </View>
    );
  }

  /* ── Phone portrait ── */
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      {next ? <next.Air src={eventInfo?.coverUrl} /> : null}
      {keyboardUp || v2 ? null : <EventHeader title={model.title} onBack={goBack} onShare={openShare} topInset={insets.top} extra={watchOnTv} />}
      <LivePlayer topInset={keyboardUp || v2 ? insets.top : 0}>{video}</LivePlayer>
      {keyboardUp ? null : (
        <>
          {info}
          {gifts}
          <Naming event={eventInfo?.naming}>{next ? <Tabs value={tab} onChange={setTab} /> : <EventTabs value={tab} onChange={setTab} />}</Naming>
        </>
      )}
      {tab === 'live' ? (
        <>
          {keyboardUp || next ? null : (
            <View style={styles.railRow}>
              <ReactionRail onReact={react} onGift={giftsEnabled ? openGift : undefined} />
            </View>
          )}
          <View style={[styles.chatWrap, !ui.chatOpen && styles.chatCollapsed]}>{chatPanel}</View>
        </>
      ) : (
        <View style={styles.chatWrap}>{wishes}</View>
      )}
      {sheets}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: V.bg },
  fsRoot: { flex: 1, backgroundColor: onMedia.black },
  fsRail: { position: 'absolute' },
  clip: { overflow: 'hidden' },
  railRow: { paddingHorizontal: 14, paddingVertical: 12 },
  chatWrap: { flex: 1, marginTop: 4 },
  chatCollapsed: { flex: 0 },
  wideRow: { flex: 1, flexDirection: 'row' },
  wideMain: { flex: 1 },
  sideChat: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: V.border, backgroundColor: V.surface },
});
