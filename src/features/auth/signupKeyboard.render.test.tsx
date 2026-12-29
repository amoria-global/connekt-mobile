import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { StyleSheet, Text, TextInput } from 'react-native';

/**
 * The sign-up form on the phone keyboard: the return key walks from field to field (Next), and Done on the last
 * field of the step does what the button does. The password rules are announced as met or not yet.
 */
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockParams: Record<string, string | undefined> = { role: 'Photographer' };
const mockKnown = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/features/auth/AuthGlassLayout', () => ({ AuthGlassLayout: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/features/auth/GoogleButton', () => ({ GoogleButton: () => null }));
jest.mock('@/features/auth/AppleButton', () => ({ AppleButton: () => null }));
jest.mock('@/components/ui/PhoneInput', () => ({ PhoneInput: ({ onChange }: { onChange: (v: unknown) => void }) => { const { Text } = jest.requireActual('react-native'); return <Text testID="phone" onPress={() => onChange({ isValid: true, digits: '250788123456' })}>phone</Text>; } }));
jest.mock('@/features/referral/ReferralCodeField', () => ({ ReferralCodeField: () => null }));
jest.mock('@/features/auth/api', () => ({ CUSTOMER_TYPES: ['Client', 'Photographer', 'Coordinator', 'Viewer'], signup: jest.fn(), isEmailRegistered: (...a: unknown[]) => mockKnown(...a) }));
jest.mock('@/store/language', () => ({ useLanguage: () => ({ language: 'en', t: (k: string) => k }) }));
jest.mock('@/store/auth', () => ({
  isApiError: () => false,
  useAuth: Object.assign((sel: (s: unknown) => unknown) => sel({ user: null }), { getState: () => ({ user: {} }) }),
}));
jest.mock('@/services/storage', () => ({ storage: { get: async () => null, set: async () => {}, remove: async () => {} } }));
jest.mock('@/features/workspace/api', () => ({ getInvitePreview: jest.fn() }));

import SignupScreen from '@/app/(auth)/signup';

async function mount() {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => { r = TestRenderer.create(<SignupScreen />); });
  await act(async () => {});
  return r;
}
const inputs = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(TextInput);

describe('sign-up keyboard flow', () => {
  it('walks through the first question with Next, and ends the other two with Done', async () => {
    const r = await mount();
    const keys = inputs(r).map((i) => i.props.returnKeyType);
    // first name, last name, username: Next. email, password: Done, each the last of its own question.
    expect(keys).toEqual(['next', 'next', 'next', 'done', 'done']);
  });

  it('Next on a field focuses the following one', async () => {
    const r = await mount();
    const [first, last, username] = inputs(r);
    const focus = { last: jest.fn(), username: jest.fn() };
    // The refs are real TextInput hosts under test-renderer, so give each a focus spy through the instance.
    const spy = (el: typeof first, fn: jest.Mock) => { (el.instance as unknown as { focus: jest.Mock }).focus = fn; };
    spy(last, focus.last); spy(username, focus.username);
    await act(async () => { first.props.onSubmitEditing(); });
    expect(focus.last).toHaveBeenCalledTimes(1);
    await act(async () => { last.props.onSubmitEditing(); });
    expect(focus.username).toHaveBeenCalledTimes(1);
  });

  /** The question that is asked: the other two are mounted but hidden. */
  const asked = (r: TestRenderer.ReactTestRenderer) => inputs(r).filter((i) => { for (let n = i.parent; n; n = n.parent) if (typeof n.type === 'string' && StyleSheet.flatten(n.props.style)?.display === 'none') return false; return true; }).map((i) => i.props.autoComplete);
  const answer = async (r: TestRenderer.ReactTestRenderer) => {
    const [first, last, username, email] = inputs(r);
    await act(async () => { first.props.onChangeText('Aline'); last.props.onChangeText('Uwase'); });
    await act(async () => { username.props.onSubmitEditing(); });
    await act(async () => { email.props.onChangeText('aline@example.com'); r.root.findByProps({ testID: 'phone' }).props.onPress(); });
    await act(async () => { email.props.onSubmitEditing(); });
  };
  it('asks for a name, then where to reach somebody, then a password', async () => {
    mockKnown.mockResolvedValue(false);
    const r = await mount();
    expect(asked(r)).toEqual(['given-name', 'family-name', 'nickname']);
    await answer(r);
    expect(asked(r)).toEqual(['new-password']);
  });
  it('finds an email that has an account before asking for a password', async () => {
    mockKnown.mockResolvedValue(true);
    const r = await mount();
    await answer(r);
    expect(asked(r)).toEqual(['email']);
    expect(r.root.findAllByType(Text).some((t) => t.props.children === 'This email has an account already.')).toBe(true);
  });
  it('goes on when the server cannot say whether the email is known', async () => {
    mockKnown.mockRejectedValue(new Error('offline'));
    const r = await mount();
    await answer(r);
    expect(asked(r)).toEqual(['new-password']);
  });
});
