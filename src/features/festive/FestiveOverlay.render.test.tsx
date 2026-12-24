import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mockQuiet = false;
jest.mock('@/services/useQuietTime', () => ({ useQuietTime: () => mockQuiet }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }) }));
let mockReduced = false;
let mockDark = true;
jest.mock('@/theme', () => ({ useTheme: () => ({ isDark: mockDark }) }));
jest.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => mockReduced }));

import { FestiveOverlay } from './FestiveOverlay';

function mount(now: Date) {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<FestiveOverlay now={now} />);
  });
  return r;
}

describe('FestiveOverlay', () => {
  beforeEach(() => {
    mockReduced = false;
    mockDark = true;
  });

  it('draws nothing outside the festive season', () => {
    expect(mount(new Date(2027, 0, 6)).toJSON()).toBeNull();
    expect(mount(new Date(2026, 10, 20)).toJSON()).toBeNull();
  });

  it('stays off while somebody pays or watches a live stream', () => {
    mockQuiet = true;
    expect(mount(new Date(2026, 11, 12)).toJSON()).toBeNull();
    mockQuiet = false;
  });

  it('never takes a touch and is hidden from screen readers', () => {
    const r = mount(new Date(2026, 11, 12));
    const root = r.root.findByProps({ testID: 'festive-overlay' });
    expect(root.props.pointerEvents).toBe('none');
    expect(root.props.accessibilityElementsHidden).toBe(true);
    expect(root.props.importantForAccessibility).toBe('no-hide-descendants');
    // nothing inside is pressable
    expect(r.root.findAll((n) => typeof n.props.onPress === 'function')).toHaveLength(0);
  });

  it('keeps the decorations when Reduce Motion is on', () => {
    mockReduced = true;
    const r = mount(new Date(2026, 12 - 1, 25));
    expect(r.root.findByProps({ testID: 'festive-overlay' })).toBeTruthy();
  });

  it('draws in both the dark and the light scheme', () => {
    for (const dark of [true, false]) {
      mockDark = dark;
      const r = mount(new Date(2026, 11, 18));
      expect(r.root.findByProps({ testID: 'festive-overlay' })).toBeTruthy();
    }
  });
});
