jest.mock('@/api/client', () => ({ api: { post: jest.fn() } }));
// eslint-disable-next-line import/first
import { api } from '@/api/client';
// eslint-disable-next-line import/first
import { REPORT_REASONS, reportPublicStream } from './api';

const post = api.post as jest.Mock;

describe('reportPublicStream (EVT-11)', () => {
  beforeEach(() => post.mockReset());

  it('reports the stream as the anonymous viewer, with the same trust pair as the chat report', async () => {
    post.mockResolvedValue({ action: 1, message: 'Report submitted. Our team will review it within 24 hours.' });
    const msg = await reportPublicStream('evt 1', 'viewer-1', 'fp-1', 'Hate speech', '  rude  ');
    expect(post).toHaveBeenCalledWith('/public/events/evt%201/report', {
      viewerId: 'viewer-1',
      deviceFingerprint: 'fp-1',
      reason: 'Hate speech',
      description: 'rude',
    });
    expect(msg).toContain('Report submitted');
  });

  it('shows the server message when the report is refused, not a generic failure', async () => {
    post.mockResolvedValue({ action: 0, message: 'Viewer not found for this event' });
    await expect(reportPublicStream('e', 'v', 'f', 'Hate speech')).rejects.toMatchObject({
      message: 'Viewer not found for this event',
    });
  });

  it('offers stream-specific reasons', () => {
    expect(REPORT_REASONS.STREAM).toContain('Sexual content');
    expect(REPORT_REASONS.STREAM).toContain('Other');
  });
});
