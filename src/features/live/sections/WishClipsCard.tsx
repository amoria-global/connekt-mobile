import { useSay } from '@/features/wishes/Say';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '@/theme';
import { V } from '@/features/streams/viewer/viewerTheme';
import {
  anyRendering, loadClips, saveClip, shareClip, shuffleClips, sizeLabel, startClip,
  type Clip, type ClipFormat, type ClipsState, type FormatState,
} from '@/features/wishes/clips';
import { PillButton, SectionCard } from './shared';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { Clips: (require('@/next/live/Wishes') as typeof import('@/next/live/Wishes')).Clips, useAirWords: (require('@/next/live/words') as typeof import('@/next/live/words')).useAirWords } : null;

const FORMATS: Array<{ id: ClipFormat; label: string; hint: string }> = [
  { id: 'landscape', label: 'Landscape', hint: '16:9, for TV and computers' },
  { id: 'portrait', label: 'Portrait', hint: '9:16, for phones and Stories' },
];
const POLL_MS = 4000;

/**
 * Wish clips for the host: two 90 second slideshows of the event's card wishes with music, each a different random
 * pick, each downloadable or shareable (WhatsApp, a client, any app) in landscape and portrait. A format is made when asked for (a few minutes) and the card
 * keeps checking until it is ready. Same behavior and wording as the web (WishClipsPanel).
 */
export function WishClipsCard({ eventId, title }: { eventId: string; title: string }) {
  const say = useSay();
  const air = next?.useAirWords();
  const [state, setState] = useState<ClipsState | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await loadClips(eventId);
      if (!live.current) return;
      setState(next);
      setLoadFailed(false);
    } catch {
      if (live.current) setLoadFailed(true);
    }
  }, [eventId]);

  useEffect(() => {
    // Fetch on mount: the state is set after the await, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const waiting = state ? anyRendering(state) : false;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(t);
  }, [waiting, refresh]);

  const run = async (key: string, job: () => Promise<void>) => {
    setBusy(key);
    setNote(null);
    try {
      await job();
    } catch (e) {
      if (live.current) setNote(air?.bad ?? ((e as { message?: string })?.message || 'Something went wrong. Please try again.'));
    } finally {
      if (live.current) setBusy(null);
    }
  };

  const make = (clip: number, format: ClipFormat) =>
    run(`${clip}-${format}`, async () => {
      const next = await startClip(eventId, clip, format);
      if (live.current) setState(next);
    });

  const save = (clip: number, format: ClipFormat) =>
    run(`${clip}-${format}`, async () => {
      const result = await saveClip(eventId, title, clip, format);
      if (!live.current) return;
      setNote(result === 'photos' ? air?.kept ?? 'Saved to your photos.' : result === 'shared' ? air?.where ?? 'Choose where to keep the clip.' : air?.allow ?? 'Allow access to photos to save the clip.');
    });

  const share = (clip: number, format: ClipFormat) =>
    run(`${clip}-${format}-share`, async () => {
      const result = await shareClip(eventId, title, clip, format);
      if (live.current && result === 'unavailable') setNote(air?.noShare ?? 'Sharing is not available on this phone. Use Download instead.');
    });

  const pickNew = () =>
    run('shuffle', async () => {
      const next = await shuffleClips(eventId);
      if (live.current) setState(next);
    });

  const none = state !== null && state.cardWishes === 0;
  const anyMade = state?.clips.some((c) => c.created) ?? false;

  if (next) return <next.Clips state={state} lost={loadFailed} again={() => void refresh()} busy={busy} waiting={waiting} note={note} make={(c, f) => void make(c, f)} save={(c, f) => void save(c, f)} share={(c, f) => void share(c, f)} shuffle={() => void pickNew()} />;

  return (
    <SectionCard title={say('Wish clips')} subtitle={say('Two 90 second slideshows of your card wishes with music, each a different random pick.')}>
      {state === null && !loadFailed ? <Text style={s.note}>Loading your clips...</Text> : null}
      {loadFailed && state === null ? (
        <View style={s.gap}>
          <Text style={s.err} accessibilityRole="alert">Could not load the clips.</Text>
          <PillButton label="Try again" onPress={() => void refresh()} />
        </View>
      ) : null}
      {state && !state.available ? <Text style={s.note}>{say('Wish clips are not available right now. Please try again later.')}</Text> : null}
      {none && state?.available ? (
        <Text style={s.note}>{say('No card wishes yet. Clips use approved public card wishes, so approve a few and come back.')}</Text>
      ) : null}
      {state && state.available && !none
        ? state.clips.map((c) => <ClipBlock key={c.clip} clip={c} secondsTotal={state.clipSeconds} busy={busy} onMake={make} onSave={save} onShare={share} />)
        : null}
      {state && state.available && !none && anyMade ? (
        <PillButton label="Pick new random cards" icon="shuffle-outline" onPress={() => void pickNew()} disabled={busy !== null || waiting} />
      ) : null}
      {state && state.available && !none && state.cardWishes < 8 ? (
        <Text style={s.note}>
          With {state.cardWishes === 1 ? say('one card wish') : `${state.cardWishes} ${say('card wishes')}`}, the cards repeat and stay longer on screen. {say('More wishes make a richer clip.')}
        </Text>
      ) : null}
      {note ? (
        <Text style={s.note} accessibilityLiveRegion="polite">
          {note}
        </Text>
      ) : null}
    </SectionCard>
  );
}

