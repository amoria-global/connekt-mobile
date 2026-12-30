import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useLanguage } from '@/store/language';
import { fonts, onMedia } from '@/theme';
import { ClipWriter, givenScript, giveScript, readMessage, STUDIO_ORIGIN, STUDIO_URL, useStudioRequest, type StudioRequest } from './studio';

/** How long the page may take to say that it is there. On a line too slow for that the phone's own camera is offered. */
const PATIENCE = 20_000;
const WORDS = {
  en: { wait: 'Opening the studio', slow: 'The studio did not open. Your connection may be slow.', camera: 'Use the normal camera', again: 'Try again', close: 'Close' },
  fr: { wait: 'Ouverture du studio', slow: 'Le studio ne s’est pas ouvert. Votre connexion est peut-être lente.', camera: 'Utiliser la caméra normale', again: 'Réessayer', close: 'Fermer' },
  es: { wait: 'Abriendo el estudio', slow: 'El estudio no se abrió. Quizá tu conexión es lenta.', camera: 'Usar la cámara normal', again: 'Intentar otra vez', close: 'Cerrar' },
};

/** Stands once at the root of the app and draws the studio when somebody records a video (studio.ts, openStudio). */
export function StudioHost() {
  const request = useStudioRequest((s) => s.request);
  useEffect(() => {
    useStudioRequest.setState((s) => ({ hosts: s.hosts + 1 }));
    return () => useStudioRequest.setState((s) => ({ hosts: s.hosts - 1 }));
  }, []);
  return request ? <StudioWindow request={request} /> : null;
}

function StudioWindow({ request }: { request: StudioRequest }) {
  const language = useLanguage((s) => s.language);
  const w = WORDS[language as keyof typeof WORDS] ?? WORDS.en;
  const insets = useSafeAreaInsets();
  const web = useRef<WebView>(null);
  const writer = useRef(new ClipWriter());
  const [allowed, setAllowed] = useState(false);
  const [state, setState] = useState<'wait' | 'here' | 'slow'>('wait');
  const [round, setRound] = useState(0);

  // On Android the window gets the camera only when the app itself holds it. A "no" leads to the page's own words about it.
  useEffect(() => {
    let on = true;
    void (async () => {
      await Camera.requestCameraPermissionsAsync().catch(() => undefined);
      await Camera.requestMicrophonePermissionsAsync().catch(() => undefined);
      if (on) setAllowed(true);
    })();
    return () => { on = false; };
  }, []);
  useEffect(() => {
    if (!allowed || state !== 'wait') return;
    const t = setTimeout(() => setState('slow'), PATIENCE);
    return () => clearTimeout(t);
  }, [allowed, state, round]);

  /** The page closes itself as soon as it begins to hand the video over; that is no "never mind", so it is noted at once and not after a write. */
  const handing = useRef(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const onMessage = (e: WebViewMessageEvent) => {
    if (!e.nativeEvent.url.startsWith(`${STUDIO_ORIGIN}/`)) return;
    const m = readMessage(e.nativeEvent.data);
    if (!m) return;
    if (m.t === 'here') {
      web.current?.injectJavaScript(giveScript(request.tell, request.max, language));
      setState('here');
    } else if (m.t === 'close') {
      if (!handing.current) request.answer(null);
    } else if (m.t === 'failed') {
      handing.current = false;
      setState('slow');
    } else {
      if (m.t === 'start') handing.current = true;
      // One after the other, in the order they came: a piece may not be written before its file was begun.
      queue.current = queue.current.then(async () => {
        if (!handing.current) return;
        try {
          if (m.t === 'start') await writer.current.start(m);
          else if (m.t === 'piece') {
            await writer.current.piece(m.i, m.data);
            web.current?.injectJavaScript(`window.__next&&window.__next(${m.i});true;`);
          } else request.answer(writer.current.end());
        } catch {
          handing.current = false;
          setState('slow');
        }
      });
    }
  };
  // Back on Android asks the page, which asks the person when a video would be lost.
  const back = () => {
    if (state !== 'here') { request.answer(null); return; }
    web.current?.injectJavaScript(`(function(){var s=document.querySelector('.st');if(s)s.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));})();true;`);
  };

  return (
    <Modal visible animationType="slide" onRequestClose={back} statusBarTranslucent>
      <View style={[s.room, Platform.OS === 'android' && { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        {allowed ? (
          <WebView
            key={round}
            ref={web}
            source={{ uri: STUDIO_URL }}
            originWhitelist={[STUDIO_ORIGIN]}
            onShouldStartLoadWithRequest={(r) => r.url.startsWith(`${STUDIO_ORIGIN}/`) || r.url.startsWith('blob:') || r.url === 'about:blank'}
            injectedJavaScriptBeforeContentLoaded={givenScript(request.tell, request.max, language)}
            injectedJavaScriptBeforeContentLoadedForMainFrameOnly
            javaScriptEnabled
            domStorageEnabled
            cacheEnabled
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            mediaCapturePermissionGrantType="grant"
            allowsBackForwardNavigationGestures={false}
            onMessage={onMessage}
            onError={() => setState('slow')}
            onHttpError={(e) => { if (e.nativeEvent.url.startsWith(STUDIO_URL)) setState('slow'); }}
            onContentProcessDidTerminate={() => setState('slow')}
            onRenderProcessGone={() => setState('slow')}
            style={s.web}
            containerStyle={s.web}
            scrollEnabled={false}
            bounces={false}
            testID="studio-web"
          />
        ) : null}
        {state !== 'here' ? (
          <View style={s.over} accessibilityLiveRegion="polite">
            {state === 'wait' ? (
              <><ActivityIndicator color={onMedia.text} size="large" /><Text style={s.text}>{w.wait}</Text></>
            ) : (
              <>
                <Text style={s.text}>{w.slow}</Text>
                <Pressable onPress={() => request.answer('camera')} accessibilityRole="button" style={[s.btn, s.main]}><Text style={[s.btnText, s.mainText]}>{w.camera}</Text></Pressable>
                <Pressable onPress={() => { handing.current = false; writer.current = new ClipWriter(); setState('wait'); setRound((n) => n + 1); }} accessibilityRole="button" style={s.btn}><Text style={s.btnText}>{w.again}</Text></Pressable>
              </>
            )}
            <Pressable onPress={() => request.answer(null)} accessibilityRole="button" style={s.btn}><Text style={s.btnText}>{w.close}</Text></Pressable>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  room: { flex: 1, backgroundColor: onMedia.black },
  web: { flex: 1, backgroundColor: onMedia.black },
  over: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32, backgroundColor: onMedia.black },
  text: { color: onMedia.text, fontFamily: fonts.medium, fontSize: 17, textAlign: 'center', marginBottom: 8 },
  btn: { minHeight: 48, minWidth: 220, paddingHorizontal: 22, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: onMedia.smoke },
  main: { backgroundColor: onMedia.text },
  btnText: { color: onMedia.text, fontFamily: fonts.bold, fontSize: 16 },
  mainText: { color: onMedia.black },
});
