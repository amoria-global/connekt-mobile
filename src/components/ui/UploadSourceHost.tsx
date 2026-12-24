import { useEffect } from 'react';
import { ActionSheetIOS, Modal, Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { useSharedT } from '@/i18n/sharedStrings';
import { useSourceRequest, type SourceRequest, type UploadSource } from '@/services/uploadSource';
import { fontSize, fontWeight, makeStyles, radii, spacing, useTheme } from '@/theme';

type Option = { source: UploadSource; icon: 'camera-outline' | 'videocam-outline' | 'images-outline' | 'folder-open-outline'; title: string; hint: string };

export function optionsFor({ kind, camera }: Pick<SourceRequest, 'kind' | 'camera'>): Option[] {
  const shoot: Option =
    kind === 'video'
      ? { source: 'camera', icon: 'videocam-outline', title: 'Record a video', hint: 'Use the camera now' }
      : { source: 'camera', icon: 'camera-outline', title: 'Take a photo', hint: 'Use the camera now' };
  return [
    ...(camera ? [shoot] : []),
    { source: 'library', icon: 'images-outline', title: 'Photo gallery', hint: 'Photos and videos on this phone' },
    { source: 'files', icon: 'folder-open-outline', title: 'Files and cloud storage', hint: 'Phone files, Google Drive and more' },
  ];
}

/** Draws the "where from?" question of askUploadSource(). Mounted once, in the root layout. */
export function UploadSourceHost() {
  const styles = useStyles();
  const { scheme, colors } = useTheme();
  const { tr } = useSharedT();
  const insets = useSafeAreaInsets();
  const request = useSourceRequest((s) => s.request);

  useEffect(() => {
    useSourceRequest.setState((s) => ({ hosts: s.hosts + 1 }));
    return () => {
      useSourceRequest.getState().request?.answer(null);
      useSourceRequest.setState((s) => ({ hosts: s.hosts - 1 }));
    };
  }, []);

  // iOS cannot open one of our sheets over another that is already up (a wish, a profile editor). The system's own sheet can.
  useEffect(() => {
    if (Platform.OS !== 'ios' || !request) return;
    const options = optionsFor(request);
    ActionSheetIOS.showActionSheetWithOptions(
      { title: tr('Add from'), options: [...options.map((o) => tr(o.title)), tr('Cancel')], cancelButtonIndex: options.length, userInterfaceStyle: scheme },
      (i) => request.answer(options[i]?.source ?? null),
    );
    // Asked once per request; a language or theme change must not ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  if (Platform.OS === 'ios' || !request) return null;
  const close = () => request.answer(null);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <GlassScrim style={styles.backdrop} onPress={close} accessibilityLabel={tr('Cancel')}>
        <GlassSheetHost style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <Text style={styles.title} accessibilityRole="header">{tr('Add from')}</Text>
          {optionsFor(request).map((o) => (
            <Pressable
              key={o.source}
              onPress={() => request.answer(o.source)}
              accessibilityRole="button"
              accessibilityLabel={tr(o.title)}
              accessibilityHint={tr(o.hint)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.icon}><Ionicons name={o.icon} size={22} color={colors.primary} /></View>
              <View style={styles.words}>
                <Text style={styles.name}>{tr(o.title)}</Text>
                <Text style={styles.hint}>{tr(o.hint)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSoft} />
            </Pressable>
          ))}
          <Pressable onPress={close} accessibilityRole="button" style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
            <Text style={styles.cancelText}>{tr('Cancel')}</Text>
          </Pressable>
        </GlassSheetHost>
      </GlassScrim>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { justifyContent: 'flex-end' },
  sheet: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: spacing.sm },
  title: { color: c.text, fontSize: fontSize.lg, fontWeight: fontWeight.extrabold, marginBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64, paddingHorizontal: spacing.md, borderRadius: radii.lg, backgroundColor: c.well, borderWidth: 1, borderColor: c.stroke },
  icon: { width: 42, height: 42, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tint },
  words: { flex: 1, gap: 2 },
  name: { color: c.text, fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  hint: { color: c.textSoft, fontSize: fontSize.xs },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: c.textSoft, fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  pressed: { opacity: 0.8 },
}));
