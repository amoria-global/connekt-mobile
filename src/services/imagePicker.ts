/**
 * Cross-platform image picking (camera selfie + library), returning a shape
 * ready for multipart upload. On web, camera falls back to the library picker.
 */
import { Linking, Platform } from 'react-native';
import { Alert } from '@/components/ui/dialog';
import * as ImagePicker from 'expo-image-picker';
import { floorLabel, isBelowFloor, qualityMessage, screenAssets, type QualityPolicy } from './imageQuality';
import { readImageHeader } from './imageHeader';
import { firstBytes, pickFiles, MAX_UPLOAD_BYTES, type SkippedFile } from './pickFiles';
import { askUploadSource } from './uploadSource';

/** Pass a policy to refuse low-resolution photos on the device, before anything is uploaded. */
export type PickOptions = { policy?: QualityPolicy; /** JPEG quality 0 to 1 for the picked copy; the default 0.5 suits avatars, a card photo asks for more. */ quality?: number };

export type PickedImage = { uri: string; name: string; type: string };

/**
 * Uploads are rejected outright by the API unless the declared type is JPEG or
 * PNG, and an iPhone library pick reports `image/heic` — so a HEIC cover was
 * refused while the app reported nothing. `asset.mimeType` describes the
 * *source* photo, but every pick here goes through `quality`, which makes the
 * picker re-encode; the file it actually wrote is what the extension on
 * `asset.uri` says. Trust that, and fall back to JPEG (what the re-encode
 * produces) rather than a source type the server will not take.
 */
function mimeFor(uri: string, fallback?: string): string {
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  // Only keep the reported type when the API will accept it.
  if (fallback === 'image/png' || fallback === 'image/jpeg' || fallback === 'image/jpg') {
    return fallback;
  }
  return 'image/jpeg';
}

function toPicked(asset: ImagePicker.ImagePickerAsset): PickedImage {
  const type = mimeFor(asset.uri, asset.mimeType ?? undefined);
  const ext = type === 'image/png' ? 'png' : 'jpg';
  // Keep the filename's extension consistent with the type we declare — the
  // server builds the stored filename from it, and a .heic name would be
  // served to browsers that cannot render it.
  const base = (asset.fileName || asset.uri.split('/').pop() || 'photo').replace(/\.[^./]+$/, '');
  return { uri: asset.uri, name: `${base}.${ext}`, type };
}

/**
 * Walk the user to the system settings if the OS told us we can't ask
 * again. Without this prompt the camera tile silently does nothing on
 * a re-tap and looks broken.
 */
function promptOpenSettings(scope: 'camera' | 'photos') {
  Alert.alert(
    scope === 'camera' ? 'Camera access required' : 'Photo library access required',
    scope === 'camera'
      ? 'Connekyt needs the camera to take a picture. Enable it in Settings to continue.'
      : 'Connekyt needs photo library access to upload a picture. Enable it in Settings to continue.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open settings', onPress: () => Linking.openSettings().catch(() => undefined) },
    ],
  );
}

const JPEG_PNG = ['image/jpeg', 'image/png'];
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;

/**
 * Photos from the phone's files or a cloud drive, sent as they are. The gallery converts and shrinks what it hands over; a file is
 * whatever it is, so its first bytes decide, not its name.
 */
async function photosFromFiles(limit: number, policy?: QualityPolicy, webp = false): Promise<OriginalPick> {
  const { files, skipped } = await pickFiles(webp ? [...JPEG_PNG, 'image/webp'] : JPEG_PNG, { multiple: limit > 1 });
  const out: OriginalPick = { photos: [], skipped: [...skipped] };
  for (const f of files) {
    const refuse = (reason: string) => out.skipped.push({ name: f.name, reason });
    let header: ReturnType<typeof readImageHeader>;
    try {
      header = readImageHeader(firstBytes(f.file));
    } catch {
      refuse('Could not be read');
      continue;
    }
    const { kind, width, height } = header;
    if (kind === 'heic') refuse('HEIC photos cannot be sent as files. Choose it from the photo gallery, which converts it');
    else if (!kind || (kind === 'webp' && !webp)) refuse(webp ? 'Only JPEG, PNG or WebP photos can be added' : 'Only JPEG or PNG photos can be added');
    else if (policy && width > 0 && height > 0 && isBelowFloor(width, height, policy)) refuse(`Resolution too low (${width}x${height}), at least ${floorLabel(policy)} needed`);
    else if (out.photos.length >= limit) refuse(`Only ${limit} photo${limit === 1 ? '' : 's'} at a time`);
    else out.photos.push({ uri: f.uri, name: `${f.name.replace(/\.[^./]+$/, '') || 'photo'}.${kind}`, type: MIME[kind] });
  }
  return out;
}

