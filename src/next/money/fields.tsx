/** Writing down money: the currency and the sum are one field. And prices that differ from place to place. The rules stay in the older files. */
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CurrencyFlag } from '@/features/currency/CurrencyFlag';
import type { PickerCurrency } from '@/features/money/moneyLogic';
import { displayAmount } from '@/features/money/moneyLogic';
import type { PaymentLimit } from '@/features/payments/paymentLimits';
import { OPEN_RULE_HINT, searchLocations, sortRules, type GeoLocation, type LocationRule, type RuleAction, type RuleDraft } from '@/features/geopricing/locationRules';
import { useSharedT } from '@/i18n/sharedStrings';
import { useLanguage } from '@/store/language';
import { Chip } from '../bridge';
import { Btn, F, feel, Field, Round, Sheet, T, useLook } from '../kit';

const W = {
  en: { min: (m: string) => `At least ${m}`, whole: 'whole numbers only', small: (m: string) => `That is too little. The smallest price is ${m}, mobile money does not carry less.`, bad: 'Write a price in numbers.', zero: 'Write a price above zero.', stale: 'The exchange rate is older than a day, so these figures may be a little off.', money: 'Currency', pick: 'Choose', list: 'Which currency?', find: 'Code, name or country', close: 'Close', none: 'No currency by that name.',
    places: 'Another price in some countries', same: 'Everybody pays the same.', some: (p: number, b: number) => [p && (p === 1 ? '1 place pays another price' : `${p} places pay another price`), b && (b === 1 ? '1 place cannot watch' : `${b} places cannot watch`)].filter(Boolean).join(', '), line: 'A country counts before its continent.', shut: 'Cannot watch', search: 'A country or a continent', country: 'Country', continent: 'Continent', wait: 'One moment', missing: 'The countries could not be loaded.', again: 'Try again', nothing: (q: string) => `No place is called “${q}”.`, other: 'Another place', priceIn: (p: string) => `Price in ${p}`, price: 'Another price', block: 'Nobody there can watch', blockLine: 'People there cannot watch, buy or give for this event. Whoever has paid already keeps what they paid for.', cancel: 'Leave it', add: 'Keep this', more: 'Add a place', drop: (p: string) => `Take ${p} away`, edit: (p: string) => `Change ${p}`, first: 'Choose a country or a continent first.', twice: (p: string) => `${p} is in the list already.`, sum: 'Write a price of 0 or more.', open: 'Keep or leave the place you began, then go on.' },
  fr: { min: (m: string) => `Au moins ${m}`, whole: 'sans centimes', small: (m: string) => `C’est trop peu. Le plus petit prix est ${m}, le mobile money ne passe pas en dessous.`, bad: 'Écrivez un prix en chiffres.', zero: 'Écrivez un prix au-dessus de zéro.', stale: 'Le taux de change date de plus d’un jour, ces chiffres peuvent être un peu décalés.', money: 'Monnaie', pick: 'Choisir', list: 'Quelle monnaie ?', find: 'Code, nom ou pays', close: 'Fermer', none: 'Aucune monnaie de ce nom.',
    places: 'Un autre prix dans certains pays', same: 'Tout le monde paie pareil.', some: (p: number, b: number) => [p && (p === 1 ? '1 lieu paie un autre prix' : `${p} lieux paient un autre prix`), b && (b === 1 ? '1 lieu ne peut pas regarder' : `${b} lieux ne peuvent pas regarder`)].filter(Boolean).join(', '), line: 'Un pays compte avant son continent.', shut: 'Ne peut pas regarder', search: 'Un pays ou un continent', country: 'Pays', continent: 'Continent', wait: 'Un instant', missing: 'Les pays n’ont pas pu être chargés.', again: 'Réessayer', nothing: (q: string) => `Aucun lieu ne s’appelle « ${q} ».`, other: 'Un autre lieu', priceIn: (p: string) => `Prix pour ${p}`, price: 'Un autre prix', block: 'Personne là-bas ne peut regarder', blockLine: 'Les gens de ce lieu ne peuvent ni regarder, ni acheter, ni offrir pour cet événement. Ceux qui ont déjà payé gardent ce qu’ils ont payé.', cancel: 'Laisser', add: 'Garder', more: 'Ajouter un lieu', drop: (p: string) => `Retirer ${p}`, edit: (p: string) => `Modifier ${p}`, first: 'Choisissez d’abord un pays ou un continent.', twice: (p: string) => `${p} est déjà dans la liste.`, sum: 'Écrivez un prix de 0 ou plus.', open: 'Gardez ou laissez le lieu commencé, puis continuez.' },
  es: { min: (m: string) => `Al menos ${m}`, whole: 'sin céntimos', small: (m: string) => `Es muy poco. El precio más bajo es ${m}, el dinero móvil no acepta menos.`, bad: 'Escribe un precio en números.', zero: 'Escribe un precio mayor que cero.', stale: 'El tipo de cambio tiene más de un día, estas cifras pueden variar un poco.', money: 'Moneda', pick: 'Elegir', list: '¿Qué moneda?', find: 'Código, nombre o país', close: 'Cerrar', none: 'Ninguna moneda con ese nombre.',
    places: 'Otro precio en algunos países', same: 'Todos pagan lo mismo.', some: (p: number, b: number) => [p && (p === 1 ? '1 lugar paga otro precio' : `${p} lugares pagan otro precio`), b && (b === 1 ? '1 lugar no puede ver' : `${b} lugares no pueden ver`)].filter(Boolean).join(', '), line: 'Un país cuenta antes que su continente.', shut: 'No puede ver', search: 'Un país o un continente', country: 'País', continent: 'Continente', wait: 'Un momento', missing: 'No se pudieron cargar los países.', again: 'Intentar otra vez', nothing: (q: string) => `Ningún lugar se llama “${q}”.`, other: 'Otro lugar', priceIn: (p: string) => `Precio en ${p}`, price: 'Otro precio', block: 'Nadie allí puede ver', blockLine: 'La gente de ese lugar no puede ver, comprar ni regalar en este evento. Quien ya pagó conserva lo que pagó.', cancel: 'Dejarlo', add: 'Guardar', more: 'Añadir un lugar', drop: (p: string) => `Quitar ${p}`, edit: (p: string) => `Cambiar ${p}`, first: 'Elige primero un país o un continente.', twice: (p: string) => `${p} ya está en la lista.`, sum: 'Escribe un precio de 0 o más.', open: 'Guarda o deja el lugar que empezaste y luego sigue.' },
};
const useW = () => W[useLanguage((s) => s.language)];

