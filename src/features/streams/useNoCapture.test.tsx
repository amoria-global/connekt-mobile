import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { readFileSync } from 'fs';
import path from 'path';

const mockPrevent = jest.fn(), mockAllow = jest.fn();
jest.mock('@/utils/screenCapture', () => ({ preventScreenCapture: (k: string) => { mockPrevent(k); return Promise.resolve(); }, allowScreenCapture: (k: string) => { mockAllow(k); return Promise.resolve(); } }));
import { useNoCapture } from './useNoCapture';

const Player = ({ on }: { on: boolean }) => { useNoCapture(on); return null; };
const mount = (on: boolean) => { let r!: ReactTestRenderer; act(() => { r = create(<Player on={on} />); }); return r; };
beforeEach(() => { mockPrevent.mockClear(); mockAllow.mockClear(); });

describe('no screenshots of a live show', () => {
  it('blocks while a show plays and gives the screen back afterwards', () => {
    const r = mount(false);
    expect(mockPrevent).not.toHaveBeenCalled();
    act(() => r.update(<Player on />));
    expect(mockPrevent).toHaveBeenCalledTimes(1);
    act(() => r.unmount());
    expect(mockAllow).toHaveBeenCalledWith(mockPrevent.mock.calls[0][0]);
  });
  it('a player that closes does not open the screen under another one', () => {
    const a = mount(true), b = mount(true), [ka, kb] = mockPrevent.mock.calls.map((c) => c[0]);
    expect(ka).not.toBe(kb);
    act(() => a.unmount());
    expect(mockAllow).toHaveBeenCalledTimes(1);
    expect(mockAllow).toHaveBeenCalledWith(ka);
    act(() => b.unmount());
  });
  it('every live picture of the app uses it', () => {
    for (const f of ['HlsPlayer.tsx', 'viewer/components/LiveVideoSurface.tsx']) expect(readFileSync(path.join(__dirname, f), 'utf8')).toMatch(/useNoCapture\(/);
  });
});