function tellSkipped(skipped: SkippedFile[]) {
  if (!skipped.length) return;
  const shown = skipped.slice(0, 5).map((s) => `${s.name}: ${s.reason}.`);
  if (skipped.length > 5) shown.push(`And ${skipped.length - 5} more.`);
  Alert.alert(skipped.length === 1 ? 'Photo not added' : 'Some photos not added', shown.join('\n'));
}

/** One picture taken now with the back camera. */
async function photoFromCamera(opts: PickOptions): Promise<PickedImage | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    if (perm.canAskAgain === false) promptOpenSettings('camera');
    return null;
  }
  const res = await ImagePicker.launchCameraAsync({ quality: opts.quality ?? 0.5, mediaTypes: ['images'], cameraType: ImagePicker.CameraType.back });
  if (res.canceled || !res.assets?.length) return null;
  if (opts.policy) {
    const { rejected } = screenAssets(res.assets, opts.policy);
    if (rejected.length) {
      Alert.alert('Photo not added', qualityMessage(rejected, opts.policy));
      return null;
    }
  }
  return toPicked(res.assets[0]);
}

/** What every "upload a photo" button calls: asks where from (camera, gallery, files or a cloud drive), then picks one. */
export async function pickPhoto(opts: PickOptions & { camera?: boolean } = {}): Promise<PickedImage | null> {
  const source = await askUploadSource({ camera: opts.camera });
  if (source === 'library') return pickFromLibrary(opts);
  if (source === 'camera') return photoFromCamera(opts);
  if (source !== 'files') return null;
  const { photos, skipped } = await photosFromFiles(1, opts.policy);
  tellSkipped(skipped);
  return photos[0] ?? null;
}

/** The same question for several photos at once (album uploads). */
export async function pickPhotos(limit = 30, opts: PickOptions = {}): Promise<PickedImage[]> {
  const source = await askUploadSource();
  if (source === 'library') return pickMultipleFromLibrary(limit, opts);
  if (source === 'camera') {
    const shot = await photoFromCamera({ quality: 0.9, ...opts });
    return shot ? [shot] : [];
  }
  if (source !== 'files') return [];
  const { photos, skipped } = await photosFromFiles(limit, opts.policy);
  tellSkipped(skipped);
  return photos;
}

/** The gallery only. A button that says "upload" calls pickPhoto. */
export async function pickFromLibrary(opts: PickOptions = {}): Promise<PickedImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    if (perm.canAskAgain === false) promptOpenSettings('photos');
    return null;
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    quality: opts.quality ?? 0.5,
    mediaTypes: ['images'],
  });
  if (res.canceled || !res.assets?.length) return null;
  if (opts.policy) {
    const { ok, rejected } = screenAssets(res.assets, opts.policy);
    if (rejected.length) {
      Alert.alert('Photo not added', qualityMessage(rejected, opts.policy));
      return null;
    }
    return toPicked(ok[0]);
  }
  return toPicked(res.assets[0]);
}

/** Several photos from the gallery. Screens call pickPhotos. */
async function pickMultipleFromLibrary(limit = 30, opts: PickOptions = {}): Promise<PickedImage[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    if (perm.canAskAgain === false) promptOpenSettings('photos');
    return [];
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    quality: 0.9, // these are the photos clients pay for; 0.5 visibly damaged them
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });
  if (res.canceled || !res.assets?.length) return [];
  if (opts.policy) {
    const { ok, rejected } = screenAssets(res.assets, opts.policy);
    if (rejected.length) Alert.alert('Some photos not added', qualityMessage(rejected, opts.policy));
    return ok.map(toPicked);
  }
  return res.assets.map(toPicked);
}

export type OriginalPick = {
  photos: PickedImage[];
  /** Picked but not uploadable, with a reason the screen can show. */
  skipped: SkippedFile[];
};

const ORIGINAL_TYPES: Record<string, { type: string; ext: string }> = {
  jpg: { type: 'image/jpeg', ext: 'jpg' },
  jpeg: { type: 'image/jpeg', ext: 'jpg' },
  png: { type: 'image/png', ext: 'png' },
  webp: { type: 'image/webp', ext: 'webp' },
};

/**
 * Full-quality picks for work a photographer hands to another photographer
 * (album collaboration). Still the system photo picker on Android, which
 * Google Play requires: `legacy` stays off, so no storage permission is
 * involved. `quality: 1` makes expo-image-picker copy the original bytes
 * instead of re-encoding them. On iOS the compatible representation asks
 * Photos for a JPEG rather than HEIC.
 *
 * Unlike the compressed pickers above, nothing is re-encoded, so the file's
 * real type is kept. Types the server refuses (HEIC, for one) and files over
 * the upload limit come back in `skipped` instead of failing mid-upload.
 */