function ClipBlock({ clip, secondsTotal, busy, onMake, onSave, onShare }: {
  clip: Clip;
  secondsTotal: number;
  busy: string | null;
  onMake: (clip: number, format: ClipFormat) => void;
  onSave: (clip: number, format: ClipFormat) => void;
  onShare: (clip: number, format: ClipFormat) => void;
}) {
  return (
    <View style={s.block}>
      <Text style={s.blockTitle}>
        Clip {clip.clip}
        <Text style={s.note}> · {secondsTotal} seconds · {clip.cardsShown} {clip.cardsShown === 1 ? 'card' : 'cards'}</Text>
      </Text>
      {FORMATS.map((f) => (
        <FormatRow
          key={f.id}
          label={f.label}
          hint={f.hint}
          state={clip.formats[f.id]}
          working={busy === `${clip.clip}-${f.id}`}
          sharing={busy === `${clip.clip}-${f.id}-share`}
          disabled={busy !== null}
          onMake={() => onMake(clip.clip, f.id)}
          onSave={() => onSave(clip.clip, f.id)}
          onShare={() => onShare(clip.clip, f.id)}
        />
      ))}
    </View>
  );
}

function FormatRow({ label, hint, state, working, sharing, disabled, onMake, onSave, onShare }: {
  label: string;
  hint: string;
  state: FormatState;
  working: boolean;
  sharing: boolean;
  disabled: boolean;
  onMake: () => void;
  onSave: () => void;
  onShare: () => void;
}) {
  const ready = state.status === 'READY';
  const making = state.status === 'RENDERING';
  const failed = state.status === 'FAILED';
  const detail = making
    ? 'Creating, this takes a few minutes. You can leave this screen open.'
    : failed
      ? (state.error ?? 'It could not be created.')
      : ready
        ? `${hint} · ${sizeLabel(state.bytes)}`
        : hint;
  if (ready) {
    return (
      <View style={s.formatReady}>
        <View style={s.formatText}>
          <Text style={s.formatLabel}>{label}</Text>
          <Text style={s.note}>{detail}</Text>
        </View>
        <View style={s.actions}>
          <PillButton label="Share" icon="share-social-outline" tone="primary" onPress={onShare} busy={sharing} disabled={disabled && !sharing} accessibilityLabel={`Share ${label.toLowerCase()} clip`} />
          <PillButton label="Download" icon="download-outline" onPress={onSave} busy={working} disabled={disabled && !working} accessibilityLabel={`Download ${label.toLowerCase()} clip`} />
        </View>
      </View>
    );
  }
  return (
    <View style={s.format}>
      <View style={s.formatText}>
        <Text style={s.formatLabel}>{label}</Text>
        <Text style={s.note}>{detail}</Text>
      </View>
      <PillButton
        label={making ? 'Creating' : failed ? 'Try again' : 'Create'}
        onPress={onMake}
        disabled={disabled || making}
        accessibilityLabel={`${failed ? 'Try again' : 'Create'} ${label.toLowerCase()} clip`}
      />
    </View>
  );
}

const s = StyleSheet.create({
  gap: { gap: 8 },
  block: { gap: 8, paddingVertical: 4 },
  blockTitle: { fontFamily: fonts.bold, fontSize: 15, color: V.text },
  format: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  formatReady: { gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  formatText: { flex: 1, gap: 2 },
  formatLabel: { fontFamily: fonts.semibold, fontSize: 14, color: V.text },
  note: { fontFamily: fonts.regular, fontSize: 12.5, color: V.textSoft },
  err: { fontFamily: fonts.regular, fontSize: 13, color: V.text },
});
