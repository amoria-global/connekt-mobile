import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { fonts } from '@/theme';
import { V } from '@/features/streams/viewer/viewerTheme';
import { saveVideo } from '@/features/wishes/saveVideo';
import type { Wish } from '@/features/wishes/types';
import { PillButton } from './shared';

/** Download, beside Watch: the host keeps the video of a guest. What became of it stands below the button. */
export function SaveVideo({ eventId, wish }: { eventId: string; wish: Wish }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);
  const save = async () => {
    setBusy(true);
    setNote('');
    try {
      const r = await saveVideo(eventId, wish);
      if (live.current) setNote(r === 'photos' ? 'The video is in your photos.' : r === 'denied' ? 'Allow access to your photos to keep the video.' : '');
    } catch (e) {
      if (live.current) setNote(e instanceof Error ? e.message : 'The video could not be downloaded. Please try again.');
    } finally {
      if (live.current) setBusy(false);
    }
  };
  return (
    <>
      <PillButton label="Download" icon="download-outline" onPress={() => void save()} busy={busy} accessibilityLabel={`Download the video from ${wish.authorName}`} />
      {note ? <Text style={s.note} accessibilityLiveRegion="polite">{note}</Text> : null}
    </>
  );
}

const s = StyleSheet.create({ note: { flexBasis: '100%', fontFamily: fonts.regular, fontSize: 12.5, color: V.textSoft } });
