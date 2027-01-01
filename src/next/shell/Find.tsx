/**
 * Finding a room or something of one's own. The rooms come from the same list as the dial, so what somebody reads there is what they can type
 * here. From two letters on, their own events, clients and packages are looked up on the server, as in the dashboards (app/look/Search.tsx).
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/api/client';
import { useRole } from '@/features/auth/role';
import { titleCasePlace } from '@/features/hybrid/offerPresentation';
import { useLanguage } from '@/store/language';
import { Field, Nothing, Sheet, T, useLook, type Icon } from '../kit';
import { allRooms } from './rooms';
import { usePlace } from './Shell';
import { useShellWords } from './words';
import { localeOf } from '../locale';

type Hit = { id: string; title: string; date?: string };
type Row = { key: string; name: string; line?: string; href: string; icon: Icon };
/** Without accents and capitals, so "evenements" finds "Événements". */
export const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const day = (s: string | undefined, language: string) => { const d = s ? new Date(s.length === 10 ? `${s}T12:00` : s) : null; return d && !Number.isNaN(+d) ? d.toLocaleDateString(localeOf(language), { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };

export default function Find({ open, onClose }: { open: boolean; onClose: () => void }) {
  const w = useShellWords(), s = w.search, l = useLook(), place = usePlace(), router = useRouter(), { isPhotographer, isCoordinator } = useRole(), language = useLanguage((x) => x.language), [q, setQ] = useState(''), [mine, setMine] = useState<Row[]>([]), [state, setState] = useState<'' | 'wait' | 'bad'>('');
  const need = plain(q), base = isPhotographer ? 'photographer' : isCoordinator ? 'coordinator' : 'customer';
  useEffect(() => {
    if (!open || need.length < 2) { setMine([]); setState(''); return undefined; }
    let on = true; setState('wait');
    const later = setTimeout(() => {
      api.get<{ action?: number; data?: { events?: Hit[]; clients?: Hit[]; packages?: Hit[] } }>(`/${base}/search?q=${encodeURIComponent(q.trim())}`).then((r) => {
        if (!on) return;
        if (r?.action !== 1) throw new Error('refused');
        const row = (kind: string, icon: Icon, href: (x: Hit) => string) => (x: Hit): Row => ({ key: `${kind}${x.id}`, name: titleCasePlace(x.title), line: [kind, day(x.date, language)].filter(Boolean).join(', '), icon, href: href(x) });
        setMine([...(r.data?.events ?? []).map(row(s.event, 'ticket-outline', (x) => `/event/${x.id}`)), ...(r.data?.clients ?? []).map(row(s.client, 'person-outline', (x) => `/client/${x.id}`)), ...(r.data?.packages ?? []).map(row(s.package, 'pricetag-outline', () => '/packages'))]);
        setState('');
      }).catch(() => { if (on) { setMine([]); setState('bad'); } });
    }, 250);
    return () => { on = false; clearTimeout(later); };
  }, [open, need, q, base, language, s]);
  const rooms = useMemo((): Row[] => allRooms(place).map((r) => ({ key: r.key, name: w.rooms[r.key], href: r.href, icon: r.icon })).filter((r) => !need || plain(r.name).includes(need)), [place, need, w]);
  const go = (r?: Row) => { if (!r) return; onClose(); setQ(''); router.push(r.href as Href); };
  const list = (rows: Row[]) => rows.map((r) => (
    <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={r.line ? `${r.name}, ${r.line}` : r.name} onPress={() => go(r)} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={r.icon} size={21} color={l.soft} /><View style={{ flex: 1, paddingVertical: 8 }}><T b numberOfLines={2}>{r.name}</T>{!!r.line && <T k="fine">{r.line}</T>}</View>
    </Pressable>
  ));
  return (
    <Sheet open={open} onClose={onClose} title={s.title} closeLabel={w.close} high={0.9}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}><Field label="" hint={s.hint} icon="search" value={q} onChange={setQ} autoFocus returnKeyType="go" autoCapitalize="none" onSubmitEditing={() => go([...mine, ...rooms][0])} /></View>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        {state === 'bad' && <T k="fine" c={l.wait} accessibilityRole="alert" style={{ paddingVertical: 10 }}>{s.bad}</T>}
        {state === 'wait' && !rooms.length && <T k="fine" style={{ paddingVertical: 10 }}>{s.wait}</T>}
        {list(mine)}{list(rooms)}
        {!state && !mine.length && !rooms.length && <Nothing title={s.none(q.trim())} line={s.noneLine} />}
      </ScrollView>
    </Sheet>
  );
}
