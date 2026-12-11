import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

import { UsernamePrompt } from './UsernamePrompt';
import * as api from './api';

/** The username prompt: shown to a photographer who has no username, and never guessed when the read fails. */
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('./api');
let mockUser: { customerType?: string; customerId?: string } | null = null;
jest.mock('@/store/auth', () => ({ useAuth: (sel: (s: { user: unknown }) => unknown) => sel({ user: mockUser }) }));

const m = api as jest.Mocked<typeof api>;
const words = (n: ReactTestInstance | string): string =>
  typeof n === 'string' ? n : n.children.map((c) => words(c as ReactTestInstance | string)).join('');
const text = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => words(t)).join(' | ');

async function render() {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<UsernamePrompt />);
  });
  await act(async () => {
    await Promise.resolve();
  });
  return r;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { customerType: 'Photographer', customerId: 'p1' };
});

describe('UsernamePrompt', () => {
  it('asks a photographer without a username to choose one and opens the profile editor', async () => {
    m.fetchProfile.mockResolvedValue({ preferredUsername: '' });
    const r = await render();
    expect(text(r)).toContain('Choose your username');
    expect(text(r)).toContain('real name stays on your profile page only');
    const button = r.root.findAll((n) => n.props?.title === 'Set username' && typeof n.props.onPress === 'function')[0];
    await act(async () => {
      button.props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith('/edit-profile');
  });

  it('shows nothing once a username is set', async () => {
    m.fetchProfile.mockResolvedValue({ preferredUsername: 'Lume Creatives' });
    const r = await render();
    expect(text(r)).toBe('');
  });

  it('shows nothing when the read fails, so it never claims a username is missing', async () => {
    m.fetchProfile.mockRejectedValue(new Error('offline'));
    const r = await render();
    expect(text(r)).toBe('');
  });

  it('is not for clients', async () => {
    mockUser = { customerType: 'Client', customerId: 'c1' };
    const r = await render();
    expect(text(r)).toBe('');
    expect(m.fetchProfile).not.toHaveBeenCalled();
  });
});
