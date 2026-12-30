/**
 * The contract of a booking on the phone: the text as the server keeps it, in the language somebody picks, both signature lines, and the
 * place to sign. The same words and the same rules as the dashboard (app/look/deal).
 */
import { useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { glassField } from '@/components/ui/GlassModal';
import { Segmented } from '@/components/ui/Segmented';
import { useHand } from '@/hooks/useHand';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, radii, spacing, useTheme } from '@/theme';
import type { ApiError } from '@/types';
import { isUnsure, setPortfolio, sharePdf, signDeal } from './api';
import { isFullName, pieces, plain, type Deal, type Lang, type Party } from './model';
import { useDealWords } from './words';

const LANGS: { value: Lang; label: string }[] = [{ value: 'en', label: 'English' }, { value: 'fr', label: 'Français' }, { value: 'es', label: 'Español' }];

function Strong({ text, style }: { text: string; style: object }) {
  const styles = useStyles();
  return <Text style={style}>{text.split(/(\*\*[^*]+\*\*)/).map((x, i) => (x.startsWith('**') ? <Text key={i} style={styles.strong}>{x.slice(2, -2)}</Text> : x))}</Text>;
}

function Paper({ text }: { text: string }) {
  const styles = useStyles();
  return (
    <GlassCard style={styles.paper}>
      {pieces(text).map((p, i) => {
        if (p.kind === 'points') return <View key={i} style={styles.points}>{p.items.map((x, n) => <View key={n} style={styles.point}><View style={styles.dot} /><Strong text={x} style={styles.pointText} /></View>)}</View>;
        // Two columns do not fit a phone, so a row reads as its condition and, under it, what follows from it.
        if (p.kind === 'table') return <View key={i} style={styles.points}>{p.rows.slice(1).map((r, n) => <View key={n} style={styles.row}><Text style={styles.strong}>{r[0]}</Text><Strong text={r.slice(1).join(' ')} style={styles.line} /></View>)}</View>;
        if (p.kind === 'title') return <Text key={i} style={styles.title} accessibilityRole="header">{p.text}</Text>;
        if (p.kind === 'part') return <Text key={i} style={styles.part} accessibilityRole="header">{p.text}</Text>;
        if (p.kind === 'clause') return <Text key={i} style={styles.clause} accessibilityRole="header">{p.text}</Text>;
        return <Strong key={i} text={p.text} style={styles.line} />;
      })}
    </GlassCard>
  );
}

function Tick({ on, round, label, onPress }: { on: boolean; round?: boolean; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole={round ? 'radio' : 'checkbox'} accessibilityState={{ checked: on }} accessibilityLabel={label} style={styles.tick}>
      <Ionicons name={round ? (on ? 'radio-button-on' : 'radio-button-off') : on ? 'checkbox' : 'square-outline'} size={24} color={on ? colors.primaryLight : colors.textMuted} />
      <Text style={styles.tickText}>{label}</Text>
    </Pressable>
  );
}

const Note = ({ children, tone }: { children: ReactNode; tone: 'good' | 'wait' | 'bad' }) => {
  const styles = useStyles();
  return <View accessibilityLiveRegion="polite" style={[styles.note, tone === 'good' ? styles.good : tone === 'bad' ? styles.bad : styles.wait]}><Text style={styles.noteText}>{children}</Text></View>;
};

