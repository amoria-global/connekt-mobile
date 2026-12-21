import * as ImagePicker from 'expo-image-picker';
import { MAX_VIDEO_SECONDS, pickShortVideo } from './pickShortVideo';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file:///c.mp4', duration: 75000 }] })),
  launchImageLibraryAsync: jest.fn(),
}));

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
});
