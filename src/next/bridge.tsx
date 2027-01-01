/**
 * The shared pieces of the pages, drawn anew. Each takes exactly what the older one takes, so a page keeps its logic, its words and its tests and
 * only its surface changes. The older files hand over to these behind the switch (shell/flag.ts) and go away with 3.0.0.
 */
import { useRef, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedT } from '@/i18n/sharedStrings';
import { selectIsShared, useWorkspace } from '@/store/workspace';
import { penned, useDoorWords } from './door/words';
import { Brackets, Btn, F, feel, FIXED, Missing as Lost, Nothing, Pen, Round, Shape, T, useLook, type Icon } from './kit';
import { useCounts } from './shell/counts';
import { useShellWords } from './shell/words';

const EDGE = 20, BIG = 1.6;
type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'error' | 'teal' | 'info' | 'neutral' | 'live' | 'active' | 'pending';
/** A tone as the ink of a word. Colour never stands alone: a sign or the word itself says the same. */
export const useTone = () => {
  const l = useLook();
  return (t: Tone): string => ({ primary: l.navy, info: l.navy, accent: l.pinkInk, success: l.good, active: l.good, teal: l.good, warning: l.wait, pending: l.wait, error: l.red, live: l.red, neutral: l.soft })[t];
};
const SIGN: Partial<Record<Tone, Icon>> = { success: 'checkmark-circle', warning: 'time', pending: 'time', error: 'alert-circle', info: 'information-circle', neutral: 'ellipse-outline', live: 'radio', active: 'sync' };

export function SectionHeader({ title, subtitle, actionLabel, onAction, right, flush }: { title: string; subtitle?: string; actionLabel?: string; onAction?: () => void; right?: ReactNode; flush?: boolean }) {
  const l = useLook(), { tr } = useSharedT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: flush ? 0 : EDGE, marginTop: 30, marginBottom: 10 }}>
      <View style={{ flex: 1, gap: 2 }}><Pen text={penned(tr(title))} k="h2" />{!!subtitle && <T c={l.soft}>{tr(subtitle)}</T>}</View>
      {right}{!!actionLabel && onAction && <Btn title={tr(actionLabel)} tone="text" small onPress={onAction} />}
    </View>
  );
}

/** What something comes to. The name stands above the figure, and there is no box around either. */
export function MetricCard({ label, value, caption, tone = 'primary', onPress, loading, accessibilityHint, style }: { label: string; value: string; caption?: string; icon?: Icon; tone?: 'primary' | 'accent' | 'success' | 'warning'; onPress?: () => void; loading?: boolean; accessibilityHint?: string; style?: StyleProp<ViewStyle> }) {
  const l = useLook(), { tr } = useSharedT(), ink = useTone()(tone), say = loading ? tr(label) : `${tr(label)}, ${value}${caption ? `, ${tr(caption)}` : ''}`;
  return (
    <Pressable disabled={!onPress} accessible accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={say} accessibilityHint={accessibilityHint} onPress={() => { feel(); onPress?.(); }} style={({ pressed }) => [{ flex: 1, minWidth: 130, gap: 2, paddingVertical: 12, borderTopWidth: 1, borderColor: l.rule, opacity: pressed ? 0.6 : 1 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T c={l.soft} style={{ flexShrink: 1 }}>{tr(label)}</T>{onPress && <Ionicons name="chevron-forward" size={15} color={l.soft} />}</View>
      {loading ? <Shape h={30} w="70%" r={6} /> : <T b c={tone === 'primary' ? l.ink : ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: 29, lineHeight: 34, fontVariant: ['tabular-nums'] }}>{value}</T>}
      {!!caption && <T k="fine">{tr(caption)}</T>}
    </Pressable>
  );
}

export function ActionButton({ label, icon, onPress, variant = 'secondary', disabled, busy, badge, caption, compact, style }: { label: string; icon?: Icon; onPress: () => void; variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'accent' | 'teal'; disabled?: boolean; busy?: boolean; badge?: number; caption?: string; compact?: boolean; style?: StyleProp<ViewStyle> }) {
  const l = useLook(), { tr } = useSharedT(), off = !!(disabled || busy), full = variant === 'primary' || variant === 'accent', quiet = variant === 'tertiary';
  const ink = full ? FIXED.white : variant === 'destructive' ? l.red : l.navy, back = variant === 'primary' ? l.fill : variant === 'accent' ? l.pink : undefined;
  return (
    <Pressable onPress={off ? undefined : () => { feel(full ? 'press' : 'tick'); onPress(); }} disabled={off} accessibilityRole="button" accessibilityLabel={badge ? `${tr(label)}, ${badge}` : tr(label)} accessibilityState={{ disabled: off, busy: !!busy }} hitSlop={compact ? 4 : 0}
      style={({ pressed }) => [{ minHeight: compact ? 42 : 48, paddingHorizontal: quiet ? 6 : compact ? 16 : 20, paddingVertical: 6, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: back, borderWidth: full || quiet ? 0 : 1.5, borderColor: ink, opacity: off && !busy ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {busy ? <ActivityIndicator size="small" color={ink} /> : icon && <Ionicons name={icon} size={19} color={ink} />}
      <View style={{ flexShrink: 1 }}><Text maxFontSizeMultiplier={BIG} style={{ fontFamily: F.bold, fontSize: 17, lineHeight: 21, color: ink, textAlign: caption ? 'left' : 'center', textDecorationLine: quiet ? 'underline' : 'none' }}>{tr(label)}</Text>{!!caption && <T k="fine" c={full ? FIXED.white : l.soft}>{tr(caption)}</T>}</View>
      {!!badge && <View style={{ minWidth: 23, minHeight: 23, borderRadius: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: l.pink }}><T k="fine" b c={FIXED.white}>{badge > 99 ? '99+' : badge}</T></View>}
    </Pressable>
  );
}

/** A sign at the start of a row. It has no box: the sign is enough. */
export function Sign({ icon, tone = 'primary', size = 34 }: { icon: Icon; tone?: Tone; size?: number; glow?: boolean }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={Math.round(Math.min(30, size * 0.72))} color={useTone()(tone)} /></View>;
}

/** A state, as a sign and a word in its own ink. Only what is on air right now gets a filled flag. */
export function State({ label, tone = 'neutral', icon, dot = true }: { label: string; tone?: Tone; icon?: Icon; dot?: boolean }) {
  const ink = useTone()(tone), { tr } = useSharedT(), sign = icon ?? SIGN[tone];
  if (tone === 'live') return <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 2, borderRadius: 3, backgroundColor: FIXED.live }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: FIXED.white }} /><T k="fine" b c={FIXED.white}>{tr(label)}</T></View>;
  return <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5 }}>{dot && sign && <Ionicons name={sign} size={16} color={ink} />}<T k="fine" b c={ink} style={{ flexShrink: 1 }}>{tr(label)}</T></View>;
}

