/** Taking money out, drawn as the slip a bank would give you, and the accounts it can go to. Every sum, gate and request is decided in withdraw.tsx and payment-accounts.tsx. */
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { MoneyInput } from '@/components/ui/MoneyInput';
import { OtpInput } from '@/components/ui/OtpInput';
import { maskAccountNumber, type PaymentAccount } from '@/features/paymentAccounts/model';
import type { WaitingTicket } from '@/features/withdrawals/model';
import { useSharedT } from '@/i18n/sharedStrings';
import { named, useDay } from '../home/parts';
import { Btn, Choice, feel, Field, FIXED, Missing, Nothing, Pen, Shape, T, useLook, type Icon } from '../kit';
import { Dots, Page } from '../page';
import { Card } from '../things';
import { useWithdrawWords } from '../words/withdraw';

type Row = { key: string; name: string; line: string; icon?: Icon; off?: boolean };
/** One of a few. The ring says which. */
export function Pick({ label, list, value, onPick }: { label: string; list: Row[]; value: string | null; onPick: (k: string) => void }) {
  const l = useLook();
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 10 }}>{list.map((r) => { const on = value === r.key; return (
    <Pressable key={r.key} disabled={r.off} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !!r.off }} accessibilityLabel={`${r.name}, ${r.line}`} onPress={() => { feel(); onPick(r.key); }} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 14, backgroundColor: l.card, borderWidth: on ? 2 : 1, borderColor: on ? l.pink : l.edge, opacity: r.off ? 0.55 : 1 }}>
      {r.icon && <Ionicons name={r.icon} size={24} color={on ? l.pinkInk : l.navy} />}<View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{r.name}</T><T c={l.soft}>{r.line}</T></View><Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? l.pinkInk : l.mute} />
    </Pressable>); })}</View>;
}

export type OutView = {
  step: 'form' | 'verify' | 'done' | 'failed'; loading: boolean; lost?: string; again: () => void; have: string; waiting: (WaitingTicket & { sum: string })[];
  sources: { key: string; label: string; sum: string }[]; source: string | null; setSource: (k: string) => void; amount: string; setAmount: (v: string) => void; code: string; setCode: (c: string) => void; codes: string[]; wrong?: string; half?: string; all?: string;
  accounts: PaymentAccount[]; account: string | null; setAccount: (id: string) => void; toAccounts: () => void; gifts: { value: number; shown: string }[]; gift: number | 'own' | null; setGift: (g: number | 'own' | null) => void; own: string; setOwn: (v: string) => void; bad?: string; busy: boolean; go: () => void;
  slip: { amount: string; fee?: string; gift?: string; get?: string; tooMuch: boolean }; sentTo?: string; otp: string; setOtp: (v: string) => void; codeBad?: string; left?: number; verify: () => void; resend: () => void; resendIn: number; back: () => void; why: 'kyc' | 'two' | 'other'; whyLine?: string; leave: () => void; toKyc: () => void; toTwo: () => void;
};

