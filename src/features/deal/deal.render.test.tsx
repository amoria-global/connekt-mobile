import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text, TextInput } from 'react-native';
import '@/test/autoUnmount';
import { BookingDeal } from './BookingDeal';
import { ContractView } from './ContractView';
import { contractEvent, isFullName, isShut, pieces, type CaseLook, type Deal } from './model';
import { CASE_WORDS } from './caseWords';
import { DEAL_WORDS } from './words';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const mockGet = jest.fn(), mockPost = jest.fn(), mockPut = jest.fn(), mockPush = jest.fn();
jest.mock('@/api/client', () => ({ api: { get: (...a: unknown[]) => mockGet(...a), post: (...a: unknown[]) => mockPost(...a), put: (...a: unknown[]) => mockPut(...a) } }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), useFocusEffect: (f: () => void) => jest.requireActual('react').useEffect(f, [f]) }));
jest.mock('@/hooks/useHand', () => ({ useHand: () => true }));
jest.mock('@/features/auth/role', () => ({ useRole: () => ({ isPhotographer: false }) }));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-file-system/legacy', () => ({}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/ui/Sheet', () => ({ Sheet: ({ title, children, footer }: { title: string; children: React.ReactNode; footer: React.ReactNode }) => { const { Text: T, View: V } = jest.requireActual('react-native'); return <V><T>{title}</T>{children}{footer}</V>; } }));

const deal = (more: Partial<Deal> = {}): Deal => ({ id: 'c1', number: 'CK-2027-001001', status: 'OPEN', required: true, party: 'CLIENT', eventId: 'e1', eventTitle: 'Wedding', sha256: 'abc', text: { en: '# Contract\n## 1. Who\nThe **Client**\n- one\n- two\n| When | Back |\n| Early | All |\n# Part A', fr: '# Contrat', es: '# Contrato' }, signatures: [], canSign: true, ...more });
const look = (more: Partial<CaseLook> = {}): CaseLook => ({ on: true, party: 'CLIENT', cancel: { possible: true, why: null, percent: 50, rule: '', paid: 300000, back: 150000, currency: 'RWF' }, canComplain: false, cases: [], ...more });
const ok = (data: unknown) => ({ action: 1, data });
let tree: TestRenderer.ReactTestRenderer;
const text = () => tree.root.findAllByType(Text).map((n: ReactTestInstance) => { const f = (c: unknown): string => (Array.isArray(c) ? c.map(f).join('') : typeof c === 'string' || typeof c === 'number' ? String(c) : ''); return f(n.props.children); }).join('\n');
const press = async (label: string) => { await act(async () => { const n = tree.root.findAll((x) => typeof x.props.onPress === 'function' && (x.props.title === label || x.props.accessibilityLabel === label || (x.props.accessibilityRole && x.findAllByType(Text).some((q) => q.props.children === label))))[0]; await n.props.onPress(); }); };
beforeEach(() => jest.clearAllMocks());