/** One of several filters. The chosen one is filled. */
export function Chip({ label, selected, onPress, count, accessibilityLabel }: { label: string; selected: boolean; onPress: () => void; count?: number; accessibilityLabel?: string; compact?: boolean }) {
  const l = useLook(), { tr } = useSharedT(), word = tr(label);
  return (
    <Pressable onPress={() => { feel(); onPress(); }} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={accessibilityLabel ?? (count != null ? `${word}, ${count}` : word)} hitSlop={{ top: 4, bottom: 4 }}
      style={{ minHeight: 38, paddingHorizontal: 15, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: selected ? l.fill : l.edge, backgroundColor: selected ? l.fill : undefined }}>
      <T b c={selected ? FIXED.white : l.ink}>{word}</T>{count != null && <T c={selected ? FIXED.white : l.soft}>{count}</T>}
    </Pressable>
  );
}

/** The parts of one page, as words. The brackets of the camera stand around the one that is open, as in the dial. */
export function Words<K extends string>({ tabs, value, onChange, label, edge = 0 }: { tabs: readonly { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void; label?: string; edge?: number }) {
  const l = useLook(), { tr } = useSharedT(), box = useRef<ScrollView>(null);
  return (
    <ScrollView ref={box} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={label} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: edge, paddingVertical: 4 }}>
      {tabs.map((t) => { const on = t.key === value; return (
        <Pressable key={t.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.count ? `${tr(t.label)}, ${t.count}` : tr(t.label)} onLayout={(e) => { if (on) box.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 80), animated: false }); }} onPress={() => { if (!on) { feel(); onChange(t.key); } }}>
          <Brackets on={on} arm={9} style={{ minHeight: 44, paddingHorizontal: 12, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' }}><T b c={on ? l.ink : l.soft} style={{ fontSize: 18 }}>{tr(t.label)}</T>{!!t.count && <T c={l.pinkInk} b>{t.count}</T>}</Brackets>
        </Pressable>); })}
    </ScrollView>
  );
}

export function SkeletonCard({ height = 96 }: { height?: number }) {
  return <View accessibilityLabel="Loading" accessibilityRole="progressbar" style={{ marginHorizontal: EDGE, minHeight: height, gap: 10, paddingVertical: 12 }}><Shape h={16} w="40%" r={6} /><Shape h={Math.max(28, height - 62)} /></View>;
}

export function SkeletonList({ rows = 3, accessibilityLabel = 'Loading' }: { rows?: number; accessibilityLabel?: string }) {
  return <View accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel}>{Array.from({ length: rows }, (_, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}><Shape h={66} w={58} r={3} /><View style={{ flex: 1, gap: 8 }}><Shape h={18} w="62%" r={6} /><Shape h={14} w="38%" r={6} /></View></View>)}</View>;
}

