import { sendPublicVideoChat } from './api';

const mockPost = jest.fn();
jest.mock('@/api/client', () => ({ api: { post: (...a: unknown[]) => mockPost(...a), get: jest.fn() }, requireOk: (r: unknown) => r }));
jest.mock('@/utils/upload', () => ({ appendFile: async () => undefined }));

class FakeForm {
  parts: [string, unknown][] = [];
  append(k: string, v: unknown) {
    this.parts.push([k, v]);
  }
  get(k: string) {
    return this.parts.find((p) => p[0] === k)?.[1];
  }
}
(globalThis as { FormData?: unknown }).FormData = FakeForm;

beforeEach(() => mockPost.mockReset().mockResolvedValue({ action: 1 }));
const form = () => mockPost.mock.calls[0][1] as FakeForm;
const base = { viewerId: 'v1', deviceFingerprint: 'fp' };

describe('video message in the live chat', () => {
  it('sends the length and the ticked agreement so the server can cap and record it', async () => {
    await sendPublicVideoChat('e1', { ...base, video: { uri: 'file:///m.mp4', durationSeconds: 75 }, consent: true });
    expect(mockPost.mock.calls[0][0]).toBe('/public/events/e1/chats/video');
    expect(form().get('duration')).toBe('75');
    expect(form().get('consent')).toBe('true');
  });

  it('sends neither field when there is nothing to say, so nothing false is recorded', async () => {
    await sendPublicVideoChat('e1', { ...base, video: { uri: 'file:///m.mp4' } });
    expect(form().get('duration')).toBeUndefined();
    expect(form().get('consent')).toBeUndefined();
  });
});
