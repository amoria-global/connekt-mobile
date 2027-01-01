/**
 * The room that is about the person: their photo on paper, how they like the app, and every other room as words large enough to read at arm's
 * length. Nothing is hidden behind a second menu.
 */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRole } from '@/features/auth/role';
import { getKyc } from '@/features/kyc/api';
import { WorkspaceSwitcherSheet } from '@/features/workspace/WorkspaceSwitcherSheet';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@/i18n/translations';
import { useAuth } from '@/store/auth';
import { useCurrency, type CurrencyCode } from '@/store/currency';
import { useLanguage } from '@/store/language';
import { selectActive, selectIsShared, useWorkspace } from '@/store/workspace';
import { useTheme, type ThemePreference } from '@/theme';
import { DAY, NIGHT, type Look } from '@/theme/look';
import { Ask, Brackets, Btn, Choice, feel, FIXED, Ink, LookProvider, Pen, Print, Round, T, useLook } from '../kit';
import { DIAL } from '../Dial';
import { useCounts } from './counts';
import Find from './Find';
import { penSize, type Room } from './rooms';
import { usePlace } from './Shell';
import { useShellWords } from './words';

const capital = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export default function You() {
  const { isDark } = useTheme();
  return <LookProvider day={!isDark}><Page /></LookProvider>;
}

/** Day and night as two small pictures of the app. */
function Modes({ value, onChange, names, label }: { value: ThemePreference; onChange: (v: ThemePreference) => void; names: Record<ThemePreference, string>; label: string }) {
  const l = useLook(), half = (k: Look) => <View style={{ flex: 1, backgroundColor: k.page, padding: 7, gap: 5 }}><View style={{ height: 5, width: '62%', borderRadius: 3, backgroundColor: k.ink }} /><View style={{ height: 16, borderRadius: 3, backgroundColor: k.hollow }} /><View style={{ position: 'absolute', bottom: 7, alignSelf: 'center', width: 13, height: 13, borderRadius: 7, backgroundColor: k.pink }} /></View>;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 12 }}>
      {(['dark', 'light', 'system'] as const).map((v) => { const on = v === value; return (
        <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={names[v]} onPress={() => { if (!on) { feel(); onChange(v); } }} style={{ flex: 1, maxWidth: 124, gap: 6, alignItems: 'center' }}>
          <Brackets on={on} arm={11} inset={-4} style={{ alignSelf: 'stretch' }}><View style={{ height: 70, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: l.edge, flexDirection: 'row' }}>{v !== 'light' && half(NIGHT)}{v !== 'dark' && half(DAY)}</View></Brackets>
          <T k="fine" b={on} c={on ? l.ink : l.soft} style={{ textAlign: 'center' }}>{names[v]}</T>
        </Pressable>); })}
    </View>
  );
}