describe('signing', () => {
  const onChange = jest.fn();
  const show = async (d: Deal) => { await act(async () => { tree = TestRenderer.create(<ContractView deal={d} onChange={onChange} onReload={jest.fn()} onPay={jest.fn()} onEvent={jest.fn()} />); }); };
  const w = DEAL_WORDS.en;
  const fill = async () => { await act(async () => tree.root.findByType(TextInput).props.onChangeText('Aline Uwase')); for (const x of [w.read, w.adult, w.electronic, w.no]) await press(x); };

  it('sends nothing before the name, every point and the answer about the portfolio', async () => {
    await show(deal());
    await press(w.go); expect(text()).toContain(w.needName);
    await act(async () => tree.root.findByType(TextInput).props.onChangeText('Aline Uwase')); await press(w.go); expect(text()).toContain(w.needTicks);
    for (const x of [w.read, w.adult, w.electronic]) await press(x);
    await press(w.go); expect(text()).toContain(w.needShow);
    expect(mockPost).not.toHaveBeenCalled();
  });
  it('signs the very text that was shown', async () => {
    await show(deal()); await fill(); mockPost.mockResolvedValue(ok(deal({ canSign: false }))); await press(w.go);
    expect(mockPost).toHaveBeenCalledWith('/contracts/c1/sign', { name: 'Aline Uwase', language: 'en', sha256: 'abc', read: true, adult: true, electronic: true, portfolio: false });
    expect(onChange).toHaveBeenCalled();
  });
  it('never says that nothing was signed when the answer got lost, and does say why when the server refuses', async () => {
    await show(deal()); await fill(); mockPost.mockRejectedValueOnce({ status: 0, message: 'Network' }); await press(w.go);
    expect(text()).toContain(w.unsure); expect(text()).not.toContain(w.bad);
    await show(deal()); await fill(); mockPost.mockRejectedValueOnce({ status: 400, message: 'The booking has changed.' }); await press(w.go);
    expect(text()).toContain('The booking has changed.');
  });
  it('does not ask a photographer about their own portfolio', async () => { await show(deal({ party: 'PHOTOGRAPHER' })); expect(text()).not.toContain(w.show); });
});

describe('on the event', () => {
  const show = async (d: unknown, l: unknown) => { mockGet.mockImplementation(async (p: string) => { const x = p.startsWith('/contracts') ? d : l; if (!x) throw { status: 404, message: '' }; return ok(x); }); await act(async () => { tree = TestRenderer.create(<BookingDeal eventId="e1" active onChanged={jest.fn()} />); }); };
  it('shows nothing with an older server, or while everything is switched off', async () => {
    await show(null, null); expect(tree.toJSON()).toBeNull();
    await show({ status: 'NONE', required: false }, look({ on: false })); expect(tree.toJSON()).toBeNull();
  });
  it('leads to the contract', async () => { await show(deal(), null); await press(DEAL_WORDS.en.openSign); expect(mockPush).toHaveBeenCalledWith('/contract/e1'); });
  it('says what goes back before cancelling, and sends what was shown', async () => {
    await show(null, look()); await press(CASE_WORDS.en.cancel); expect(text()).toContain('half goes back: RWF 150,000');
    mockPost.mockResolvedValue(ok(look({ cases: [] }))); await press(CASE_WORDS.en.yes);
    expect(mockPost).toHaveBeenCalledWith('/booking-cases/event/e1/cancel', { reason: 'OTHER', note: '', percent: 50 });
  });
});

it('knows the six signs, a full name, a shut payment and the refusal that leads here', () => {
  expect(pieces(deal().text.en).map((p) => p.kind)).toEqual(['title', 'clause', 'line', 'points', 'table', 'part']);
  expect(['Aline Uwase', 'Łucja Żak', '王小明 李四', 'Aline', 'A B', '12345 67'].map(isFullName)).toEqual([true, true, true, false, false, false]);
  expect([isShut(null), isShut(deal()), isShut(deal({ status: 'SIGNED' })), isShut({ status: 'WAITING_FOR_ANSWER', required: true })]).toEqual([false, true, false, true]);
  expect([contractEvent({ body: { errorCode: 'CONTRACT_REQUIRED', eventId: '3f-1' } }), contractEvent({ body: { errorCode: 'X', eventId: '3f' } }), contractEvent({ body: { errorCode: 'CONTRACT_REQUIRED', eventId: '../x' } }), contractEvent(null)]).toEqual(['3f-1', null, null, null]);
});
it.each([['the contract', DEAL_WORDS], ['the cases', CASE_WORDS]])('has every sentence of %s in three languages, without long dashes', (_, set) => {
  const walk = (v: unknown, at = ''): string[] => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => walk(x, `${at}.${k}`)) : [`${at}`]);
  expect(walk(set.fr)).toEqual(walk(set.en)); expect(walk(set.es)).toEqual(walk(set.en)); expect(JSON.stringify(set)).not.toMatch(/[—–]/);
});
