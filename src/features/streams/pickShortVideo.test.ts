import * as ImagePicker from 'expo-image-picker';
import { askUploadSource } from '@/services/uploadSource';
import { MAX_VIDEO_SECONDS, pickShortVideo } from './pickShortVideo';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file:///c.mp4', duration: 75000 }] })),
  launchImageLibraryAsync: jest.fn(),
}));

jest.mock('@/services/uploadSource', () => ({ askUploadSource: jest.fn(async () => 'camera') }));
jest.mock('@/services/pickFiles', () => ({ pickFiles: jest.fn(async () => ({ files: [{ uri: 'file:///d.mp4', name: 'd.mp4', type: 'video/mp4' }], skipped: [] })) }));

describe('pickShortVideo', () => {
  it('keeps the live chat video message at one minute unless a longer cap is asked for', async () => {
    await pickShortVideo();
    expect(MAX_VIDEO_SECONDS).toBe(60);
    expect(ImagePicker.launchCameraAsync).toHaveBeenLastCalledWith(expect.objectContaining({ videoMaxDuration: 60 }));
  });

  it('lets a video wish ask for 90 seconds and reports the clip length in whole seconds', async () => {
    const clip = await pickShortVideo(90);
    expect(ImagePicker.launchCameraAsync).toHaveBeenLastCalledWith(expect.objectContaining({ videoMaxDuration: 90 }));
    expect(clip?.durationSeconds).toBe(75);
  });

  it('takes a video from files or a cloud drive, and nothing when the person backs out', async () => {
    (askUploadSource as jest.Mock).mockResolvedValueOnce('files');
    await expect(pickShortVideo(90)).resolves.toMatchObject({ uri: 'file:///d.mp4', mimeType: 'video/mp4' });
    (askUploadSource as jest.Mock).mockResolvedValueOnce(null);
    await expect(pickShortVideo(90)).resolves.toBeNull();
  });
});