export async function pickOriginalPhotos(limit = 50, opts: PickOptions = { policy: 'delivery' }): Promise<OriginalPick> {
  const source = await askUploadSource();
  if (source === 'files') return photosFromFiles(limit, opts.policy, true);
  if (source === 'camera') {
    const shot = await photoFromCamera({ ...opts, quality: 1 });
    return { photos: shot ? [shot] : [], skipped: [] };
  }
  if (source !== 'library') return { photos: [], skipped: [] };
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    if (perm.canAskAgain === false) promptOpenSettings('photos');
    return { photos: [], skipped: [] };
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    quality: 1,
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    exif: false,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  });
  const out: OriginalPick = { photos: [], skipped: [] };
  if (res.canceled || !res.assets?.length) return out;
  for (const asset of res.assets) {
    const name = asset.fileName || asset.uri.split('/').pop() || 'photo';
    const ext = asset.uri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
    const known = ORIGINAL_TYPES[ext];
    if (!known) {
      out.skipped.push({ name, reason: 'Only JPEG, PNG or WebP photos can be submitted' });
      continue;
    }
    if (asset.fileSize && asset.fileSize > MAX_UPLOAD_BYTES) {
      out.skipped.push({ name, reason: 'Larger than 20 MB' });
      continue;
    }
    if (opts.policy && screenAssets([asset], opts.policy).rejected.length) {
      out.skipped.push({ name, reason: `Resolution too low (${asset.width}x${asset.height}), at least ${floorLabel(opts.policy)} needed` });
      continue;
    }
    const base = name.replace(/\.[^./]+$/, '');
    out.photos.push({ uri: asset.uri, name: `${base}.${known.ext}`, type: known.type });
  }
  return out;
}

/**
 * Launches the camera straight to the front-facing lens for a selfie.
 *
 *   • `mediaTypes: ['images']` is REQUIRED in expo-image-picker 17+ to
 *     prevent the OS from showing a "Photo or video?" chooser sheet
 *     (which the user was seeing as "a modal to upload picture").
 *   • If the device has no front camera (some low-end Androids), the
 *     OS falls back to the rear camera automatically.
 *   • Permission-denied paths now surface a "open settings" Alert
 *     instead of silently returning null — that turned a tap into a
 *     no-op which the user couldn't recover from.
 *   • Web has no camera API surface available, so we route to the
 *     library picker as before.
 */
export async function takeSelfie(): Promise<PickedImage | null> {
  if (Platform.OS === 'web') return pickFromLibrary();
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    if (perm.canAskAgain === false) promptOpenSettings('camera');
    return null;
  }
  const res = await ImagePicker.launchCameraAsync({
    quality: 0.5,
    mediaTypes: ['images'],
    cameraType: ImagePicker.CameraType.front,
  });
  if (res.canceled || !res.assets?.length) return null;
  return toPicked(res.assets[0]);
}

/**
 * Front-camera selfie as a JPEG data URL, for endpoints that take the image
 * inline in JSON (withdrawal face verification) rather than as multipart.
 * Same permission handling and web fallback as takeSelfie.
 */
export async function takeSelfieDataUrl(): Promise<{ uri: string; dataUrl: string } | null> {
  let res: ImagePicker.ImagePickerResult;
  if (Platform.OS === 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;
    res = await ImagePicker.launchImageLibraryAsync({ quality: 0.5, mediaTypes: ['images'], base64: true });
  } else {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      if (perm.canAskAgain === false) promptOpenSettings('camera');
      return null;
    }
    res = await ImagePicker.launchCameraAsync({
      quality: 0.5,
      mediaTypes: ['images'],
      cameraType: ImagePicker.CameraType.front,
      base64: true,
    });
  }
  const asset = res.canceled ? undefined : res.assets?.[0];
  if (!asset?.base64) return null;
  return { uri: asset.uri, dataUrl: `data:image/jpeg;base64,${asset.base64}` };
}

/**
 * Launches the camera straight to the rear-facing lens for document capture.
 */
export async function takeDocumentPhoto(): Promise<PickedImage | null> {
  if (Platform.OS === 'web') return pickFromLibrary();
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    if (perm.canAskAgain === false) promptOpenSettings('camera');
    return null;
  }
  const res = await ImagePicker.launchCameraAsync({
    quality: 0.7,
    mediaTypes: ['images'],
    cameraType: ImagePicker.CameraType.back,
  });
  if (res.canceled || !res.assets?.length) return null;
  return toPicked(res.assets[0]);
}