export function ContractView({ deal: d, onChange, onReload, onPay, onEvent }: { deal: Deal; onChange: (d: Deal) => void; onReload: () => void; onPay: () => void; onEvent: () => void }) {
  const styles = useStyles();
  const w = useDealWords();
  const hand = useHand();
  const language = useLanguage((s) => s.language);
  const [lang, setLang] = useState<Lang>(LANGS.some((l) => l.value === language) ? (language as Lang) : 'en');
  const [saving, setSaving] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  const say = d.status === 'VOID' ? w.void : d.status === 'SIGNED' ? w.doneAll : d.canSign ? null : d.party === 'CLIENT' ? w.doneByClient : w.doneByPhoto;
  const when = (s: string) => new Date(s).toLocaleString(language, { dateStyle: 'long', timeStyle: 'short' });

  const save = async () => {
    setSaving(true);
    setBad(null);
    try { await sharePdf(d, lang); } catch { setBad(w.saveBad); } finally { setSaving(false); }
  };

  return (
    <View style={styles.all}>
      <View>
        <Text style={styles.head} accessibilityRole="header">{d.eventTitle}</Text>
        <Text style={styles.muted}>{w.number(d.number)}</Text>
      </View>
      {say ? <Note tone={d.status === 'SIGNED' ? 'good' : 'wait'}>{say}</Note> : null}
      {d.status === 'SIGNED' && d.party === 'CLIENT' ? <Button title={w.pay} raised onPress={onPay} /> : null}
      {d.status === 'VOID' ? <Button title={w.event} variant="outline" onPress={onEvent} /> : null}

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">{w.short}</Text>
        {w.points.map((p) => <View key={p} style={styles.point}><View style={styles.dot} /><Text style={styles.pointText}>{p}</Text></View>)}
        <Text style={styles.muted}>{w.shortLine}</Text>
      </GlassCard>

      <Segmented value={lang} options={LANGS} onChange={setLang} />
      <Paper text={d.text[lang]} />

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">{plain(w.hands)}</Text>
        {(['CLIENT', 'PHOTOGRAPHER'] as Party[]).map((p) => {
          const h = d.signatures.find((s) => s.party === p);
          return (
            <View key={p} style={styles.sign}>
              <View style={[styles.signLine, h && styles.signed]}><Text style={[styles.hand, hand && styles.handFont]} importantForAccessibility="no" accessibilityElementsHidden>{h?.name ?? ''}</Text></View>
              <Text style={styles.signName}>{h ? h.name : w.notYet}</Text>
              <Text style={styles.muted}>{p === 'CLIENT' ? w.client : w.photographer}{p === d.party ? `, ${w.you}` : ''}{h ? `. ${w.signedOn(when(h.signedAt))}` : ''}</Text>
            </View>
          );
        })}
      </GlassCard>

      {d.canSign ? <Signing deal={d} lang={lang} onSigned={onChange} onReload={onReload} /> : null}
      {d.party === 'CLIENT' && d.status !== 'VOID' && typeof d.portfolioOk === 'boolean' ? <Showing deal={d} onChange={onChange} /> : null}
      {bad ? <Note tone="bad">{bad}</Note> : null}
      <Button title={saving ? w.saving : w.save} variant="outline" loading={saving} onPress={() => void save()} />
    </View>
  );
}

