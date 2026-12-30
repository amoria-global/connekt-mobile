/**
 * Records, or picks, a short clip for a video wish (90 seconds) or a video message in the live chat (one minute, the
 * default): recorded now, from the gallery, or from the phone's files and cloud drives. Returns null when the person
 * backs out. Recording opens the video studio with its colours and effects (features/studio), and the phone's own camera where that cannot open.
 * `tell` is what the studio may write on the cards and at the end: the event, the sender's name, their words.
 * The limits match the web's recorders, and the server measures every clip itself.
 */
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from '@/components/ui/dialog';
import { pickFiles } from '@/services/pickFiles';
import { askUploadSource } from '@/services/uploadSource';
import { openStudio, type StudioTell } from '@/features/studio/studio';

export const MAX_VIDEO_SECONDS = 60;

export type PickedVideo = { uri: string; name: string; mimeType: string; durationSeconds?: number };

/** iOS cannot show the last step (the agreement) while the camera or the picker is still sliding away. */
const settle = () => new Promise((done) => setTimeout(done, 450));

export async function pickShortVideo(maxSeconds: number = MAX_VIDEO_SECONDS, tell: StudioTell = {}): Promise<PickedVideo | null> {
  const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['videos'], videoMaxDuration: maxSeconds, quality: 0.7 };
  const source = await askUploadSource({ kind: 'video' });
  if (!source) return null;
  if (source === 'files') {
    const { files, skipped } = await pickFiles(['video/*']);
    if (skipped.length) Alert.alert('Video not added', `${skipped[0].name}: ${skipped[0].reason}.`);
    if (!files.length) return null;
    if (Platform.OS === 'ios') await settle();
    const f = files[0];
    return { uri: f.uri, name: f.name, mimeType: f.type || 'video/mp4' };
  }
  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const made = await openStudio(tell, maxSeconds);
    if (made !== 'camera') {
      if (made && Platform.OS === 'ios') await settle();
      return made;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera access required', 'Allow the camera in your phone settings, or choose a video from your gallery or files.');
      return null;
    }
    result = await ImagePicker.launchCameraAsync(OPTIONS);
  } else {
    result = await ImagePicker.launchImageLibraryAsync(OPTIONS);
  }
  if (result.canceled || !result.assets?.length) return null;
  if (Platform.OS === 'ios') await settle();
  const a = result.assets[0];
  // expo-image-picker reports the length in milliseconds. A library clip can be longer than the camera's cap.
  const durationSeconds = typeof a.duration === 'number' && a.duration > 0 ? Math.round(a.duration / 1000) : undefined;
  return { uri: a.uri, name: a.fileName ?? `wish-${Date.now()}.mp4`, mimeType: a.mimeType ?? 'video/mp4', durationSeconds };
}
