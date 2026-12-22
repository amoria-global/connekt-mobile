import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

/** Wish clips card on the host wishes screen, rendered over fakes. */
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockLoad = jest.fn();
const mockStart = jest.fn();
const mockSave = jest.fn();
const mockShare = jest.fn();
const mockShuffle = jest.fn();
jest.mock('@/features/wishes/clips', () => ({
  ...jest.requireActual('@/features/wishes/clips'),
  loadClips: (...a: unknown[]) => mockLoad(...a),
  startClip: (...a: unknown[]) => mockStart(...a),
  saveClip: (...a: unknown[]) => mockSave(...a),
  shareClip: (...a: unknown[]) => mockShare(...a),
  shuffleClips: (...a: unknown[]) => mockShuffle(...a),
}));

import { mapClips } from '@/features/wishes/clips';
import { WishClipsCard } from './WishClipsCard';

const fmt = (status: string, bytes?: number) => ({ status, ...(bytes ? { bytes } : {}) });
const state = (over: Record<string, unknown> = {}) => mapClips({
  available: true, cardWishes: 12, clipSeconds: 90,
  clips: [
    { clip: 1, created: true, cardsShown: 12, formats: { landscape: fmt('READY', 7_000_000), portrait: fmt('NONE') } },
    { clip: 2, created: true, cardsShown: 12, formats: { landscape: fmt('NONE'), portrait: fmt('FAILED') } },
  ],
  ...over,
});

const text = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => [t.props.children].flat(3).join('')).join(' | ');
const byLabel = (r: TestRenderer.ReactTestRenderer, label: string): ReactTestInstance | undefined =>
  r.root.findAll((n) => typeof n.props.onPress === 'function' && n.props.accessibilityLabel === label)[0];

async function mount() {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => { r = TestRenderer.create(<WishClipsCard eventId="e1" title="Ben & Raya" />); });
  await act(async () => { await Promise.resolve(); });
  return r;
}

beforeEach(() => { mockLoad.mockReset(); mockStart.mockReset(); mockSave.mockReset(); mockShare.mockReset(); mockShuffle.mockReset(); });

describe('WishClipsCard', () => {
  it('shows both clips, a download for a ready format and create or retry for the others', async () => {
    mockLoad.mockResolvedValue(state());
    const r = await mount();
    expect(text(r)).toContain('Clip 1');
    expect(text(r)).toContain('Clip 2');
    expect(text(r)).toContain('90 seconds');
    expect(byLabel(r, 'Download landscape clip')).toBeDefined();
    expect(byLabel(r, 'Share landscape clip')).toBeDefined();
    expect(byLabel(r, 'Share portrait clip')).toBeUndefined();
    expect(byLabel(r, 'Create portrait clip')).toBeDefined();
    expect(byLabel(r, 'Try again portrait clip')).toBeDefined();
    expect(text(r)).toContain('Pick new random cards');
  });

  it('asks the server to make a clip and shows it as being created', async () => {
    mockLoad.mockResolvedValue(state({ clips: [] }));
    mockStart.mockResolvedValue(state({ clips: [
      { clip: 1, created: true, cardsShown: 12, formats: { landscape: fmt('NONE'), portrait: fmt('RENDERING') } },
    ] }));
    const r = await mount();
    await act(async () => { byLabel(r, 'Create portrait clip')!.props.onPress(); });
    expect(mockStart).toHaveBeenCalledWith('e1', 1, 'portrait');
    expect(text(r)).toContain('Creating');
  });

  it('saves a ready clip and says where it went', async () => {
    mockLoad.mockResolvedValue(state());
    mockSave.mockResolvedValue('photos');
    const r = await mount();
    await act(async () => { byLabel(r, 'Download landscape clip')!.props.onPress(); });
    expect(mockSave).toHaveBeenCalledWith('e1', 'Ben & Raya', 1, 'landscape');
    expect(text(r)).toContain('Saved to your photos');
  });

  it('shares a ready clip through the phone share sheet', async () => {
    mockLoad.mockResolvedValue(state());
    mockShare.mockResolvedValue('shared');
    const r = await mount();
    await act(async () => { byLabel(r, 'Share landscape clip')!.props.onPress(); });
    expect(mockShare).toHaveBeenCalledWith('e1', 'Ben & Raya', 1, 'landscape');
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('says so when the phone cannot share, and when the download fails', async () => {
    mockLoad.mockResolvedValue(state());
    mockShare.mockResolvedValueOnce('unavailable');
    const r = await mount();
    await act(async () => { byLabel(r, 'Share landscape clip')!.props.onPress(); });
    expect(text(r)).toContain('Sharing is not available on this phone');
    mockShare.mockRejectedValueOnce(new Error('Could not download this clip. Please try again.'));
    await act(async () => { byLabel(r, 'Share landscape clip')!.props.onPress(); });
    expect(text(r)).toContain('Could not download this clip');
  });

  it('shows the server message when making a clip fails', async () => {
    mockLoad.mockResolvedValue(state({ clips: [] }));
    mockStart.mockRejectedValue(new Error('Wish clips are not available right now.'));
    const r = await mount();
    await act(async () => { byLabel(r, 'Create landscape clip')!.props.onPress(); });
    expect(text(r)).toContain('not available right now');
  });

  it('says to approve card wishes when there are none, and hides the clips', async () => {
    mockLoad.mockResolvedValue(state({ cardWishes: 0, clips: [] }));
    const r = await mount();
    expect(text(r)).toContain('No card wishes yet');
    expect(text(r)).not.toContain('Clip 1');
  });

  it('offers a retry when the clips cannot be loaded', async () => {
    mockLoad.mockRejectedValue(new Error('x'));
    const r = await mount();
    expect(text(r)).toContain('Could not load the clips');
  });

  it('explains that few wishes repeat and slow down', async () => {
    mockLoad.mockResolvedValue(state({ cardWishes: 3 }));
    const r = await mount();
    expect(text(r)).toContain('the cards repeat and stay longer');
  });
});