function Signing({ deal, lang, onSigned, onReload }: { deal: Deal; lang: Lang; onSigned: (d: Deal) => void; onReload: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const w = useDealWords();
  const hand = useHand();
  const client = deal.party === 'CLIENT';
  const [name, setName] = useState('');
  const [ticks, setTicks] = useState([false, false, false]);
  const [show, setShow] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<{ say: string; unsure?: boolean } | null>(null);
  const change = (f: () => void) => { if (bad && !bad.unsure) setBad(null); f(); };

  const go = async () => {
    if (busy) return;
    const miss = !isFullName(name) ? w.needName : ticks.includes(false) ? w.needTicks : client && show === null ? w.needShow : null;
    if (miss) { setBad({ say: miss }); return; }
    setBusy(true);
    setBad(null);
    try {
      onSigned(await signDeal(deal, name.trim(), lang, client ? show : null));
    } catch (e) {
      setBad(isUnsure(e) ? { say: w.unsure, unsure: true } : { say: (e as ApiError).message || w.bad });
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">{plain(w.sign)}</Text>
      <View style={[styles.signLine, styles.pad]}><Text style={[styles.hand, hand && styles.handFont]} importantForAccessibility="no" accessibilityElementsHidden>{name}</Text></View>
      <Text style={styles.label}>{w.name}</Text>
      <TextInput value={name} onChangeText={(v) => change(() => setName(v))} accessibilityLabel={w.name} accessibilityHint={w.hint} autoComplete="name" autoCapitalize="words" autoCorrect={false} maxLength={160} style={styles.input} placeholderTextColor={colors.textMuted} />
      <Text style={styles.muted}>{w.hint}</Text>
      {[w.read, w.adult, w.electronic].map((x, i) => <Tick key={x} on={ticks[i]} label={x} onPress={() => change(() => setTicks(ticks.map((t, n) => (n === i ? !t : t))))} />)}
      {client ? (
        <View style={styles.show}>
          <Text style={styles.label}>{w.show}</Text>
          <Tick round on={show === true} label={w.yes} onPress={() => change(() => setShow(true))} />
          <Tick round on={show === false} label={w.no} onPress={() => change(() => setShow(false))} />
          <Text style={styles.muted}>{w.showLine}</Text>
        </View>
      ) : null}
      <Text style={styles.label}>{client ? w.nextClient : w.nextPhoto}</Text>
      {bad ? <Note tone="bad">{bad.say}</Note> : null}
      {bad?.unsure ? <Button title={w.again} variant="outline" onPress={onReload} /> : <Button title={busy ? w.going : w.go} raised loading={busy} onPress={() => void go()} />}
    </GlassCard>
  );
}

/** The answer about the portfolio can be changed for as long as the contract is there. */
function Showing({ deal, onChange }: { deal: Deal; onChange: (d: Deal) => void }) {
  const styles = useStyles();
  const w = useDealWords();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const set = async (ok: boolean) => {
    if (busy || ok === deal.portfolioOk) return;
    setBusy(true);
    setSaid(null);
    try { onChange(await setPortfolio(deal, ok)); setSaid(ok ? w.showOn : w.showOff); } catch { setSaid(w.showBad); } finally { setBusy(false); }
  };
  return (
    <GlassCard style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">{w.portfolio}</Text>
      <Text style={styles.line}>{w.show}</Text>
      <Tick round on={deal.portfolioOk === true} label={w.yes} onPress={() => void set(true)} />
      <Tick round on={deal.portfolioOk === false} label={w.no} onPress={() => void set(false)} />
      {said ? <Text style={styles.muted} accessibilityLiveRegion="polite">{said}</Text> : null}
    </GlassCard>
  );
}

const useStyles = makeStyles((c) => ({
  all: { gap: spacing.md },
  head: { fontFamily: fonts.display, fontSize: fontSize.xl, color: c.text },
  muted: { fontFamily: fonts.regular, fontSize: fontSize.sm, lineHeight: 19, color: c.textMuted },
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.lg },
  cardTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: c.text },
  paper: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.sm },
  title: { fontFamily: fonts.display, fontSize: fontSize.lg, color: c.text },
  part: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: c.primaryLight, marginTop: spacing.lg },
  clause: { fontFamily: fonts.bold, fontSize: fontSize.md, color: c.text, marginTop: spacing.md },
  line: { fontFamily: fonts.regular, fontSize: fontSize.md, lineHeight: 22, color: c.text },
  strong: { fontFamily: fonts.semibold, fontSize: fontSize.md, lineHeight: 22, color: c.text },
  points: { gap: spacing.sm },
  point: { flexDirection: 'row', gap: spacing.sm },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8, backgroundColor: c.primaryLight },
  pointText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.md, lineHeight: 22, color: c.text },
  row: { padding: spacing.sm, borderRadius: radii.sm, borderWidth: 1, borderColor: c.border },
  sign: { gap: 2, marginTop: spacing.xs },
  signLine: { minHeight: 52, justifyContent: 'flex-end', borderBottomWidth: 2, borderBottomColor: c.border },
  signed: { borderBottomColor: c.success },
  pad: { borderBottomColor: c.text },
  hand: { fontFamily: fonts.medium, fontSize: 24, color: c.text },
  handFont: { fontFamily: 'AlexBrush', fontSize: 36, lineHeight: 46 },
  signName: { fontFamily: fonts.semibold, fontSize: fontSize.md, color: c.text },
  label: { fontFamily: fonts.semibold, fontSize: fontSize.md, lineHeight: 21, color: c.text },
  input: { minHeight: 48, paddingHorizontal: spacing.md, borderRadius: radii.md, position: 'relative', zIndex: 1, ...glassField(c), fontFamily: fonts.regular, fontSize: 16, color: c.text },
  tick: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, minHeight: 44, paddingVertical: 8 },
  tickText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.md, lineHeight: 22, color: c.text },
  show: { paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: c.border },
  note: { padding: spacing.md, borderRadius: radii.md, borderWidth: 1 },
  good: { borderColor: c.success },
  wait: { borderColor: c.warning },
  bad: { borderColor: c.error },
  noteText: { fontFamily: fonts.semibold, fontSize: fontSize.md, lineHeight: 21, color: c.text },
}));
