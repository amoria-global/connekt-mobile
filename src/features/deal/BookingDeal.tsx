/**
 * On the page of an event: where its contract stands, cancelling the booking, and saying that something went wrong. Nothing at all where the
 * server does not know these yet, or where they are switched off.
 */
import { useCallback, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { glassField } from '@/components/ui/GlassModal';
import { Sheet } from '@/components/ui/Sheet';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, radii, spacing, useTheme } from '@/theme';
import type { ApiError } from '@/types';
import { answerCase, cancelBooking, casesOrNothing, complain, dealOrNothing, isUnsure, withdrawCase } from './api';
import { useCaseWords } from './caseWords';
import { isDeal, plain, type Case, type CaseLook, type Deal, type NoDeal, type Offer } from './model';
import { useDealWords } from './words';

const sumOf = (n: number, code: string | null) => `${code ?? ''} ${n.toLocaleString('en', { maximumFractionDigits: 2 })}`.trim();

export function BookingDeal({ eventId, active, onChanged }: { eventId: string; /** A booking that waits for an answer or was accepted. */ active: boolean; onChanged: () => void }) {
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const w = useDealWords();
  const cw = useCaseWords();
  const [deal, setDeal] = useState<Deal | NoDeal | null>(null);
  const [look, setLook] = useState<CaseLook | null>(null);
  const [open, setOpen] = useState<'cancel' | 'complain' | null>(null);

  const load = useCallback(() => {
    let on = true;
    void casesOrNothing(eventId).then((x) => { if (on) setLook(x); });
    if (active) void dealOrNothing(eventId).then((x) => { if (on) setDeal(x); });
    return () => { on = false; };
  }, [eventId, active]);
  // Asked again whenever somebody comes back to the page, for example from signing.
  useFocusEffect(load);
  const changed = (x?: CaseLook) => { if (x) setLook(x); setOpen(null); load(); onChanged(); };

  const one = look?.on ? look.cases.find((c) => c.status !== 'WITHDRAWN') : undefined;
  const mine = isDeal(deal) && deal.canSign;
  const done = isDeal(deal) && deal.status === 'SIGNED';
  const canCancel = !!look?.on && look.cancel.possible;
  const canComplain = !!look?.on && look.canComplain;

  return (
    <>
      {one ? <One c={one} party={look!.party} onChanged={changed} /> : null}
      {active && deal && deal.status !== 'NONE' ? (
        <GlassCard style={styles.card}>
          <View style={styles.head}><Ionicons name={done ? 'checkmark-circle' : 'create-outline'} size={20} color={done ? colors.success : colors.warning} /><Text style={styles.title} accessibilityRole="header">{plain(w.note)}</Text></View>
          <Text style={styles.line}>{!isDeal(deal) ? w.noteWait : done ? w.noteDone : mine ? `${w.noteMine}${deal.required ? ` ${w.noteOpen}` : ''}` : w.noteOther}</Text>
          {isDeal(deal) ? <Button title={mine ? w.openSign : w.open} variant={mine ? 'primary' : 'outline'} raised={mine && !one?.canAnswer} onPress={() => router.push(`/contract/${eventId}` as never)} /> : null}
        </GlassCard>
      ) : null}
      {canCancel || canComplain ? (
        <View style={styles.links}>
          {canComplain ? <Pressable accessibilityRole="button" onPress={() => setOpen('complain')} hitSlop={8} style={styles.link}><Ionicons name="chatbox-ellipses-outline" size={18} color={colors.primaryLight} /><Text style={styles.linkText}>{cw.complain}</Text></Pressable> : null}
          {canCancel ? <Pressable accessibilityRole="button" onPress={() => setOpen('cancel')} hitSlop={8} style={styles.link}><Ionicons name="close-circle-outline" size={18} color={colors.error} /><Text style={[styles.linkText, styles.red]}>{cw.cancel}</Text></Pressable> : null}
        </View>
      ) : null}
      {open === 'cancel' && look ? <Cancel o={look.cancel} party={look.party} eventId={eventId} onClose={() => setOpen(null)} onDone={changed} /> : null}
      {open === 'complain' ? <Complain eventId={eventId} onClose={() => setOpen(null)} onDone={changed} /> : null}
    </>
  );
}

