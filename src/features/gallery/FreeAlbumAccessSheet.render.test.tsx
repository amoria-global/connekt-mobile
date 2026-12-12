import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';
import '@/test/autoUnmount';

import { FreeAlbumAccessSheet } from './FreeAlbumAccessSheet';
import { changeFreeAlbumAccess } from './api';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('./api', () => ({ changeFreeAlbumAccess: jest.fn() }));

const text = (n: ReactTestInstance) =>
  n.findAllByType(Text).map((t) => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? ''))).join(' | ');
const byId = (r: TestRenderer.ReactTestRenderer, id: string) => r.root.findAll((n) => n.props?.testID === id && typeof (n.props.onPress ?? n.props.onChangeText) === 'function')[0];

function mount(mode: 'PRIVATE' | 'PUBLIC') {
  const onChanged = jest.fn();
  const onClose = jest.fn();
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<FreeAlbumAccessSheet visible onClose={onClose} albumId="a1" mode={mode} accessCode="123456" onChanged={onChanged} />);
  });
  return { r, onChanged, onClose };
}

describe('FreeAlbumAccessSheet', () => {
  beforeEach(() => (changeFreeAlbumAccess as jest.Mock).mockReset());

  it('a private album warns that the code and invitation stop working, then switches to public', async () => {
    (changeFreeAlbumAccess as jest.Mock).mockResolvedValue({ accessCode: 'pabc' });
    const { r, onChanged, onClose } = mount('PRIVATE');
    expect(text(r.root)).toContain('current access code and any emailed invitation stop working');
    await act(async () => { byId(r, 'free-access-confirm').props.onPress(); });
    expect(changeFreeAlbumAccess).toHaveBeenCalledWith('a1', 'PUBLIC', '');
    expect(onChanged).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('a public album warns that the link dies and takes an optional recipient for the new private code', async () => {
    (changeFreeAlbumAccess as jest.Mock).mockResolvedValue({ accessCode: '654321' });
    const { r } = mount('PUBLIC');
    expect(text(r.root)).toContain('public link stops working right away');
    act(() => { byId(r, 'free-access-email').props.onChangeText('one@example.test'); });
    await act(async () => { byId(r, 'free-access-confirm').props.onPress(); });
    expect(changeFreeAlbumAccess).toHaveBeenCalledWith('a1', 'PRIVATE', 'one@example.test');
  });

  it('shows the server message when the switch is refused and stays open', async () => {
    (changeFreeAlbumAccess as jest.Mock).mockRejectedValue({ status: 400, message: 'This album has been archived' });
    const { r, onClose } = mount('PRIVATE');
    await act(async () => { byId(r, 'free-access-confirm').props.onPress(); });
    expect(text(r.root)).toContain('This album has been archived');
    expect(onClose).not.toHaveBeenCalled();
  });
});
