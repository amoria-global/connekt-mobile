import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';

/**
 * The sign-up form on the phone keyboard: the return key walks from field to field (Next), and Done on the last
 * field of the step does what the button does. The password rules are announced as met or not yet.
 */
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockParams: Record<string, string | undefined> = { role: 'Photographer' };
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/features/auth/AuthGlassLayout', () => ({ AuthGlassLayout: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/features/auth/GoogleButton', () => ({ GoogleButton: () => null }));
jest.mock('@/features/auth/AppleButton', () => ({ AppleButton: () => null }));
jest.mock('@/components/ui/PhoneInput', () => ({ PhoneInput: () => null }));
jest.mock('@/features/referral/ReferralCodeField', () => ({ ReferralCodeField: () => null }));
jest.mock('@/features/auth/api', () => ({ CUSTOMER_TYPES: ['Client', 'Photographer', 'Coordinator', 'Viewer'], signup: jest.fn() }));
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
  it('labels every field of step one with Next except the last, which is Done', async () => {
    const r = await mount();
    const keys = inputs(r).map((i) => i.props.returnKeyType);
    // first name, last name, username: Next. email: Done.
    expect(keys).toEqual(['next', 'next', 'next', 'done']);
  });

  it('Next on a field focuses the following one', async () => {
    const r = await mount();
    const [first, last, username, email] = inputs(r);
    const focus = { last: jest.fn(), username: jest.fn(), email: jest.fn() };
    // The refs are real TextInput hosts under test-renderer, so give each a focus spy through the instance.
    const spy = (el: typeof first, fn: jest.Mock) => { (el.instance as unknown as { focus: jest.Mock }).focus = fn; };
    spy(last, focus.last); spy(username, focus.username); spy(email, focus.email);
    await act(async () => { first.props.onSubmitEditing(); });
    expect(focus.last).toHaveBeenCalledTimes(1);
    await act(async () => { last.props.onSubmitEditing(); });
    expect(focus.username).toHaveBeenCalledTimes(1);
    await act(async () => { username.props.onSubmitEditing(); });
    expect(focus.email).toHaveBeenCalledTimes(1);
  });
});