function useSending(onDone: (x: CaseLook) => void) {
  const w = useCaseWords();
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  const go = async (work: () => Promise<CaseLook>) => {
    if (busy) return;
    setBusy(true);
    setBad(null);
    try { onDone(await work()); } catch (e) { setBad(isUnsure(e) ? w.unsure : (e as ApiError).message || w.bad); } finally { setBusy(false); }
  };
  return { busy, bad, setBad, go };
}

function Pick({ of, value, onPick }: { of: Record<string, string>; value: string; onPick: (k: string) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.picks} accessibilityRole="radiogroup">
      {Object.entries(of).map(([k, t]) => (
        <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: value === k }} onPress={() => onPick(k)} hitSlop={{ top: 6, bottom: 6 }} style={[styles.pick, value === k && styles.picked]}>
          <Text style={[styles.pickText, value === k && styles.pickedText]}>{t}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Cancel({ o, party, eventId, onClose, onDone }: { o: Offer; party: string; eventId: string; onClose: () => void; onDone: (x: CaseLook) => void }) {
  const styles = useStyles();
  const w = useCaseWords();
  const s = useSending(onDone);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const sum = sumOf(o.back, o.currency);
  const line = o.paid <= 0 ? w.free : party === 'PHOTOGRAPHER' ? w.photographer(sum) : o.percent >= 100 ? w.all(sum) : o.percent > 0 ? w.half(sum) : w.nothing;
  return (
    <Sheet title={plain(w.title)} onClose={onClose} busy={s.busy} footer={<View style={styles.foot}><Button title={w.keep} variant="outline" disabled={s.busy} onPress={onClose} /><Button title={s.busy ? w.busy : w.yes} variant="danger" loading={s.busy} onPress={() => void s.go(() => cancelBooking(eventId, reason || 'OTHER', note, o.percent))} /></View>}>
      <View style={styles.body}>
        <Text style={styles.strong}>{line}</Text>
        <Text style={styles.line}>{w.after}</Text>
        <Text style={styles.label}>{w.why}</Text>
        <Pick of={w.reasons} value={reason} onPick={setReason} />
        <Text style={styles.label}>{w.say}</Text>
        <TextInput value={note} onChangeText={setNote} accessibilityLabel={w.say} multiline maxLength={2000} style={styles.input} />
        {s.bad ? <Text style={styles.wrong} accessibilityLiveRegion="assertive">{s.bad}</Text> : null}
      </View>
    </Sheet>
  );
}

function Complain({ eventId, onClose, onDone }: { eventId: string; onClose: () => void; onDone: (x: CaseLook) => void }) {
  const styles = useStyles();
  const w = useCaseWords();
  const s = useSending(onDone);
  const [reason, setReason] = useState('OTHER');
  const [note, setNote] = useState('');
  return (
    <Sheet title={plain(w.wrong)} onClose={onClose} busy={s.busy} footer={<Button title={s.busy ? w.busy : w.send} raised loading={s.busy} onPress={() => (note.trim().length < 20 ? s.setBad(w.short) : void s.go(() => complain(eventId, reason, note)))} />}>
      <View style={styles.body}>
        <Text style={styles.line}>{w.wrongLine}</Text>
        <Text style={styles.label}>{w.what}</Text>
        <Pick of={w.about} value={reason} onPick={setReason} />
        <Text style={styles.label}>{w.tell}</Text>
        <TextInput value={note} onChangeText={(v) => { setNote(v); s.setBad(null); }} accessibilityLabel={w.tell} accessibilityHint={w.tellHint} multiline maxLength={2000} style={[styles.input, styles.tall]} />
        <Text style={styles.muted}>{w.tellHint}</Text>
        {s.bad ? <Text style={styles.wrong} accessibilityLiveRegion="assertive">{s.bad}</Text> : null}
      </View>
    </Sheet>
  );
}

function One({ c, party, onChanged }: { c: Case; party: string; onChanged: (x: CaseLook) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const w = useCaseWords();
  const language = useLanguage((s) => s.language);
  const s = useSending(onChanged);
  const [text, setText] = useState('');
  const mine = c.openedBy === party;
  const day = c.answerDue ? new Date(c.answerDue).toLocaleDateString(language, { day: 'numeric', month: 'long' }) : '';
  const line = c.status === 'DECIDED' ? `${w.back(c.percent ?? 0)} ${w.coming}` : c.status === 'CLOSED' ? `${w.back(c.percent ?? 0)} ${w.settled}` : c.canAnswer ? w.yourTurn(day) : c.answer ? w.answered : w.waits(day);
  const said = (head: string, words: string) => <View style={styles.quote}><Text style={styles.muted}>{head}</Text><Text style={styles.line}>{words}</Text></View>;
  return (
    <GlassCard style={styles.card}>
      <View style={styles.head}><Ionicons name={c.status === 'CLOSED' ? 'checkmark-circle' : 'time-outline'} size={20} color={c.status === 'CLOSED' ? colors.success : colors.warning} /><Text style={styles.title} accessibilityRole="header">{plain(w.case[c.kind])}</Text></View>
      <Text style={styles.line}>{line}</Text>
      <Text style={styles.muted}>{w.number(c.number)}</Text>
      {c.kind === 'COMPLAINT' && c.note ? said(mine ? w.youSay : w.theySay, c.note) : null}
      {c.answer ? said(mine ? w.theySay : w.youSay, c.answer) : null}
      {c.decision ? said(w.decision, c.decision) : null}
      {c.canAnswer ? (
        <>
          <Text style={styles.label}>{w.answer}</Text>
          <TextInput value={text} onChangeText={(v) => { setText(v); s.setBad(null); }} accessibilityLabel={w.answer} multiline maxLength={2000} style={styles.input} />
          <Button title={s.busy ? w.busy : w.send} raised loading={s.busy} onPress={() => (text.trim().length < 5 ? s.setBad(w.short) : void s.go(() => answerCase(c.id, text)))} />
        </>
      ) : null}
      {c.canWithdraw ? <Button title={w.withdraw} variant="ghost" disabled={s.busy} onPress={() => void s.go(() => withdrawCase(c.id))} /> : null}
      {s.bad ? <Text style={styles.wrong} accessibilityLiveRegion="assertive">{s.bad}</Text> : null}
    </GlassCard>
  );
}

const useStyles = makeStyles((c) => ({
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.lg, marginBottom: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: fontSize.md, color: c.text },
  line: { fontFamily: fonts.regular, fontSize: fontSize.md, lineHeight: 21, color: c.text },
  strong: { fontFamily: fonts.semibold, fontSize: fontSize.md, lineHeight: 22, color: c.text },
  muted: { fontFamily: fonts.regular, fontSize: fontSize.sm, lineHeight: 18, color: c.textMuted },
  label: { fontFamily: fonts.semibold, fontSize: fontSize.md, color: c.text, marginTop: spacing.xs },
  links: { gap: spacing.xs, marginBottom: spacing.md },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  linkText: { fontFamily: fonts.semibold, fontSize: fontSize.md, color: c.primaryLight },
  red: { color: c.error },
  body: { gap: spacing.sm, paddingBottom: spacing.md },
  foot: { gap: spacing.sm },
  picks: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pick: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radii.full, borderWidth: 1, borderColor: c.border },
  picked: { borderColor: c.primaryLight, backgroundColor: c.surfaceMuted },
  pickText: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: c.text },
  pickedText: { fontFamily: fonts.semibold },
  input: { minHeight: 64, padding: spacing.md, textAlignVertical: 'top', borderRadius: radii.md, position: 'relative', zIndex: 1, ...glassField(c), fontFamily: fonts.regular, fontSize: 16, color: c.text },
  tall: { minHeight: 120 },
  quote: { paddingLeft: spacing.md, borderLeftWidth: 3, borderLeftColor: c.border },
  wrong: { fontFamily: fonts.semibold, fontSize: fontSize.md, lineHeight: 21, color: c.error },
}));