function Page() {
  const l = useLook(), w = useShellWords(), y = w.you, place = usePlace(), counts = useCounts(), router = useRouter(), safe = useSafeAreaInsets(), { width: W, fontScale } = useWindowDimensions(), { role, isPhotographer } = useRole();
  const me = useAuth((s) => s.user), logout = useAuth((s) => s.logout), { preference, setPreference } = useTheme(), language = useLanguage((s) => s.language), setLanguage = useLanguage((s) => s.setLanguage), { currency, setCurrency, currencies } = useCurrency();
  const shared = useWorkspace(selectIsShared), active = useWorkspace(selectActive), choices = useWorkspace((s) => s.memberships.length), [finding, setFinding] = useState(false), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [switching, setSwitching] = useState(false), [checked, setChecked] = useState(false), [all, setAll] = useState(false);
  useEffect(() => { let on = true; if (!shared) getKyc().then((k) => { if (on) setChecked(k.status === 'APPROVED' || k.status === 'VERIFIED'); }, () => undefined); return () => { on = false; }; }, [shared]);
  const name = [capital(me?.firstName), capital(me?.lastName)].filter(Boolean).join(' '), pen = penSize(name, W, fontScale), one = (fontScale || 1) > 1.25, money = currencies.filter((c) => all || ['RWF', 'USD', 'EUR', 'KES', currency].includes(c.code));
  const leave = async () => { setBusy(true); try { await logout(); } finally { setBusy(false); setAsking(false); router.replace('/login' as Href); } };
  const word = (r: Room) => {
    const n = r.count ? counts[r.count] : 0;
    return (
      <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={n ? `${w.rooms[r.key]}, ${w.count[r.count!](n)}` : w.rooms[r.key]} onPress={() => { feel(); router.push(r.href as Href); }} style={({ pressed }) => ({ width: one ? '100%' : '50%', minHeight: 54, paddingRight: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.55 : 1 })}>
        <Ionicons name={r.icon} size={23} color={r.key === 'leave' ? l.red : l.navy} /><T b c={r.key === 'leave' ? l.red : undefined} style={{ flex: 1, fontSize: 18 }}>{w.rooms[r.key]}</T>
        {!!n && <View style={{ minWidth: 24, minHeight: 24, borderRadius: 12, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: l.pink }}><T k="fine" b c={FIXED.white}>{n}</T></View>}
      </Pressable>
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ paddingTop: safe.top + 4, paddingBottom: DIAL + safe.bottom + 50 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 10 }}><Round icon="search" label={w.search.hint} onPress={() => setFinding(true)} />{!shared && <Round icon="notifications-outline" label={w.rooms.news} badge={counts.news || undefined} onPress={() => router.push('/notifications' as Href)} />}<Round icon="chatbubble-outline" label={w.rooms.letters} badge={counts.letters || undefined} onPress={() => router.push('/inbox' as Href)} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18 }}>
          {me?.profilePicture ? <Print src={me.profilePicture} w={108} h={118} turn={-4} /> : <View style={{ width: 108, height: 126, padding: 7, borderRadius: 3, backgroundColor: FIXED.paper, transform: [{ rotate: '-4deg' }] }}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: l.fill }}><T k="h1" part c={FIXED.white}>{name.charAt(0)}</T></View></View>}
          <View style={{ flex: 1, gap: 4 }}>
            <View accessible accessibilityRole="header" accessibilityLabel={name} style={{ marginBottom: 2 }}>{name.split(' ').slice(0, 2).map((x) => <Ink key={x} word={x} size={pen} plain={l.ink} />)}</View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>{!!role && <T c={l.soft}>{y.roles[role]}</T>}{checked && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name="checkmark-circle" size={17} color={l.good} /><T b c={l.good}>{y.checked}</T></View>}</View>
            {!shared && <Btn title={y.see} tone="text" small onPress={() => router.push('/profile' as Href)} />}
          </View>
        </View>

        {shared && active ? <View style={{ marginHorizontal: 20, marginBottom: 16, padding: 14, borderRadius: 12, backgroundColor: FIXED.owed, flexDirection: 'row', alignItems: 'center', gap: 12 }}><T b c={FIXED.paperInk} style={{ flex: 1 }}>{w.shared.in(active.owner.name)}</T><Btn title={w.shared.change} small tone="navy" onPress={() => setSwitching(true)} /></View>
          : isPhotographer && choices > 0 ? <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}><Btn title={w.shared.change} icon="swap-horizontal" tone="line" small onPress={() => setSwitching(true)} /></View> : null}

        {place.groups.map((g) => (
          <View key={g.key} style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, borderTopWidth: 1, borderColor: l.rule }}>
            <Pen text={w.groups[g.key]} k="h2" /><View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{g.rooms.map(word)}</View>
            {g.key === 'account' && (
              <View style={{ gap: 18, paddingTop: 14 }}>
                <View style={{ gap: 8 }}><T k="label">{y.look}</T><Modes value={preference} onChange={setPreference} names={{ dark: y.night, light: y.day, system: y.like }} label={y.look} /></View>
                <View style={{ gap: 8 }}><T k="label">{y.tongue}</T><Choice<LanguageCode> label={y.tongue} value={language} onChange={(v) => void setLanguage(v)} options={SUPPORTED_LANGUAGES.map((x) => [x.code, x.nativeLabel])} /></View>
                <View style={{ gap: 8 }}><T k="label">{y.money}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Choice<CurrencyCode> label={y.money} value={currency} onChange={setCurrency} options={money.map((c) => [c.code, c.code])} />{!all && currencies.length > money.length && <Round icon="ellipsis-horizontal" label={y.money} onPress={() => setAll(true)} />}</View></View>
              </View>
            )}
          </View>
        ))}
        <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 14, borderTopWidth: 1, borderColor: l.rule, alignItems: 'flex-start' }}><Btn title={y.out} icon="log-out-outline" tone="line" onPress={() => setAsking(true)} /><T k="fine">{y.version(Constants.expoConfig?.version ?? '')}</T></View>
      </ScrollView>
      <Find open={finding} onClose={() => setFinding(false)} />
      <Ask open={asking} title={y.outTitle} line={y.outLine} yes={y.outYes} no={w.cancel} busy={busy} onYes={() => void leave()} onClose={() => setAsking(false)} />
      <WorkspaceSwitcherSheet visible={switching} onClose={() => setSwitching(false)} />
    </View>
  );
}