type FieldProps = { label: string; value: string; code?: string; onText: (t: string) => void; onPick: () => void; placeholder: string; disabled?: boolean; whole: boolean; /** What the rules say is wrong, in their own English. */ error: string | null; limit: PaymentLimit | null; approx: string | null; onFocus: () => void; testID?: string };
export function MoneyField({ label, value, code, onText, onPick, placeholder, disabled, whole, error, limit, approx, onFocus, testID }: FieldProps) {
  const w = useW(), l = useLook(), { tr } = useSharedT(), [on, setOn] = useState(false), least = limit ? `${limit.currency} ${displayAmount(limit.minimum)}` : '';
  const wrong = !error ? null : error.startsWith('The minimum price') ? w.small(least) : error === 'Enter a valid price.' ? w.bad : error === 'Enter a price above zero.' ? w.zero : tr(error);
  return (
    <View style={{ gap: 6 }} testID={testID}>
      {!!label && <T k="label">{label}</T>}
      <View style={{ minHeight: 58, borderRadius: 29, flexDirection: 'row', alignItems: 'center', backgroundColor: l.card, opacity: disabled ? 0.6 : 1, borderWidth: on || wrong ? 2 : 1.5, borderColor: wrong ? l.red : on ? l.navy : l.edge }}>
        <Pressable disabled={disabled} accessibilityRole="button" accessibilityLabel={`${w.money}, ${code ?? w.pick}`} onPress={() => { feel(); onPick(); }} testID={testID ? `${testID}-currency` : undefined} style={({ pressed }) => ({ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 18, paddingRight: 12, opacity: pressed ? 0.6 : 1 })}><CurrencyFlag code={code} width={22} /><T b style={{ fontSize: 18 }}>{code ?? w.pick}</T><Ionicons name="chevron-down" size={16} color={l.soft} /></Pressable>
        <View style={{ width: 1, height: 28, backgroundColor: l.edge }} />
        <TextInput value={displayAmount(value)} onChangeText={onText} editable={!disabled} placeholder={placeholder} placeholderTextColor={l.mute} keyboardType={whole ? 'number-pad' : 'decimal-pad'} onFocus={() => { setOn(true); onFocus(); }} onBlur={() => setOn(false)} accessibilityLabel={label} accessibilityHint={wrong ?? undefined} maxFontSizeMultiplier={1.6} testID={testID ? `${testID}-amount` : undefined} style={{ flex: 1, minWidth: 0, paddingHorizontal: 16, paddingVertical: 10, fontFamily: F.bold, fontSize: 25, color: l.ink, ...({ outlineStyle: 'none' } as object) }} />
      </View>
      {wrong ? <T k="fine" c={l.red} accessibilityRole="alert">{wrong}</T> : limit || approx ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}><T k="fine" testID={testID ? `${testID}-minimum` : undefined}>{limit ? w.min(least) + (limit.wholeNumbersOnly ? `, ${w.whole}` : '') : ''}</T>{!!approx && <T k="fine" b>{approx}</T>}</View> : null}
      {limit?.rateStale ? <T k="fine" c={l.wait}>{w.stale}</T> : null}
    </View>
  );
}