export function ErrorNotice({ message, onRetry, flush }: { message: string; onRetry?: () => void; compact?: boolean; flush?: boolean }) {
  const l = useLook(), { tr } = useSharedT();
  return <View style={{ marginHorizontal: flush ? 0 : EDGE }}>{onRetry ? <Lost say={tr(message)} again={tr('Try again')} onAgain={onRetry} /> : <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, paddingVertical: 12 }}><Ionicons name="alert-circle-outline" size={21} color={l.red} /><T c={l.red} style={{ flex: 1 }}>{tr(message)}</T></View>}</View>;
}

export function EmptyNote({ title, body, actionLabel, onAction, compact }: { icon?: Icon; title: string; body?: string; actionLabel?: string; onAction?: () => void; compact?: boolean }) {
  const l = useLook(), { tr } = useSharedT(), deed = !!actionLabel && !!onAction && <Btn title={tr(actionLabel)} tone="line" small={compact} onPress={onAction} />;
  if (!compact) return <View style={{ marginHorizontal: EDGE }}><Nothing title={penned(tr(title))} line={body ? tr(body) : undefined}>{deed || undefined}</Nothing></View>;
  return <View style={{ marginHorizontal: EDGE, gap: 4, paddingVertical: 6 }}><T k="h3">{tr(title)}</T>{!!body && <T c={l.soft}>{tr(body)}</T>}{deed && <View style={{ marginTop: 8 }}>{deed}</View>}</View>;
}

type Deed = { label: string; onPress: () => void; raised?: boolean };
export function EmptyState({ title, message, action, secondary, card = true }: { icon: Icon; title: string; message: string; action?: Deed; secondary?: Deed; art?: ReactNode; card?: boolean }) {
  const { tr } = useSharedT();
  return <View style={card ? undefined : { flex: 1, justifyContent: 'center', paddingHorizontal: EDGE }}><Nothing title={penned(tr(title))} line={tr(message)}>{(action || secondary) && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>{action && <Btn title={tr(action.label)} tone={action.raised ? 'pink' : 'navy'} onPress={action.onPress} />}{secondary && <Btn title={tr(secondary.label)} tone="line" onPress={secondary.onPress} />}</View>}</Nothing></View>;
}

/** Part of a page. A hair line ends it, a box would only shout. */
export function Section({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const l = useLook(), f = (StyleSheet.flatten(style) ?? {}) as ViewStyle, { backgroundColor: _b, borderRadius: _r, borderWidth: _w, borderColor: _c, padding: _p, paddingHorizontal: _h, boxShadow: _s, marginHorizontal: m, ...rest } = f as ViewStyle & { boxShadow?: unknown };
  return <View style={[{ marginHorizontal: m ?? EDGE, paddingVertical: 16, borderBottomWidth: 1, borderColor: l.rule }, rest]}>{children}</View>;
}

/** The head of a main room that has no picture of its own: back where there is a way back, the letters and the news. */
export function TopBar({ back, onBack }: { back?: boolean; onBack?: () => void }) {
  const l = useLook(), safe = useSafeAreaInsets(), router = useRouter(), counts = useCounts(), w = useShellWords(), back_ = useDoorWords().back, shared = useWorkspace(selectIsShared);
  return (
    <View style={{ position: 'absolute', zIndex: 20, left: 0, right: 0, top: 0, height: safe.top + 60, paddingTop: safe.top, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: l.page }}>
      {back && <Round icon="arrow-back" label={back_} onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/' as Href)))} />}<View style={{ flex: 1 }} />
      {!shared && <Round icon="notifications-outline" label={w.rooms.news} badge={counts.news || undefined} onPress={() => router.push('/notifications' as Href)} />}<Round icon="chatbubble-outline" label={w.rooms.letters} badge={counts.letters || undefined} onPress={() => router.push('/inbox' as Href)} />
    </View>
  );
}

/** The name of a page in its head. Long names get smaller before they are cut. */
export function HeadTitle({ children }: { children?: string }) {
  const l = useLook(), { tr } = useSharedT();
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: F.bold, fontSize: 24, color: l.ink }}>{tr(children ?? '')}</Text>;
}

/** The head of a page title that stands on the page itself. */
export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const l = useLook(), { tr } = useSharedT();
  return <View style={{ paddingHorizontal: EDGE, paddingTop: 14, paddingBottom: 12, gap: 3 }}><Pen text={penned(tr(title))} />{!!subtitle && <T c={l.soft}>{tr(subtitle)}</T>}</View>;
}