export default function Withdraw({ s }: { s: OutView }) {
  const w = useWithdrawWords(), l = useLook(), { tr } = useSharedT(), day = useDay(), [love, setLove] = useState(false), failed = s.step === 'failed', need = failed && s.why !== 'other';
  const title = s.step === 'form' ? w.title : s.step === 'verify' ? w.code : s.step === 'done' ? w.done : s.why === 'kyc' ? w.kyc : s.why === 'two' ? w.two : w.no;
  const line = (k: string, v: string, big = false) => <View key={k} accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingVertical: big ? 12 : 7, borderTopWidth: big ? 2 : 0, borderStyle: 'dashed', borderColor: FIXED.hole }}><T b={big} c={big ? FIXED.paperInk : FIXED.paperSoft} style={{ flex: 1 }}>{k}</T><T b c={FIXED.paperInk} style={{ fontSize: big ? 24 : 18, lineHeight: big ? 30 : 24, fontVariant: ['tabular-nums'] }}>{v}</T></View>;
  const foot = s.step === 'form' ? (s.loading || s.lost ? undefined : <View style={{ gap: 8 }}>{!!s.bad && <T accessibilityRole="alert" c={l.red}>{tr(s.bad)}</T>}<Btn title={s.busy ? w.wait : w.goOn} wide busy={s.busy} onPress={s.go} /></View>)
    : s.step === 'verify' ? <View style={{ flexDirection: 'row', gap: 10 }}><Btn title={w.back} tone="line" onPress={s.busy ? undefined : s.back} /><Btn title={s.busy ? w.checking : w.confirm} busy={s.busy} style={{ flex: 1 }} onPress={s.verify} /></View>
    : s.step === 'done' ? <Btn title={w.ok} wide onPress={s.leave} /> : <View style={{ gap: 10 }}><Btn title={s.why === 'kyc' ? w.kycGo : s.why === 'two' ? w.twoGo : w.again} wide onPress={s.why === 'kyc' ? s.toKyc : s.why === 'two' ? s.toTwo : s.back} /><Btn title={need ? w.later : w.close} tone="line" wide onPress={s.leave} /></View>;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 96 : 0}>
      <Stack.Screen options={{ title: '' }} />
      <Page key={s.step} foot={foot} onRefresh={s.step === 'form' ? s.again : undefined}>
        <View style={{ gap: 6, paddingTop: 8 }}><Pen text={title} />{s.step === 'form' && <T c={l.soft}>{w.line}</T>}{s.step === 'verify' && <T>{w.codeLine(s.sentTo || w.mail)}</T>}</View>
        {s.step === 'done' ? <T style={{ paddingTop: 16, fontSize: 18, lineHeight: 26 }}>{w.doneLine}</T>
          : failed ? <T accessibilityRole="alert" style={{ paddingTop: 16, fontSize: 18, lineHeight: 26 }}>{s.why === 'kyc' ? w.kycLine : s.why === 'two' ? w.twoLine : tr(s.whyLine ?? '')}</T>
          : s.step === 'verify' ? <View style={{ paddingTop: 20, gap: 20 }}>
              <View style={{ backgroundColor: FIXED.paper, borderRadius: 4, paddingHorizontal: 20, paddingVertical: 14, boxShadow: '0 14px 30px -14px rgba(0,0,0,0.6)' }}><T b c={FIXED.paperInk} style={{ fontSize: 19, paddingBottom: 6 }}>{w.slip}</T>{line(w.amount.replace(/[?¿]/g, '').trim(), s.slip.amount)}{s.slip.fee && line(w.fee, `− ${s.slip.fee}`)}{s.slip.gift && line(w.gift, `− ${s.slip.gift}`)}{s.slip.get && line(w.get, s.slip.get, true)}</View>
              {s.slip.tooMuch && <T accessibilityRole="alert" c={l.red}>{tr('Your donation must be less than what you receive. Go back and lower it.')}</T>}
              <OtpInput label={w.code.replace(/[{}]/g, '')} value={s.otp} onChange={s.setOtp} editable={!s.busy} />
              {!!s.codeBad && <T accessibilityRole="alert" c={l.red}>{[tr(s.codeBad), s.left != null && w.left(s.left)].filter(Boolean).join(' ')}</T>}
              {s.resendIn > 0 ? <T c={l.soft}>{w.resendIn(`${s.resendIn} s`)}</T> : <Btn title={w.resend} tone="text" small onPress={s.resend} />}
            </View>
          : s.loading ? <View style={{ gap: 16, paddingTop: 22 }}><Shape h={120} /><Shape h={60} /><Shape h={60} /></View>
          : s.lost ? <Missing say={w.lost} again={w.again} onAgain={s.again} />
          : <View style={{ paddingTop: 20, gap: 28 }}>
              <Card><T c={FIXED.onDark}>{w.have}</T><T b c={FIXED.white} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 38, lineHeight: 45 }}>{s.have}</T></Card>
              {s.waiting.length > 0 && <View style={{ gap: 8 }}><T k="h3">{w.late}</T>{s.waiting.map((x) => <View key={x.id} style={{ flexDirection: 'row', gap: 14 }}><View style={{ flex: 1 }}><T b>{named(x.event)}</T><T c={l.soft}>{x.cancelled ? w.off : x.from ? w.fromDay(day(x.from)) : ''}</T></View><T b>{x.sum}</T></View>)}</View>}
              {s.sources.length > 1 && <View style={{ gap: 10 }}><T k="h3">{w.from}</T><Pick label={w.from} value={s.source} onPick={s.setSource} list={s.sources.map((x) => ({ key: x.key, name: tr(x.label), line: x.sum }))} /></View>}
              <View style={{ gap: 10 }}><MoneyInput label={w.amount} value={s.amount} onChangeText={s.setAmount} currencyId={s.code} onCurrencyChange={s.setCode} currencies={s.codes.map((c) => ({ id: c, code: c, name: c }))} placeholder="0" showLimits={false} showQuickPick={false} keepAmountOnCurrencyChange={false} error={s.wrong ? tr(s.wrong) : undefined} testID="withdraw-amount" />
                {s.all && <View style={{ flexDirection: 'row', gap: 10 }}><Btn title={w.half} tone="line" small onPress={() => s.setAmount(s.half ?? '')} /><Btn title={w.all} tone="line" small onPress={() => s.setAmount(s.all ?? '')} /></View>}</View>
              <View style={{ gap: 10 }}><T k="h3">{w.to}</T>{s.accounts.length ? <Pick label={w.to} value={s.account} onPick={s.setAccount} list={s.accounts.map((a) => ({ key: a.id, name: a.label, line: [maskAccountNumber(a.accountNumber), a.accountName].filter(Boolean).join(', '), icon: a.kind === 'bank' ? 'business-outline' : 'phone-portrait-outline' }))} /> : <T>{w.noTo}</T>}<Btn title={s.accounts.length ? w.other : w.add} tone={s.accounts.length ? 'text' : 'navy'} small onPress={s.toAccounts} /></View>
              <View style={{ gap: 12 }}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: love }} onPress={() => { feel(); setLove(!love); if (love) s.setGift(null); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="heart-outline" size={22} color={l.pinkInk} /><T b style={{ flex: 1, fontSize: 18 }}>{w.love}</T><Ionicons name={love ? 'chevron-up' : 'chevron-down'} size={20} color={l.soft} /></Pressable>
                {love && <><T c={l.soft}>{w.loveLine}</T><Choice label={w.love} value={typeof s.gift === 'number' ? String(s.gift) : ''} onChange={(v) => s.setGift(s.gift === Number(v) ? null : Number(v))} options={s.gifts.map((g) => [String(g.value), g.shown])} /><Field label={w.own(s.code)} value={s.gift === 'own' ? s.own : ''} onChange={(v) => { if (v.trim()) { if (s.gift !== 'own') s.setGift('own'); s.setOwn(v); } else s.setGift(null); }} keyboardType="decimal-pad" /></>}
              </View>
              <T c={l.soft}>{w.next}</T>
            </View>}
      </Page>
    </KeyboardAvoidingView>
  );
}