/** All the currencies the server allows here. What somebody uses stands first. */
export function CurrencySheet({ open, onClose, query, onQuery, first, all, selected, onPick }: { open: boolean; onClose: () => void; query: string; onQuery: (q: string) => void; first: PickerCurrency[]; all: PickerCurrency[]; selected: string; onPick: (c: PickerCurrency) => void }) {
  const w = useW();
  return <Sheet open={open} onClose={onClose} title={w.list} closeLabel={w.close} high={0.86} over>{open ? <Currencies query={query} onQuery={onQuery} first={first} all={all} selected={selected} onPick={onPick} /> : null}</Sheet>;
}
function Currencies({ query, onQuery, first, all, selected, onPick }: { query: string; onQuery: (q: string) => void; first: PickerCurrency[]; all: PickerCurrency[]; selected: string; onPick: (c: PickerCurrency) => void }) {
  const w = useW(), l = useLook(), front = query.trim() ? [] : first, list = [...front, ...all.filter((c) => !front.some((x) => x.id === c.id))];
  return (
    <PageList header={<Field label="" hint={w.find} icon="search" value={query} onChange={onQuery} autoCorrect={false} autoCapitalize="none" />} empty={w.none} count={list.length}>
      {list.map((c, i) => <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${c.name}, ${c.code}`} accessibilityState={{ selected: c.id === selected }} onPress={() => { feel(); onPick(c); }} style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: i ? (i === front.length ? 2 : 1) : 0, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}><CurrencyFlag code={c.code} width={28} /><T b style={{ fontSize: 18, minWidth: 48 }}>{c.code}</T><T c={l.soft} style={{ flex: 1 }}>{c.name}</T>{c.id === selected && <Ionicons name="checkmark" size={22} color={l.pinkInk} />}</Pressable>)}
    </PageList>
  );
}
function PageList({ header, empty, count, children }: { header: React.ReactNode; empty: string; count: number; children: React.ReactNode }) {
  const l = useLook();
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}><View style={{ paddingBottom: 10 }}>{header}</View>{count ? children : <T c={l.soft}>{empty}</T>}</ScrollView>;
}

type PlacesProps = {
  expanded: boolean; onToggle: () => void; rules: LocationRule[]; draft: RuleDraft | null; setDraft: (d: RuleDraft) => void; locations: GeoLocation[]; status: 'loading' | 'ready' | 'error'; onRetry: () => void; message?: string | null; ruleErrors?: Record<number, string>; allowBlock: boolean; problem: string | null;
  openNew: () => void; cancel: () => void; add: () => void; edit: (r: LocationRule) => void; remove: (r: LocationRule) => void; /** The price of the place that is being added. */ money: (label: string) => React.ReactNode; testID: string;
};
/** Another price, or nothing at all, for some places. */
export function PlacePrices(p: PlacesProps) {
  const w = useW(), l = useLook(), { tr } = useSharedT(), [q, setQ] = useState(''), shut = p.rules.filter((r) => r.action === 'BLOCK').length, d = p.draft;
  const found = useMemo(() => (d && !d.location ? searchLocations(p.locations, q, p.rules) : []), [d, p.locations, q, p.rules]), names = { COUNTRY: w.country, CONTINENT: w.continent } as Record<string, string>;
  const say = (x?: string | null) => (!x ? null : x === OPEN_RULE_HINT ? w.open : x.startsWith('Choose a country') ? w.first : x.includes('already has a rule') ? w.twice(d?.location?.name ?? '') : x.startsWith('Enter a price') ? w.sum : tr(x)), wrong = say(p.problem) ?? say(p.message);
  return (
    <View testID={p.testID} style={{ borderTopWidth: 1, borderColor: l.rule }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: p.expanded }} accessibilityLabel={w.places} testID={`${p.testID}-header`} onPress={() => { feel(); p.onToggle(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingVertical: 10, opacity: pressed ? 0.6 : 1 })}><View style={{ flex: 1 }}><T b style={{ fontSize: 18 }}>{w.places}</T><T c={l.soft} testID={`${p.testID}-summary`}>{p.rules.length ? w.some(p.rules.length - shut, shut) : w.same}</T></View><Ionicons name={p.expanded ? 'remove' : 'add'} size={26} color={l.navy} /></Pressable>
      {p.expanded && <View style={{ gap: 12, paddingBottom: 8 }}>
        {p.rules.length > 0 && <T k="fine">{w.line}</T>}
        {sortRules(p.rules).map((r) => { const e = p.ruleErrors?.[p.rules.indexOf(r)]; return (
          <View key={r.key} style={{ borderTopWidth: 1, borderColor: l.rule }}><View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable accessibilityRole="button" accessibilityLabel={w.edit(r.label)} onPress={() => { feel(); setQ(''); p.edit(r); }} style={{ flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T b>{r.label}</T><T k="fine">{names[r.scopeType] ?? ''}</T></View><T b c={r.action === 'BLOCK' ? l.red : l.ink}>{r.action === 'BLOCK' ? w.shut : `${r.currencyCode ?? ''} ${(r.price ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`.trim()}</T></Pressable>
            <Round icon="close" label={w.drop(r.label)} onPress={() => p.remove(r)} /></View>{!!e && <T k="fine" c={l.red}>{tr(e)}</T>}</View>); })}
        {d ? <View style={{ gap: 14, padding: 16, borderRadius: 16, backgroundColor: l.hollow }}>
          {d.location ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T b style={{ flex: 1, fontSize: 19 }}>{d.location.name}</T><Btn title={w.other} tone="text" small onPress={() => { setQ(''); p.setDraft({ ...d, location: null }); }} /></View>
            : <><Field label="" hint={w.search} icon="search" value={q} onChange={setQ} autoCorrect={false} />{p.status === 'loading' ? <ActivityIndicator accessibilityLabel={w.wait} color={l.navy} /> : p.status === 'error' ? <View style={{ gap: 8, alignItems: 'flex-start' }}><T>{w.missing}</T><Btn title={w.again} tone="text" small onPress={p.onRetry} /></View> : !found.length ? <T c={l.soft}>{w.nothing(q)}</T> : <View>{found.slice(0, 8).map((x, i) => <Pressable key={`${x.scopeType}:${x.code}`} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => { feel(); p.setDraft({ ...d, location: x }); }} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', borderTopWidth: i ? 1 : 0, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}><T b>{x.name}</T></Pressable>)}</View>}</>}
          {d.location && p.allowBlock && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{([['PRICE', w.price], ['BLOCK', w.block]] as [RuleAction, string][]).map(([k, s]) => <Chip key={k} label={s} selected={d.action === k} onPress={() => p.setDraft({ ...d, action: k })} />)}</View>}
          {d.location && (d.action === 'PRICE' || !p.allowBlock ? p.money(w.priceIn(d.location.name)) : <T c={l.soft}>{w.blockLine}</T>)}
          {!!wrong && <T k="fine" c={l.red} accessibilityRole="alert">{wrong}</T>}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}><Btn title={w.cancel} tone="text" small onPress={() => { setQ(''); p.cancel(); }} />{d.location && <Btn title={w.add} tone="navy" small onPress={p.add} />}</View>
        </View> : <><Btn title={w.more} icon="add" tone="line" small style={{ alignSelf: 'flex-start' }} onPress={() => { setQ(''); p.openNew(); }} />{!!wrong && <T k="fine" c={l.red}>{wrong}</T>}</>}
      </View>}
    </View>
  );
}
