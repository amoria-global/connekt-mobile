import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text, TextInput } from 'react-native';

import ProfileSetupScreen from '@/app/(app)/profile-setup';
import * as api from './api';

/**
 * RENDERED profile wizard (react-test-renderer under jest-expo): the dropdown and suggestion fields replace typing.
 * Choosing specialties fills "About you" with the first suggestion for the first specialty, the required city is
 * checked before moving on, and a failed load shows a retry instead of an empty form.
 */
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('./api');
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }), Stack: { Screen: () => null } }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/store/auth', () => {
  const state = () => ({ user: { firstName: 'Aline', lastName: 'U', phone: '250788000000', customerType: 'Photographer' } });
  return {
    useAuth: Object.assign((sel: (s: ReturnType<typeof state>) => unknown) => sel(state()), { getState: state }),
    isApiError: (e: unknown) => !!e && typeof e === 'object' && 'message' in (e as object),
  };
});

const m = api as jest.Mocked<typeof api>;
const set = (n: string) => ({
  about: [`${n} about one`, `${n} about two`], projectTitles: [`${n} title`], projectDescriptions: [`${n} project text`],
  experienceRoles: [`${n} role`], experienceDescriptions: [`${n} experience text that is long enough to count as a paragraph`],
});

const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
const texts = (root: ReactTestInstance): string[] => root.findAllByType(Text).map((n) => [n.props.children].flat().join(''));
const has = (root: ReactTestInstance, s: string) => texts(root).some((t) => t.includes(s));
const pressText = async (root: ReactTestInstance, label: string) => {
  const node = root.findAll((n) => typeof n.props.onPress === 'function' && n.findAllByType(Text).some((t) => [t.props.children].flat().join('') === label))[0];
  if (!node) throw new Error(`no pressable with text "${label}"`);
  await act(async () => { node.props.onPress(); });
  await flush();
};

async function mount() {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => { r = TestRenderer.create(<ProfileSetupScreen />); });
  await flush();
  return r;
}

beforeEach(() => {
  jest.clearAllMocks();
  m.listCategories.mockResolvedValue([{ id: 'p', name: 'Portrait' }, { id: 'w', name: 'Wedding' }]);
  m.listCityNames.mockResolvedValue(['Kigali']);
  m.fetchSuggestions.mockResolvedValue({
    defaultKey: 'Default',
    categories: { Default: set('Default'), Wedding: set('Wedding'), Portrait: set('Portrait') },
    experienceCompanies: ['Freelance / self-employed'],
  });
  m.fetchPresence.mockResolvedValue({
    address: 'Kigali and nearby areas', about: '', specialtyIds: [], hasProfilePhoto: false, hasProject: false, hasExperience: false, packageCount: 0,
  });
  m.saveImportantDetails.mockResolvedValue();
});

describe('profile setup wizard', () => {
  it('starts on step 1 of 6 and asks for the city before moving on', async () => {
    const r = await mount();
    expect(has(r.root, 'Step 1 of 6')).toBe(true);
    await pressText(r.root, 'Continue');
    expect(has(r.root, 'Please choose the city you are based in')).toBe(true);
    expect(has(r.root, 'Step 1 of 6')).toBe(true);
  });

  it('fills About you from the first chosen specialty and saves the chosen lines', async () => {
    m.listCityNames.mockResolvedValue([]);
    const r = await mount();
    await pressText(r.root, 'Continue');
    expect(has(r.root, 'Step 2 of 6')).toBe(true);

    // Picked second in the list, first in the order: the first pick leads, not the list order.
    await pressText(r.root, 'Wedding');
    await pressText(r.root, 'Portrait');
    await pressText(r.root, 'English');
    const about = r.root.findAllByType(TextInput).find((i) => String(i.props.value).includes('about'));
    expect(about?.props.value).toBe('Wedding about one');

    await pressText(r.root, 'Continue');
    expect(m.saveImportantDetails).toHaveBeenCalledWith(expect.objectContaining({
      about: 'Wedding about one', address: 'Kigali and nearby areas', specialtyIds: ['w', 'p'], spokenLanguages: ['EN'],
    }));
    expect(has(r.root, 'Step 3 of 6')).toBe(true);
  });

  it('asks for two specialties and a language before saving', async () => {
    m.listCityNames.mockResolvedValue([]);
    const r = await mount();
    await pressText(r.root, 'Continue');
    await pressText(r.root, 'Wedding');
    await pressText(r.root, 'Continue');
    expect(has(r.root, 'Please select at least two specialties')).toBe(true);
    expect(m.saveImportantDetails).not.toHaveBeenCalled();
  });

  it('puts the message under the offending field, not in the top banner, and clears it when the field changes', async () => {
    m.listCityNames.mockResolvedValue([]);
    const r = await mount();
    await pressText(r.root, 'Continue');
    await pressText(r.root, 'Wedding');
    await pressText(r.root, 'Continue');
    const alerts = r.root.findAll((n) => n.props.accessibilityRole === 'alert' && typeof n.type === 'string' || n.props.accessibilityRole === 'alert');
    const msg = alerts.find((n) => n.findAllByType(Text).some((t) => [t.props.children].flat().join('').includes('at least two specialties')) || [n.props.children].flat().join('').includes('at least two specialties'));
    expect(msg).toBeDefined();
    // one message on screen, not a banner and a field message
    expect(texts(r.root).filter((t) => t.includes('Please select at least two specialties')).length).toBe(1);
    await pressText(r.root, 'Portrait');
    expect(has(r.root, 'Please select at least two specialties')).toBe(false);
  });

  it('names the field that needs attention for the first-step city check', async () => {
    const r = await mount();
    await pressText(r.root, 'Continue');
    const hinted = r.root.findAll((n) => typeof n.props.accessibilityHint === 'string' && n.props.accessibilityHint.includes('choose the city'));
    expect(hinted.length).toBeGreaterThan(0);
    expect(texts(r.root).filter((t) => t.includes('Please choose the city you are based in')).length).toBe(1);
  });

  it('resumes at the first unfinished step when details are already saved', async () => {
    m.fetchPresence.mockResolvedValue({
      address: 'Kigali', about: 'x', specialtyIds: ['w', 'p'], hasProfilePhoto: true, hasProject: false, hasExperience: false, packageCount: 0,
    });
    const r = await mount();
    expect(has(r.root, 'Step 4 of 6')).toBe(true);
    expect(has(r.root, 'Welcome back')).toBe(true);
  });

  it('says how long it takes before the first question', async () => {
    const r = await mount();
    expect(has(r.root, 'About 3 minutes')).toBe(true);
  });

  it('shows a retry when the profile cannot be loaded', async () => {
    m.fetchPresence.mockRejectedValueOnce({ status: 500, message: 'Server is down' });
    const r = await mount();
    expect(has(r.root, 'Server is down')).toBe(true);
    await pressText(r.root, 'Try again');
    expect(has(r.root, 'Step 1 of 6')).toBe(true);
  });
});
