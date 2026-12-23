/**
 * Records, or picks, a short clip for a video wish (90 seconds) or a video message in the live chat (one minute, the
 * default): the camera first, the library when the camera is refused or cancelled. Returns null when the person backs
 * out. The limits match the web's recorders.
 */
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export const MAX_VIDEO_SECONDS = 60;

export type PickedVideo = { uri: string; name: string; mimeType: string; durationSeconds?: number };

export async function pickShortVideo(maxSeconds: number = MAX_VIDEO_SECONDS): Promise<PickedVideo | null> {
  const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['videos'], videoMaxDuration: maxSeconds, quality: 0.7 };
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  let result: ImagePicker.ImagePickerResult;
  if (perm.granted) {
    result = await ImagePicker.launchCameraAsync(OPTIONS);
    if (result.canceled) result = await ImagePicker.launchImageLibraryAsync(OPTIONS);
  } else {
    result = await ImagePicker.launchImageLibraryAsync(OPTIONS);
  }
  if (result.canceled || !result.assets?.length) return null;
  // iOS cannot show the last step (the agreement) while the camera is still sliding away.
  if (Platform.OS === 'ios') await new Promise((done) => setTimeout(done, 450));
  const a = result.assets[0];
  // expo-image-picker reports the length in milliseconds. A library clip can be longer than the camera's cap.
  const durationSeconds = typeof a.duration === 'number' && a.duration > 0 ? Math.round(a.duration / 1000) : undefined;
  return { uri: a.uri, name: a.fileName ?? `wish-${Date.now()}.mp4`, mimeType: a.mimeType ?? 'video/mp4', durationSeconds };
}
