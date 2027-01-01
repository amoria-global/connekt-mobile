/**
 * The door. One line for whoever has an account, one pink button for whoever only wants their photos, and everything to press below, where the
 * thumb is. What happens with the answers is in features/auth/hooks/useSignIn.ts.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, useWindowDimensions, View, type TextInput } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HELP_HREF } from '@/components/help/GlobalHelpButton';
import { LanguageSelectorSheet } from '@/components/LanguageSelectorSheet';
import { AppleButton } from '@/features/auth/AppleButton';
import { ChooseRoleBottomSheet } from '@/features/auth/ChooseRoleBottomSheet';
import { useCodeSignInOffered } from '@/features/auth/codeSignIn';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { isIdentifier, useSignIn } from '@/features/auth/hooks/useSignIn';
import type { CustomerType } from '@/features/auth/types';
import { ExploreChoiceSheet } from '@/features/hybrid/ExploreChoiceSheet';
import { pendingPostEvent } from '@/features/hybrid/postEventIntent';
import { InviteNotice } from '@/features/workspace/InviteNotice';
import { InvitePaste } from '@/features/workspace/InvitePaste';
import { useInvitePlan } from '@/features/workspace/useInvitePlan';
import { translateShared } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { useTheme } from '@/theme';
import { Btn, feel, Field, FIXED, LookProvider, Pen, Print, Round, Sheet, T, useLook, type Icon } from '../kit';
import { useDoorWords } from './words';

const LINE = [[require('../../../assets/next/line-1.webp'), 0.05, 20, -5, 1], [require('../../../assets/next/line-2.webp'), 0.33, 40, 2, 1.18], [require('../../../assets/next/line-3.webp'), 0.7, 18, 6, 0.98]] as const, FACE = require('../../../assets/next/face.webp');
type Known = { email?: string; firstName?: string; lastName?: string };

export default function Door() {
  const { isDark } = useTheme();
  return <LookProvider day={!isDark}><StatusBar style={isDark ? 'light' : 'dark'} /><Inside /></LookProvider>;
}

function Inside() {
  const l = useLook(), w = useDoorWords(), safe = useSafeAreaInsets(), router = useRouter(), signIn = useSignIn(), calm = useReducedMotion(), team = useCodeSignInOffered(), { width: W, height: H } = useWindowDimensions(), code = useLanguage((s) => s.language);
  const params = useLocalSearchParams<{ selectRole?: string; email?: string; firstName?: string; lastName?: string; invite?: string; known?: string }>(), invite = useInvitePlan(params.invite), plan = invite.plan;
  const [mail, setMail] = useState(typeof params.known === 'string' ? params.known : ''), [key, setKey] = useState(''), [asked, setAsked] = useState(!!params.known), [wrong, setWrong] = useState(''), [badKey, setBadKey] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(false), keyRef = useRef<TextInput>(null), mailRef = useRef<TextInput>(null);
  const [typing, setTyping] = useState(false), [around, setAround] = useState(false), [events, setEvents] = useState(false), [tongue, setTongue] = useState(false), [posting, setPosting] = useState(() => pendingPostEvent.has()), [roles, setRoles] = useState(false), [known, setKnown] = useState<Known | null>(null);
  useEffect(() => { const a = Keyboard.addListener('keyboardDidShow', () => setTyping(true)), b = Keyboard.addListener('keyboardDidHide', () => setTyping(false)); return () => { a.remove(); b.remove(); }; }, []);
  // Joining found that this address has an account already and sends it here.
  useEffect(() => { if (typeof params.known === 'string' && params.known) { setMail(params.known); setAsked(true); } }, [params.known]);
  // Google or Apple knew somebody who has no account here: what they proved is carried into joining.
  useEffect(() => {
    if (params.selectRole !== '1') return;
    setKnown(params.email || params.firstName || params.lastName ? { email: params.email, firstName: params.firstName, lastName: params.lastName } : null);
    setRoles(true);
  }, [params.selectRole, params.email, params.firstName, params.lastName]);
  // An invitation for an address without an account leads to joining; for one with an account it writes the address here.
  useEffect(() => {
    if (!plan || !invite.id) return;
    if (plan.requireSignup) { router.replace({ pathname: '/signup', params: { role: 'Photographer', invite: invite.id } }); return; }
    if (plan.view === 'login' && plan.email) { setMail(plan.email); setAsked(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan?.key]);

  const join = (who: Known | null) => { setBad(''); setKnown(who); setRoles(true); };
  const chosen = (role: CustomerType) => {
    setRoles(false);
    router.push({ pathname: '/signup', params: { role, ...(known?.email ? { email: known.email } : {}), ...(known?.firstName ? { firstName: known.firstName } : {}), ...(known?.lastName ? { lastName: known.lastName } : {}), ...(role === 'Photographer' && invite.id ? { invite: invite.id } : {}) } });
  };
  const next = () => { if (!isIdentifier(mail)) { setWrong(w.wrongMail); return; } setWrong(''); setAsked(true); setTimeout(() => keyRef.current?.focus(), 180); };
  const again = () => { setAsked(false); setKey(''); setBad(''); setBadKey(''); };
  const enter = async () => {
    if (busy) return;
    if (!isIdentifier(mail)) { setAsked(false); setWrong(w.wrongMail); return; }
    if (!key) { setBadKey(w.noPassword); return; }
    setBusy(true); setBad(''); setBadKey('');
    try { setBad(translateShared((await signIn(mail, key)) ?? '', code).replace(/^Invalid credentials$/, 'The email or the password is not right.')); } finally { setBusy(false); }
  };
  const shut = useCallback(() => setAround(false), []), away = (then: () => void) => { setAround(false); setTimeout(then, 240); };
  const signInToPost = () => { setPosting(true); setTimeout(() => mailRef.current?.focus(), 250); };
  const top = typing ? safe.top + 96 : Math.max(safe.top + 176, H * 0.4), p = Math.min(W * 0.32, (top - safe.top - 92) / 1.42), step = calm ? undefined : FadeInDown.duration(220);

  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} bounces={false}>
        <View style={{ height: top, overflow: 'hidden', backgroundColor: l.dark ? l.pale : l.hollow }}>
          <View style={{ position: 'absolute', left: -40, right: -40, top: safe.top - 20, height: 100, borderBottomWidth: 1.5, borderColor: l.tick, borderBottomLeftRadius: W, borderBottomRightRadius: W }} />
          {!typing && LINE.map(([src, x, y, turn, s], i) => (
            <View key={x} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: W * x, top: safe.top + y + 44, zIndex: i === 1 ? 2 : 1 }}>
              <Print src={src} w={p * s} h={p * s * 1.14} turn={turn} />
              <View style={{ position: 'absolute', left: (p * s) / 2 - 5, top: -13, width: 10, height: 28, borderRadius: 2, backgroundColor: FIXED.gold[2], boxShadow: '0 2px 3px rgba(0,0,0,0.4)' }} />
            </View>
          ))}
          <View style={{ position: 'absolute', left: 8, right: 8, top: safe.top + 2, zIndex: 3, flexDirection: 'row', alignItems: 'center' }}>
            {asked && <Round icon="arrow-back" label={w.back} onPress={again} />}<View style={{ flex: 1 }} />
            <Pressable accessibilityRole="button" accessibilityLabel={`${w.language}: ${code.toUpperCase()}`} onPress={() => { feel(); setTongue(true); }} style={{ minWidth: 44, minHeight: 44, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="globe-outline" size={20} color={l.ink} /><T b>{code.toUpperCase()}</T></Pressable>
            <Round icon="help-circle-outline" label={w.help} onPress={() => router.push(HELP_HREF as Href)} />
          </View>
        </View>

        <View style={{ flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 18, paddingBottom: safe.bottom + 12, gap: 13 }}>
          <View style={{ gap: 5 }}><Pen text={asked ? w.key : w.hello} />{!asked && <T c={l.soft}>{w.line}</T>}</View>
          {posting && (
            <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, backgroundColor: FIXED.owed }}>
              <Ionicons name="megaphone-outline" size={22} color={FIXED.paperInk} /><View style={{ flex: 1 }}><T b c={FIXED.paperInk}>{w.post}</T><T c={FIXED.paperInk}>{w.postLine}</T></View>
              <Pressable accessibilityRole="button" accessibilityLabel={w.cancel} hitSlop={12} onPress={() => { pendingPostEvent.clear(); setPosting(false); }}><Ionicons name="close" size={22} color={FIXED.paperInk} /></Pressable>
            </View>
          )}
          {plan ? <InviteNotice plan={plan} /> : null}
          <View style={{ flex: 1 }} />

          {asked ? (
            <Animated.View key="key" entering={step} style={{ gap: 13 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="person-circle-outline" size={26} color={l.navy} /><T b numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1 }}>{mail.trim()}</T><Btn title={w.other} tone="text" small onPress={() => { again(); setTimeout(() => mailRef.current?.focus(), 180); }} /></View>
              <Field label={w.password} value={key} onChange={(v) => { setKey(v); setBadKey(''); }} wrong={badKey} inputRef={keyRef} secureTextEntry eye={[w.show, w.hide]} autoCapitalize="none" autoComplete="current-password" returnKeyType="go" onSubmitEditing={() => void enter()} />
              {!!bad && <T c={l.red} accessibilityRole="alert" accessibilityLiveRegion="polite">{bad}</T>}
              <Btn title={w.enter} wide busy={busy} onPress={() => void enter()} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
                <Btn title={w.forgot} tone="text" small onPress={() => router.push({ pathname: '/forgot-password', params: { email: mail.trim() } })} />
                {team && <Btn title={w.team} tone="text" small onPress={() => router.push({ pathname: '/login-code', params: { email: mail.trim() } } as never)} />}
              </View>
            </Animated.View>
          ) : (
            <Animated.View key="who" entering={step} style={{ gap: 13 }}>
              {!typing && (
                <Pressable accessibilityRole="button" accessibilityLabel={`${w.find}. ${w.findLine}`} onPress={() => { feel('press'); router.push('/find-photos'); }} style={({ pressed }) => ({ minHeight: 64, borderRadius: 32, paddingLeft: 7, paddingRight: 20, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: l.pink, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
                  <Image source={FACE} style={{ width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: FIXED.white }} contentFit="cover" contentPosition="top" />
                  <View style={{ flex: 1 }}><T k="h3" part c={FIXED.white}>{w.find}</T><T k="fine" c={FIXED.white}>{w.findLine}</T></View><Ionicons name="scan-outline" size={26} color={FIXED.white} />
                </Pressable>
              )}
              <Field label="" hint={w.mail} value={mail} onChange={(v) => { setMail(v); setWrong(''); }} wrong={wrong} inputRef={mailRef} autoCapitalize="none" autoComplete="username" keyboardType="email-address" returnKeyType="next" onSubmitEditing={next} end={<Btn title={w.on} tone="navy" small onPress={next} style={{ minHeight: 42, marginRight: -13, alignSelf: 'center' }} />} />
              <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><GoogleButton mode="login" label="Google" onNeedsRole={(who) => join(who)} /></View><View style={{ flex: 1 }}><AppleButton mode="login" label="Apple" onNeedsRole={(who) => join(who)} /></View></View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 18 }}><Btn title={w.around} tone="text" small onPress={() => setAround(true)} /><Btn title={w.fresh} tone="text" small onPress={() => join(null)} /></View>
            </Animated.View>
          )}
        </View>
      </ScrollView>

      <Sheet open={around} onClose={shut} title={w.look} closeLabel={w.close} fit>
        <View style={{ paddingHorizontal: 20, paddingBottom: 18 }}><T c={l.soft} style={{ paddingBottom: 6 }}>{w.lookLine}</T>
          <Way icon="play-circle-outline" name={w.live} line={w.liveLine} onPress={() => away(() => setEvents(true))} />
          <Way icon="images-outline" name={w.clips} line={w.clipsLine} onPress={() => away(() => router.push('/explore' as Href))} />
          <Way icon="scan-outline" name={w.find} line={w.findLine} onPress={() => away(() => router.push('/find-photos'))} />
          <View style={{ paddingTop: 12 }}><InvitePaste onAdopt={(text) => { const ok = invite.adopt(text); if (ok) setAround(false); return ok; }} /></View>
        </View>
      </Sheet>
      <ExploreChoiceSheet visible={events} onClose={() => setEvents(false)} signedIn={false} onSignInRequired={signInToPost} />
      <ChooseRoleBottomSheet visible={roles} onClose={() => setRoles(false)} onSelectRole={chosen} />
      <LanguageSelectorSheet visible={tongue} onClose={() => setTongue(false)} />
    </View>
  );
}

function Way({ icon, name, line, onPress }: { icon: Icon; name: string; line: string; onPress: () => void }) {
  const l = useLook();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}. ${line}`} onPress={() => { feel(); onPress(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 13, borderBottomWidth: 1, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={28} color={l.navy} /><View style={{ flex: 1 }}><T k="h3" part>{name}</T><T c={l.soft}>{line}</T></View>
    </Pressable>
  );
}