type Row = { icon: Icon; tone?: Tone; title: string; caption?: string; onPress: () => void; badge?: number | string; accessibilityLabel?: string };
/** A way to another page: a sign, words large enough to read, and an arrow. */
export function NavRow({ icon, tone = 'primary', title, caption, onPress, badge, accessibilityLabel }: Row) {
  const l = useLook(), ink = useTone()(tone);
  return (
    <Pressable onPress={() => { feel(); onPress(); }} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={23} color={ink} /><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{title}</T>{!!caption && <T k="fine">{caption}</T>}</View>
      {!!badge && <View style={{ minWidth: 24, minHeight: 24, borderRadius: 12, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: l.pink }}><T k="fine" b c={FIXED.white}>{badge}</T></View>}<Ionicons name="chevron-forward" size={18} color={l.mute} />
    </Pressable>
  );
}

type Answer = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
/** A question of the app. It stands low, near the thumb, and the safe answer is always there. */
export function Question({ title, message, buttons, onPress, onBack }: { title: string; message?: string; buttons: readonly Answer[]; onPress: (b: Answer) => void; onBack: () => void }) {
  const l = useLook(), safe = useSafeAreaInsets(), { height } = useWindowDimensions(), { tr } = useSharedT(), order = [...buttons].sort((a, b) => Number(a.style === 'cancel') - Number(b.style === 'cancel')), main = order.findIndex((b) => b.style !== 'cancel' && b.style !== 'destructive');
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onBack} statusBarTranslucent>
      <View accessibilityViewIsModal style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: FIXED.shade }}><Pressable style={StyleSheet.absoluteFill} accessibilityLabel={tr('Close')} onPress={onBack} />
        <View style={{ maxWidth: 560, width: '100%', alignSelf: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: l.dark ? l.card : l.page, paddingHorizontal: EDGE, paddingTop: 24, paddingBottom: Math.max(safe.bottom, 12) + 10, gap: 10 }}>
          <T k="h2">{tr(title)}</T>{!!message && <ScrollView bounces={false} style={{ maxHeight: height * 0.4, flexGrow: 0 }}><T c={l.soft}>{tr(message)}</T></ScrollView>}
          <View style={{ gap: 10, marginTop: 10 }}>{order.map((b, i) => { const red = b.style === 'destructive', full = red || i === main; return (
            <Pressable key={`${i}${b.text}`} accessibilityRole="button" onPress={() => { feel(full ? 'press' : 'tick'); onPress(b); }} style={({ pressed }) => ({ minHeight: 50, borderRadius: 25, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: red ? FIXED.live : full ? l.fill : undefined, borderWidth: full ? 0 : 1.5, borderColor: l.navy, opacity: pressed ? 0.85 : 1 })}><T k="label" c={full ? FIXED.white : l.navy} style={{ fontSize: 18, textAlign: 'center' }}>{tr(b.text ?? 'OK')}</T></Pressable>); })}</View>
        </View>
      </View>
    </Modal>
  );
}

// The names under which the older files ask for the pieces above.
export function KitTabs<K extends string>(p: { tabs: readonly { key: K; label: string }[]; value: K; onChange: (k: K) => void; label: string }) { return <Words {...p} edge={EDGE - 12} />; }
export function Segments<V extends string>({ value, options, onChange }: { value: V; options: { label: string; value: V }[]; onChange: (v: V) => void }) { return <Words tabs={options.map((o) => ({ key: o.value, label: o.label }))} value={value} onChange={onChange} />; }
export function IconSign({ icon, tone, size = 'md' }: { icon: Icon; tone?: Tone; size?: 'sm' | 'md' | 'lg' }) { return <Sign icon={icon} tone={tone} size={{ sm: 30, md: 36, lg: 42 }[size]} />; }
export function StatusChip({ label, tone = 'primary', dot, count, onPress, selected = false, accessibilityLabel }: { label: string; tone?: Tone; dot?: boolean; count?: number; onPress?: () => void; selected?: boolean; accessibilityLabel?: string; compact?: boolean }) { return onPress ? <Chip label={label} count={count} selected={selected} onPress={onPress} accessibilityLabel={accessibilityLabel} /> : <State label={count !== undefined ? `${label} ${count}` : label} tone={tone} dot={!!dot} />; }
/** Where the head of the page says the name already, only the line below it is left. */
export function ScreenTitle({ title, subtitle, duplicatesHeader }: { title: string; subtitle?: string; duplicatesHeader?: boolean }) {
  const l = useLook(), { tr } = useSharedT();
  return duplicatesHeader ? (subtitle ? <View style={{ paddingHorizontal: EDGE, paddingVertical: 8 }}><T c={l.soft}>{tr(subtitle)}</T></View> : null) : <PageTitle title={title} subtitle={subtitle} />;
}
export function SheetTitle({ title }: { title: string }) { const { tr } = useSharedT(); return <Pen text={penned(tr(title))} k="h2" />; }
