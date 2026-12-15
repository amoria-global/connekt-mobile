import { useState } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthGlassLayout, useAuthLinkStyles } from '@/features/auth/AuthGlassLayout';
import { useLanguage } from '@/store/language';
import { forgotPassword } from '@/features/auth/api';
import { isApiError } from '@/store/auth';
import { looksLikePhone, recoveryIdentifierKind } from '@/features/auth/recoveryIdentifier';
import { spacing, radii, makeStyles, useTheme } from '@/theme';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const links = useAuthLinkStyles();
  const router = useRouter();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [resent, setResent] = useState(false);

  const onSubmit = async () => {
    setError(null);
    const value = email.trim();
    if (recoveryIdentifierKind(value) === 'invalid') {
      setError(t('invalidEmailOrPhone'));
      return;
    }
    setSubmitting(true);
    try {
      await forgotPassword(value);
      setSent(true);
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const onResend = async () => {
    setResent(false);
    try {
      await forgotPassword(email.trim());
      setResent(true);
    } catch {
      // keep the success screen; a transient resend failure is non-blocking
    }
  };

  // A phone-only account gets a code by SMS, not a link: say so, and take the person to where the code goes.
  const byPhone = looksLikePhone(email.trim());
  if (sent) {
    return (
      <AuthGlassLayout
        title={byPhone ? t('recoverySmsSentTitle') : t('checkYourEmail')}
        subtitle={byPhone ? t('recoverySmsSent', { phone: email.trim() }) : t('resetLinkSent', { email: email.trim() })}
        centered
        eyebrow={
          <View style={styles.iconCircle}>
            <Ionicons name={byPhone ? 'chatbubble-ellipses-outline' : 'mail-outline'} size={28} color={colors.primary} />
          </View>
        }
      >
        {byPhone ? (
          <Button
            title={t('enterRecoveryCode')}
            onPress={() => router.replace(`/reset-password?email=${encodeURIComponent(email.trim())}` as Href)}
          />
        ) : null}
        {byPhone ? (
          <Pressable onPress={() => router.replace('/login')} style={links.linkRow} hitSlop={8}>
            <Text style={links.link}>{t('backToSignIn')}</Text>
          </Pressable>
        ) : (
          <Button title={t('backToSignIn')} onPress={() => router.replace('/login')} />
        )}
        <Pressable onPress={onResend} style={links.linkRow} hitSlop={8}>
          <Text style={links.link}>{resent ? t('sentAgainCheck') : t('sendAgain')}</Text>
        </Pressable>
      </AuthGlassLayout>
    );
  }

  return (
    <AuthGlassLayout
      title={t('forgotPassword')}
      subtitle={t('forgotPasswordInstructionAny')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
    >
      <Input
        glass
        label={t('emailOrPhone')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="username"
        textContentType="username"
        keyboardType="default"
        error={error ?? undefined}
      />

      <Button title={t('sendResetLink')} onPress={onSubmit} loading={submitting} />

      <Pressable onPress={() => router.back()} style={links.linkRow} hitSlop={8}>
        <Text style={links.link}>{t('backToSignIn')}</Text>
      </Pressable>
    </AuthGlassLayout>
  );
}

const useStyles = makeStyles((c) => ({
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: c.tint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
}));
