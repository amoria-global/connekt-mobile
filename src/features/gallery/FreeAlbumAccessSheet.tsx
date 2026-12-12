/**
 * Switch a free album between private (access code, optionally emailed to one person) and public (anyone with the
 * link). The switch replaces the code or link, so the previous one stops working at once; the sheet says so before it
 * asks. The dashboard has the same control (FreeAlbumAccessPanel) on the album's send dialog.
 */
import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { changeFreeAlbumAccess } from '@/features/gallery/api';
import { compactSheet, fontSize, fontWeight, lightPalette, onFill, radii, spacing, useTheme } from '@/theme';

const NAVY = lightPalette.primary;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FreeAlbumAccessSheet({
  visible,
  onClose,
  albumId,
  mode,
  accessCode,
  recipientEmail,
  onChanged,
}: {
  visible: boolean;
  onClose: () => void;
  albumId: string;
  mode: 'PRIVATE' | 'PUBLIC';
  accessCode?: string;
  recipientEmail?: string;
  onChanged: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toPublic = mode === 'PRIVATE';
  const emailBad = !toPublic && email.trim() !== '' && !EMAIL_RE.test(email.trim());

  useEffect(() => {
    if (visible) {
      setEmail('');
      setError(null);
    }
  }, [visible]);

  const apply = async () => {
    if (busy || emailBad) return;
    setBusy(true);
    setError(null);
    try {
      await changeFreeAlbumAccess(albumId, toPublic ? 'PUBLIC' : 'PRIVATE', email);
      onChanged();
      onClose();
    } catch (e) {
      setError((e as { message?: string })?.message || 'Could not change the album access. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <GlassScrim onPress={onClose} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <GlassSheetHost style={[styles.sheet, { backgroundColor: colors.elevated, paddingBottom: spacing.lg + insets.bottom }]}>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
                Who can open this album
              </Text>
              <Text style={[styles.sub, { color: colors.textMuted }]}>
                {mode === 'PUBLIC'
                  ? 'Public: anyone with the link'
                  : recipientEmail
                    ? `Private: ${recipientEmail} only`
                    : accessCode
                      ? `Private: viewers need the access code ${accessCode}`
                      : 'Private: viewers need the access code'}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>

          <Text style={[styles.body, { color: colors.textSoft }]}>
            {toPublic
              ? 'Anyone with the new link will be able to view and download every photo, with no code or email. The current access code and any emailed invitation stop working, and the download limit and extra photo price are removed.'
              : 'The public link stops working right away, and a new 6-digit access code is created. Viewers will need that code. You can also send it to one person by email.'}
          </Text>

          {!toPublic ? (
            <>
              <Text style={[styles.label, { color: colors.text }]}>Send to one person by email (optional)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: emailBad ? colors.error : colors.stroke }]}
                value={email}
                onChangeText={setEmail}
                placeholder="client@example.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                testID="free-access-email"
              />
              {emailBad ? <Text style={{ color: colors.error, fontSize: fontSize.xs }}>Please enter a valid email address</Text> : null}
            </>
          ) : null}

          {error ? (
            <Text style={{ color: colors.error, fontSize: fontSize.sm }} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}

          <Pressable
            onPress={apply}
            disabled={busy || emailBad}
            style={[styles.btn, { backgroundColor: NAVY, opacity: busy || emailBad ? 0.6 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={toPublic ? 'Make public' : 'Make private'}
            testID="free-access-confirm"
          >
            <Text style={styles.btnText}>{busy ? 'Saving…' : toPublic ? 'Make public' : 'Make private'}</Text>
          </Pressable>
        </GlassSheetHost>
      </GlassScrim>
    </Modal>
  );
}

const styles = compactSheet({
  sheet: { padding: spacing.lg, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.xs },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  sub: { fontSize: fontSize.sm, marginTop: 2 },
  body: { fontSize: fontSize.sm, lineHeight: 20 },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  input: { borderWidth: 1, borderRadius: radii.md, paddingHorizontal: spacing.md, minHeight: 44, fontSize: fontSize.md },
  btn: { minHeight: 48, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: onFill, fontSize: fontSize.md, fontWeight: fontWeight.bold },
});