/** Where the money goes: mobile money and banks. */
export function Accounts({ s }: { s: { list: PaymentAccount[]; loading: boolean; bad: boolean; again: () => Promise<unknown> | void; busy: string | null; add: () => void; first: (a: PaymentAccount) => void; drop: (a: PaymentAccount) => void; words: { title: string; line: string; main: string; makeMain: string; remove: string; none: string; noneLine: string } } }) {
  const w = useWithdrawWords(), l = useLook(), t = s.words;
  return (
    <Page onRefresh={s.again} foot={s.list.length ? <Btn title={w.add} wide icon="add" onPress={s.add} /> : undefined}>
      <Stack.Screen options={{ title: '' }} />
      {s.loading ? <View style={{ gap: 14, paddingTop: 14 }}><Shape h={40} /><Shape h={80} /><Shape h={80} /></View> : s.bad ? <Missing say={w.toLost} again={w.again} onAgain={() => void s.again()} /> : !s.list.length ? <Nothing title={t.none} line={t.noneLine}><Btn title={w.add} onPress={s.add} /></Nothing> : <>
        <View style={{ gap: 6, paddingTop: 8 }}><Pen text={t.title} /><T c={l.soft}>{t.line}</T></View>
        <View style={{ paddingTop: 18 }}>{s.list.map((a, i) => <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: l.rule, opacity: s.busy === a.id ? 0.5 : 1 }}>
          <Ionicons name={a.kind === 'bank' ? 'business-outline' : 'phone-portrait-outline'} size={26} color={l.navy} />
          <View accessible style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{a.label}</T><T c={l.soft}>{[maskAccountNumber(a.accountNumber), a.accountName && named(a.accountName)].filter(Boolean).join(', ')}</T>{a.isDefault && <T b c={l.good}>{t.main}</T>}</View>
          <Dots name={a.label} deeds={[!a.isDefault && { word: t.makeMain, icon: 'star-outline', off: !!s.busy, go: () => s.first(a) }, { word: t.remove, icon: 'trash-outline', bad: true, off: !!s.busy, go: () => s.drop(a) }]} />
        </View>)}</View></>}
    </Page>
  );
}
