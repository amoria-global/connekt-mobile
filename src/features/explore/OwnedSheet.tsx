/**
 * What a buyer has: "I already bought this" (the unlock code from a receipt) and the paid screen that opens right
 * after a purchase. Same library either way: the originals and full clips, each with Save to Photos, a Save all, the
 * time left on the links, and the unlock code to keep. Allowed in every build (consuming what you already own), and it
 * says nothing about where to buy.
 * Photos open from their viewing link; a clip is downloaded once to the phone and played from there, so watching it
 * and saving it spend one download between them.
 */
import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as FileSystem from 'expo-file-system/legacy';
import { Sheet } from '@/components/ui/Sheet';
import { GhostButton, PrimaryButton } from '@/components/ui/Button';
import { InsetField } from '@/components/ui/Input';
import { copyText } from '@/utils/copyText';
import { useLanguage } from '@/store/language';
import { fonts, fontSize, makeStyles, radii, spacing, useTheme } from '@/theme';
import { recoverByEmail, unlockByCode, type Unlocked, type UnlockedItem } from './api';
import { saveLinkToPhotos, type SaveOutcome } from './saveToPhotos';
import { timeLeft } from './titles';

const linkOf = (it: UnlockedItem) => (it.mediaType === 'PHOTO' ? it.viewUrl : it.downloadUrl);
const fileOf = (it: UnlockedItem) => `connekyt-${it.id}.${it.mediaType === 'PHOTO' ? 'jpg' : 'mp4'}`;

