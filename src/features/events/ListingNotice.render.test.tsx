import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import { ListingChip, ListingNote, listingState } from './ListingNotice';
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const text = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAllByType(Text).map((t) => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? ''))).join(' | ');
const mount = async (el: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(el);
  });
  return r;
};

describe('events page approval, owner view', () => {
  it('reads only a published event with a known state', () => {
    expect(listingState({ published: true, listingStatus: 'pending' })).toBe('PENDING');
    expect(listingState({ published: false, listingStatus: 'PENDING' })).toBeNull();
    expect(listingState({ published: true })).toBeNull();
    expect(listingState({ published: true, listingStatus: 'WHATEVER' })).toBeNull();
  });

  it('says Under review and that link, QR code and moments already work', async () => {
    const ev = { published: true, listingStatus: 'PENDING' };
    expect(text(await mount(<ListingChip event={ev} />))).toContain('Under review');
    expect(text(await mount(<ListingNote event={ev} />))).toContain('link, QR code and moments already work');
  });

  it('shows On events page once approved, with no note', async () => {
    const ev = { published: true, listingStatus: 'APPROVED' };
    expect(text(await mount(<ListingChip event={ev} />))).toContain('On events page');
    expect(text(await mount(<ListingNote event={ev} />))).toBe('');
  });

  it('shows the decline reason and keeps the link, QR code and wishes promise', async () => {
    const ev = { published: true, listingStatus: 'REJECTED', listingReviewNote: 'Blurry cover photo' };
    expect(text(await mount(<ListingChip event={ev} />))).toContain('Not on events page');
    const note = text(await mount(<ListingNote event={ev} />));
    expect(note).toContain('Blurry cover photo');
    expect(note).toContain('still work');
  });

  it('renders nothing for an unpublished event or an older server', async () => {
    expect(text(await mount(<ListingChip event={{ published: false, listingStatus: 'PENDING' }} />))).toBe('');
    expect(text(await mount(<ListingNote event={{ published: true }} />))).toBe('');
  });
});
