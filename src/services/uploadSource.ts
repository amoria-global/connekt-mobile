import { Platform } from 'react-native';
import { create } from 'zustand';

/** Where something to upload comes from. `files` is the phone's own file browser, which also reaches Google Drive, iCloud and the like. */
export type UploadSource = 'camera' | 'library' | 'files';
export type SourceRequest = { kind: 'photo' | 'video'; camera: boolean; answer: (source: UploadSource | null) => void };

export const useSourceRequest = create<{ request: SourceRequest | null; hosts: number }>(() => ({ request: null, hosts: 0 }));

/**
 * Asks where to upload from (UploadSourceHost draws the question). Every upload button used to open the gallery and nothing else.
 * The web's own file dialog already offers everything, and without a host there is nobody to ask, so both go straight to the library.
 */
export function askUploadSource({ kind = 'photo', camera = true }: { kind?: 'photo' | 'video'; camera?: boolean } = {}): Promise<UploadSource | null> {
  const { request, hosts } = useSourceRequest.getState();
  if (Platform.OS === 'web' || hosts === 0) return Promise.resolve('library');
  request?.answer(null);
  return new Promise((resolve) => {
    const answer = (source: UploadSource | null) => {
      if (useSourceRequest.getState().request?.answer === answer) useSourceRequest.setState({ request: null });
      resolve(source);
    };
    useSourceRequest.setState({ request: { kind, camera, answer } });
  });
}