export function OwnedSheet({ onClose, initialCode = '', onUnlocked }: { onClose: () => void; initialCode?: string; onUnlocked?: (lib: Unlocked) => void }) {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useStyles();
  const fresh = initialCode.trim().length >= 4; // arrived from a purchase: show the paid screen straight away
  const [code, setCode] = useState(initialCode);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [library, setLibrary] = useState<Unlocked | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<{ a: number; b: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  const open = async () => {
    setBusy(true); setError('');
    try { const lib = await unlockByCode(code); setLibrary(lib); setNow(Date.now()); onUnlocked?.(lib); }
    catch (e) { setError((e as { status?: number }).status === 429 ? t('explore_tooMany') : t('explore_codeInvalid')); }
    finally { setBusy(false); }
  };
  // Once, with the code the purchase just gave.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (fresh) void open(); }, []);
  useEffect(() => {
    if (!library) return;
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, [library]);

  const recover = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError(t('explore_emailInvalid')); return; }
    setBusy(true); setError('');
    try { await recoverByEmail(email.trim()); setNote(t('explore_recoverSent')); } catch { setError(t('explore_errorBody')); } finally { setBusy(false); }
  };

  const report = (r: SaveOutcome) => { setNote(r === 'denied' ? t('explore_needPhotosAccess') : r === 'failed' ? t('explore_errorBody') : ''); };
  const saveOne = async (it: UnlockedItem) => {
    const url = linkOf(it);
    if (!url) return;
    setError(''); setNote('');
    const r = await saveLinkToPhotos(url, fileOf(it));
    if (r === 'saved') { setDone(d => ({ ...d, [it.id]: true })); setNote(t('explore_saved2')); } else report(r);
  };
  const saveAll = async () => {
    if (!library) return;
    const todo = library.items.filter(i => linkOf(i) && !done[i.id]);
    setError(''); setNote('');
    let ok = 0;
    let bad: SaveOutcome | null = null;
    for (let i = 0; i < todo.length; i++) {
      setProgress({ a: i + 1, b: todo.length });
      const r = await saveLinkToPhotos(linkOf(todo[i]) as string, fileOf(todo[i]));
      if (r === 'saved') { ok++; setDone(d => ({ ...d, [todo[i].id]: true })); } else { bad = r; if (r === 'denied') break; }
    }
    setProgress(null);
    if (!bad) setNote(t('explore_savedCount').replace('{n}', String(ok)));
    else if (bad === 'denied') setNote(t('explore_needPhotosAccess'));
    else setNote(t('explore_savedSome').replace('{a}', String(ok)).replace('{b}', String(todo.length)));
  };
  const watch = async (it: UnlockedItem) => {
    if (!it.downloadUrl) return;
    setBusy(true); setError('');
    try {
      const target = `${FileSystem.cacheDirectory}connekyt-${it.id}.mp4`;
      const res = await FileSystem.downloadAsync(it.downloadUrl, target);
      if (res.status !== 200) throw new Error('not ready');
      setPlaying(res.uri);
    } catch { setError(t('explore_errorBody')); } finally { setBusy(false); }
  };
  const copy = async () => {
    const r = await copyText(code.trim().toUpperCase());
    if (r === 'copied') { setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  const left = library?.viewExpiresAt ? library.viewExpiresAt - now : null;
  const expired = left !== null && left <= 0;
  const saveable = library ? library.items.filter(i => linkOf(i)) : [];
  const allDone = saveable.length > 0 && saveable.every(i => done[i.id]);

  const footer = !library
    ? (fresh && busy ? undefined : <PrimaryButton title={t('explore_unlock')} loading={busy} disabled={code.trim().length < 4} onPress={() => void open()} />)
    : expired ? <PrimaryButton title={t('explore_unlock')} loading={busy} onPress={() => void open()} />
    : saveable.length > 0 ? (
      <PrimaryButton
        title={progress ? t('explore_saving').replace('{a}', String(progress.a)).replace('{b}', String(progress.b)) : allDone ? t('explore_savedItem') : t('explore_saveAll')}
        loading={!!progress} disabled={allDone} onPress={() => void saveAll()} />
    ) : undefined;

  return (
    <Sheet title={library && fresh ? (library.items.length > 1 ? t('explore_itemsYours').replace('{n}', String(library.items.length)) : t('explore_paidTitle')) : t('explore_alreadyBought')} onClose={onClose} busy={busy || !!progress} footer={footer}>
      {!library && (
        <View style={styles.stack}>
          <Text style={styles.hint}>{t('explore_codeHint')}</Text>
          <InsetField value={code} onChangeText={(v: string) => { setCode(v); setError(''); }} placeholder="ABCD1234" autoCapitalize="characters" autoCorrect={false} />
          <Text style={styles.sub}>{t('explore_recoverTitle')}</Text>
          <Text style={styles.hint}>{t('explore_recoverBody')}</Text>
          <InsetField value={email} onChangeText={(v: string) => { setEmail(v); setError(''); }} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
          <GhostButton title={t('explore_sendLink')} disabled={busy} onPress={() => void recover()} />
        </View>
      )}
      {library && (
        <View style={styles.stack}>
          {fresh && (
            <View style={styles.hero}>
              <View style={styles.tick}><Ionicons name="checkmark" size={30} color={colors.success} /></View>
              <Text style={styles.heroSub}>{library.items.length > 1 ? t('explore_oneCheckout') : t('explore_paidSub')}</Text>
            </View>
          )}
          {left !== null && (
            <View style={[styles.clock, expired && styles.clockOut]} accessibilityLiveRegion="polite">
              <Ionicons name="time-outline" size={18} color={expired ? colors.accent : colors.text} />
              <View style={{ flex: 1 }}>
                <Text style={styles.clockMain}>{expired ? t('explore_linksExpired') : t('explore_expiresIn').replace('{t}', timeLeft(left))}</Text>
                {!expired && library.maxDownloads ? <Text style={styles.hint}>{t('explore_downloadsLeft').replace('{n}', String(library.maxDownloads))}</Text> : null}
              </View>
            </View>
          )}
          {library.items.length === 0 && <Text style={styles.hint}>{t('explore_libraryEmpty')}</Text>}
          {library.items.map(it => (
            <View key={it.id} style={styles.item}>
              {it.thumbnailUrl ? <Image source={{ uri: it.thumbnailUrl }} style={styles.thumb} contentFit="cover" /> : <View style={styles.thumb} />}
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name} numberOfLines={1}>{it.title || (it.mediaType === 'VIDEO' ? t('explore_clip') : t('explore_photo'))}</Text>
                <View style={styles.actions}>
                  {done[it.id]
                    ? <View style={styles.doneRow}><Ionicons name="checkmark-circle" size={16} color={colors.success} /><Text style={styles.doneText}>{t('explore_savedItem')}</Text></View>
                    : <GhostButton title={it.mediaType === 'VIDEO' ? t('explore_saveClip') : t('explore_saveToPhone')} disabled={expired || !!progress} onPress={() => void saveOne(it)} />}
                  {it.mediaType === 'VIDEO' && <GhostButton title={t('explore_openLibrary')} disabled={expired || busy} onPress={() => void watch(it)} />}
                </View>
              </View>
            </View>
          ))}
          {playing && <LocalClip uri={playing} />}
          {library.zipUrl ? <GhostButton title={t('explore_zip')} disabled={expired} onPress={() => void Linking.openURL(library.zipUrl)} /> : null}
          <View style={styles.codeBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.hint}>{t('explore_yourCode')}</Text>
              <Text style={styles.code} selectable>{code.trim().toUpperCase()}</Text>
            </View>
            <Pressable onPress={() => void copy()} accessibilityRole="button" hitSlop={8} style={styles.copyBtn}>
              <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={16} color={colors.text} />
              <Text style={styles.copyText}>{copied ? t('explore_copied') : t('explore_copy')}</Text>
            </Pressable>
          </View>
        </View>
      )}
      {note ? <Text style={styles.hint} accessibilityLiveRegion="polite">{note}</Text> : null}
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
    </Sheet>
  );
}

function LocalClip({ uri }: { uri: string }) {
  const styles = useStyles();
  const player = useVideoPlayer(uri, p => { p.play(); });
  return <VideoView player={player} style={styles.clip} contentFit="contain" nativeControls />;
}

const useStyles = makeStyles((c) => ({
  stack: { gap: spacing.md },
  hint: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.sm },
  sub: { color: c.text, fontFamily: fonts.bold, fontSize: fontSize.md },
  error: { color: c.accent, fontFamily: fonts.medium, fontSize: fontSize.sm, marginTop: spacing.sm },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  tick: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: c.successBg },
  heroSub: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.sm, textAlign: 'center' },
  clock: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radii.lg, backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  clockOut: { borderColor: c.accent },
  clockMain: { color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  item: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: radii.md, backgroundColor: c.surfaceMuted },
  name: { color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  actions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', alignItems: 'center' },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  doneText: { color: c.success, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  clip: { width: '100%', aspectRatio: 16 / 9, borderRadius: radii.lg, backgroundColor: c.surfaceMuted },
  codeBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radii.lg, backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  code: { color: c.text, fontFamily: fonts.display, fontSize: 22, letterSpacing: 2 },
  copyBtn: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  copyText: { color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
}));
