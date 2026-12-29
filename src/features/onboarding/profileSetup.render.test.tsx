import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text, TextInput } from 'react-native';
import ProfileSetupScreen from '@/app/(app)/profile-setup';
import * as api from './api';
import { STUDIO, standWords } from './studio/copy';
import '@/test/autoUnmount';

/** The studio, rendered: one question at a time with taps, nothing sent that was not said, and their own words never overwritten. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
jest.mock('./api', () => ({ ...jest.requireActual('./api'), ...Object.fromEntries(['listCategories', 'listCityNames', 'fetchSuggestions', 'fetchPresence', 'fetchJourney', 'saveImportantDetails', 'uploadPhoto', 'addProject', 'completeProject', 'addExperience'].map((k) => [k, jest.fn()])) }));
const mockSubmit = jest.fn(), mockPick = jest.fn(), mockBack = jest.fn(), mockKept: Record<string, string> = {};
jest.mock('@/features/profile/api', () => ({ submitProfileForReview: () => mockSubmit() }));
jest.mock('@/services/imagePicker', () => ({ pickPhoto: () => mockPick() }));
jest.mock('@/services/storage', () => ({ StorageKeys: {}, storage: { get: async (k: string) => mockKept[k] ?? null, set: async (k: string, v: string) => { mockKept[k] = v; }, remove: async (k: string) => { delete mockKept[k]; } } }));
jest.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ language: 'en', t: (k: string) => k }) }));
jest.mock('react-native-reanimated', () => {
  const { View, Text: T } = require('react-native'), id = (v: unknown) => v, chain: Record<string, unknown> = {};
  for (const k of ['duration', 'delay']) chain[k] = () => chain;
  return { __esModule: true, default: { View, Text: T }, Easing: { bezier: () => id, out: id, inOut: id, cubic: id, sin: id }, FadeIn: chain, FadeInDown: chain, ZoomIn: chain, useSharedValue: (value: unknown) => ({ value }), useAnimatedStyle: (f: () => object) => f(), withDelay: (_: number, v: unknown) => v, withRepeat: id, withSequence: (...v: unknown[]) => v[v.length - 1], withTiming: id };
});
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true] }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: mockBack, canGoBack: () => true }), Stack: { Screen: () => null } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/store/auth', () => { const state = () => ({ user: { customerId: 'c', firstName: 'aline', lastName: 'uwase', phone: '250788000000', customerType: 'Photographer' } }); return { useAuth: Object.assign((sel: (s: ReturnType<typeof state>) => unknown) => sel(state()), { getState: state }), isApiError: () => false }; });

const m = api as jest.Mocked<typeof api>, c = STUDIO.en;
const none: api.SummaryPresence = { address: '', about: '', specialtyIds: [], hasProfilePhoto: false, hasProject: false, hasExperience: false, packageCount: 0, city: '', languages: [], phone: '250788000000', photoUrl: '', workUrl: '', workTitle: '', projectId: '', since: '', businessType: 'Freelancer', organizationName: '', taxId: '', instagramHandle: '' };
const flush = (ms = 0) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const text = (n: ReactTestInstance): string => n.children.map((x) => (typeof x === 'string' ? x : text(x))).join('');
const all = (r: ReactTestInstance) => r.findAllByType(Text).map(text);
const has = (r: ReactTestInstance, s: string) => all(r).some((t) => t.includes(s));
const press = async (r: ReactTestInstance, label: string, ms = 5) => {
  const n = r.findAll((x) => typeof x.props.onPress === 'function' && (text(x) === label || x.props.accessibilityLabel === label))[0];
  if (!n) throw new Error(`nothing to press called "${label}": ${all(r).join(' | ')}`);
  await act(async () => { n.props.onPress(); }); await flush(ms);
};
const mount = async () => { let r!: TestRenderer.ReactTestRenderer; await act(async () => { r = TestRenderer.create(<ProfileSetupScreen />); }); await flush(5); return r.root; };
beforeEach(() => {
  jest.clearAllMocks(); for (const k of Object.keys(mockKept)) delete mockKept[k];
  m.listCategories.mockResolvedValue([{ id: 'p', name: 'Portrait' }, { id: 'w', name: 'Wedding' }]); m.listCityNames.mockResolvedValue(['Kigali', 'Huye']); m.fetchSuggestions.mockResolvedValue(null); m.fetchPresence.mockResolvedValue(none); m.fetchJourney.mockResolvedValue({ stage: 'UNFINISHED', needs: ['PHOTO', 'PLACE', 'SPECIALTY', 'WORK'] });
  for (const k of ['saveImportantDetails', 'uploadPhoto', 'addProject', 'completeProject', 'addExperience'] as const) (m[k] as jest.Mock).mockResolvedValue(undefined);
  mockPick.mockResolvedValue({ uri: 'file://a.jpg', name: 'a.jpg', type: 'image/jpeg' }); mockSubmit.mockResolvedValue(undefined);
});

describe('the studio in the app', () => {
  it('goes from the first tap to the hanging print, and sends only what was said', async () => {
    const r = await mount();
    await press(r, c.next); expect(has(r, c.bad.kinds)).toBe(true);
    await press(r, 'Wedding'); await press(r, 'Portrait'); await press(r, c.next);
    await press(r, 'Kigali'); await press(r, c.next); await press(r, 'Kinyarwanda'); await press(r, c.next);
    expect(m.saveImportantDetails).toHaveBeenLastCalledWith(expect.objectContaining({ specialtyIds: ['w', 'p'], city: 'Kigali', address: 'Kigali and nearby areas', spokenLanguages: ['RW'], about: '' }));
    await press(r, '2021', 600); // one answer goes on by itself
    expect(m.addExperience).toHaveBeenCalledWith(expect.objectContaining({ startDate: '2021-01', description: 'Taking photos for clients since 2021: weddings and portraits, based in Kigali.' }));
    await press(r, c.take); await press(r, c.next); expect(m.uploadPhoto).toHaveBeenCalledWith('profile', expect.anything());
    expect(m.addProject).not.toHaveBeenCalled();
    await press(r, c.take); await press(r, c.next); expect(m.addProject).toHaveBeenCalledWith(expect.objectContaining({ title: 'Wedding in Kigali' }), expect.objectContaining({ uri: 'file://a.jpg' }));
    await press(r, c.pricesLater); expect(has(r, 'I am Aline Uwase. I photograph weddings and portraits in Kigali.')).toBe(true);
    await press(r, c.go); expect(mockSubmit).toHaveBeenCalledTimes(1); expect(has(r, 'Wonderful, Aline.')).toBe(true);
  });
  it('asks somebody who comes back only for the picture, puts it on the empty piece of work, and leaves their own words alone', async () => {
    m.fetchPresence.mockResolvedValue({ ...none, address: 'Kigali', specialtyIds: ['w'], languages: ['EN'], hasProfilePhoto: true, photoUrl: 'me.jpg', about: 'My own words', projectId: 'ghost', hasExperience: true, businessType: 'Registered Company', organizationName: 'Studio A', taxId: '1' });
    m.fetchJourney.mockResolvedValue({ stage: 'UNFINISHED', needs: ['WORK'] });
    const r = await mount(); expect(has(r, 'proud')).toBe(true);
    await press(r, c.take); await press(r, c.next); expect(m.completeProject).toHaveBeenCalledWith('ghost', expect.anything(), expect.anything()); expect(m.addProject).not.toHaveBeenCalled();
    await press(r, c.pricesLater); await press(r, c.go);
    expect(m.saveImportantDetails).toHaveBeenLastCalledWith(expect.objectContaining({ about: 'My own words', businessType: 'Registered Company', organizationName: 'Studio A' })); expect(m.addExperience).not.toHaveBeenCalled();
  });
  it('shows what the team asked for', async () => {
    m.fetchPresence.mockResolvedValue({ ...none, address: 'Kigali', specialtyIds: ['w'], languages: ['EN'], hasProfilePhoto: true, hasProject: true, photoUrl: 'a', workUrl: 'b' }); m.fetchJourney.mockResolvedValue({ stage: 'CHANGES', needs: [], comment: 'A clearer photo please' });
    expect(has(await mount(), 'A clearer photo please')).toBe(true);
  });
  it('stays on the question when it could not be saved, and can always be left', async () => {
    const r = await mount(); m.uploadPhoto.mockRejectedValue({ message: 'x' });
    m.saveImportantDetails.mockRejectedValue(new Error('offline'));
    await press(r, 'Wedding'); await press(r, c.next); await press(r, 'Huye'); await press(r, c.next); await press(r, 'English'); await press(r, c.next);
    expect(has(r, c.bad.net)).toBe(true); expect(has(r, 'talk')).toBe(true);
    await press(r, c.close); expect(mockBack).toHaveBeenCalled();
    expect(JSON.parse(Object.values(mockKept)[0])).toMatchObject({ kinds: ['w'], city: 'Huye', langs: ['EN'] });
  });
  it('a place can be written, and a failed start can be tried again', async () => {
    m.listCategories.mockRejectedValueOnce(new Error('x')); const r = await mount(); expect(has(r, c.bad.load)).toBe(true);
    await press(r, `${c.bad.load}  ${c.retry}`); await press(r, 'Wedding'); await press(r, c.next); await press(r, c.other); expect(r.findAllByType(TextInput)).toHaveLength(1);
  });
});
describe('where somebody stands', () => {
  const whole = { ...none, address: 'Kigali', specialtyIds: ['w'], hasProfilePhoto: true, hasProject: true };
  it('without a price list one is still ready', () => { expect(api.journeyFrom(whole, 'PENDING').stage).toBe('WAITING'); expect(api.wantsStudio(api.journeyFrom(whole, 'PENDING'))).toBe(false); });
  it('accepted stays accepted, and is only called when the page misses something', () => { expect(api.wantsStudio(api.journeyFrom({ ...whole, hasProject: false }, 'ACCEPTED'))).toBe(false); expect(api.journeyFrom({ ...whole, address: '' }, 'ACCEPTED').stage).toBe('HIDDEN'); expect(api.wantsStudio(null)).toBe(false); });
  it('is said in every language, with pairs of pen marks and no long dashes', () => { for (const l of ['en', 'fr', 'es', 'rw', 'sw']) for (const w of Object.values(standWords(l))) for (const t of w) { expect((t.match(/\*/g) ?? []).length % 2).toBe(0); expect(t).not.toMatch(/[—–]/); } expect(JSON.stringify(STUDIO)).not.toMatch(/[—–]/); });
});
