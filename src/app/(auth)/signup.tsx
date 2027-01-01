/**
 * Joining, one small question at a time, the same three as on the website (app/sign/Join.tsx there): a name, where to reach somebody, a password.
 * Every answer adds a piece to what hangs over the questions, so nobody has to count steps. All three questions stay mounted and the ones that
 * are not asked are only hidden, so going back loses nothing.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ReferralCodeField } from '@/features/referral/ReferralCodeField';
import { referralStrings } from '@/features/referral/referral';
import { Controller, useForm } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { AuthGlassLayout } from '@/features/auth/AuthGlassLayout';
import { Input } from '@/components/ui/Input';
import { usernameProblem } from '@/utils/publicName';
import { PhoneInput, type PhoneValue } from '@/components/ui/PhoneInput';
import { useSharedT } from '@/i18n/sharedStrings';
import { CUSTOMER_TYPES, isEmailRegistered, signup } from '@/features/auth/api';
import { goodPassword, Rules, sharpness } from '@/features/auth/stage/Rules';
import { kindOf, stageWords } from '@/features/auth/stage/words';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { AppleButton } from '@/features/auth/AppleButton';
import type { CustomerType } from '@/features/auth/types';
import { InviteNotice } from '@/features/workspace/InviteNotice';
import { useInvitePlan } from '@/features/workspace/useInvitePlan';
import { isApiError } from '@/store/auth';
import { spacing, radii, fontSize, fontWeight, makeStyles, useTheme, type Palette } from '@/theme';

const schema = z
  .object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    // Email is REQUIRED at registration, matching the web client. The backend
    // and schema still permit phone-only accounts (customers.email is nullable,
    // and login/recovery both resolve a phone) so EXISTING phone-only accounts
    // keep working — but no NEW account is created without an email.
    email: z
      .string()
      .trim()
      .min(1, 'Email is required')
      .email('Enter a valid email address'),
    // Phone lives OUTSIDE the schema: PhoneInput manages a PhoneValue in
    // local state (typed country-aware validation) and its digits are
    // injected at submit — see onSubmit.
    // Asked once: the eye beside it shows what was typed.
    password: z.string().min(8, 'Use at least 8 characters'),
  });

type FormValues = z.infer<typeof schema>;

export default function SignupScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { language, t, tr } = useSharedT();
  const params = useLocalSearchParams<{
    role?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    invite?: string;
    ref?: string;
  }>();
  // A workspace invitation the sign-up was opened for: it can only be claimed by an account with the invited address,
  // so that address is filled in and fixed. Only an invitation carried by the route counts, not one left in storage.
  const invite = useInvitePlan(params.invite, { useStored: false });

  /**
   * The role MUST arrive from `choose-role`. There is deliberately no fallback:
   * this used to default to 'Client', so any path that forgot to pass a role
   * silently created a Client account — invisible until the user could not find
   * their own features. A missing role now sends the user back to pick one.
   */
  /**
   * Arrives when Google authenticated someone with no account yet: the login
   * screen hands the verified profile to `choose-role`, which forwards it here
   * with the chosen role. Web does the same (`isGooglePreFilled`) and locks the
   * fields — Google already proved these, so retyping them invites typos and a
   * mismatched account.
   */
  const googlePrefill = Boolean(params.email);

  // An invitation is for photographers, so it sets the role itself when none was chosen.
  const role = (CUSTOMER_TYPES as string[]).includes(params.role ?? '')
    ? (params.role as CustomerType)
    : invite.id
      ? ('Photographer' as CustomerType)
      : null;
  const invitePlan = role === 'Photographer' ? invite.plan : null;
  const inviteLocksEmail = !!invitePlan?.lockEmail;

  useEffect(() => {
    if (role === null) router.replace('/login');
  }, [role, router]);
  const [serverError, setServerError] = useState<string | null>(null);
  // Optional photographer referral code or link, prefilled from the deep link (connekyt://join?ref=CODE).
  // A photographer's username: the name clients see on cards, search, chats and bookings.
  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState(typeof params.ref === 'string' ? params.ref : '');
  const [phoneValue, setPhoneValue] = useState<PhoneValue | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const TOTAL_STEPS = 3;
  // The keyboard's return key walks the form: Next moves to the following field, Done on the last one of a step
  // does what the button does.
  const lastNameRef = useRef<TextInput>(null);
  const usernameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const w = stageWords(language);
  // This email has an account: found before a password is asked for, not after it.
  const [taken, setTaken] = useState(false), [checking, setChecking] = useState(false);
  useEffect(() => { if (step === 1) return; const id = setTimeout(() => (step === 2 ? emailRef : passwordRef).current?.focus?.(), 120); return () => clearTimeout(id); }, [step]);

  const {
    control,
    handleSubmit,
    watch,
    trigger,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: params.firstName ?? '',
      lastName: params.lastName ?? '',
      email: params.email ?? '',
      password: '',
    },
  });

  useEffect(() => {
    if (!invitePlan || !invite.id) return;
    if (invitePlan.view === 'signup' && invitePlan.email) setValue('email', invitePlan.email);
    // The address already has a photographer account: sign in with it instead.
    else if (invitePlan.view === 'login') router.replace({ pathname: '/login', params: { invite: invite.id } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitePlan?.key]);

  const password = watch('password'), email = watch('email');
  useEffect(() => setTaken(false), [email]);
  const strong = goodPassword(password ?? '', true);

  /** Advance only when THIS step's fields are valid. */
  const goNext = async () => {
    setServerError(null);
    if (step === 1) {
      const ok = await trigger(['firstName', 'lastName']);
      if (role === 'Photographer') {
        const problem = usernameProblem(username.trim() || `${watch('firstName')} ${watch('lastName')}`.trim());
        setUsernameError(problem);
        if (problem) return;
      }
      if (ok) setStep(2);
      return;
    }
    if (step === 2) {
      const ok = await trigger(['email']);
      // Phone lives outside the zod schema: the country-aware kit owns it.
      setPhoneError(phoneValue?.isValid ? null : 'Enter a valid phone number');
      if (!ok || !phoneValue?.isValid || checking) return;
      if (!googlePrefill) {
        setChecking(true);
        // When the server cannot say, joining itself still decides.
        const known = await isEmailRegistered((watch('email') ?? '').trim()).catch(() => false).finally(() => setChecking(false));
        setTaken(known);
        if (known) return;
      }
      setStep(3);
    }
  };

  const goBack = () => {
    setServerError(null);
    if (step === 1) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/login');
      }
    } else {
      setStep((s) => (s === 3 ? 2 : 1));
    }
  };

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    // Fail safe rather than guessing: without a chosen role there is nothing
    // valid to register as, and defaulting is what created wrong-role accounts.
    if (role === null) {
      router.replace('/login');
      return;
    }
    // Phone is validated by the country-aware kit, not the zod schema.
    if (!phoneValue?.isValid) {
      setPhoneError('Enter a valid phone number');
      return;
    }
    try {
      const trimmedEmail = values.email?.trim() || undefined;
      // Wire format: full international digits, no '+' ("250788123456").
      // The old form sent bare national digits, which the backend assumed
      // were Rwandan — this fixes signups from every other country.
      const phoneDigits = phoneValue.digits;
      const { customerId, resendAt } = await signup({
        ...values,
        phone: phoneDigits,
        email: trimmedEmail,
        customerType: role,
        // their own name unless they chose another, so a card is never without one
        ...(role === 'Photographer' ? { preferredUsername: (username.trim() || `${values.firstName} ${values.lastName}`).trim().slice(0, 40) } : {}),
        ...(role === 'Photographer' && referralCode.trim() ? { referralCode: referralCode.trim() } : {}),
      });
      // Pass whichever channel the OTP was sent to so the verify screen can
      // show "sent to your email" vs "sent to your phone".
      router.push({
        pathname: '/verify-otp',
        params: { customerId, role, name: `${values.firstName} ${values.lastName}`.trim(), email: trimmedEmail ?? '', phone: phoneDigits, resendAt: resendAt ? String(resendAt) : '' },
      });
    } catch (err) {
      setServerError(isApiError(err) ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const submitForm = () => {
    // The Done key does what the button does, and the button is disabled until the password is acceptable.
    if (!strong || isSubmitting) return;
    // Surface the phone error alongside the schema errors even when other fields fail RHF validation.
    setPhoneError(phoneValue?.isValid ? null : 'Enter a valid phone number');
    void handleSubmit(onSubmit)();
  };

  // Google and Apple are for photographers too: their email is verified, so there is no code to enter, and the studio opens by itself after the
  // sign-in. Only a referral code needs the form, because the shortcut would lose it, and with it a friend's reward.
  // Nothing renders without a role — the effect above is already redirecting to
  // role selection. This also narrows `role` to CustomerType for everything
  // below, so no downstream path can be reached with a missing role.
  if (role === null) return null;

  const showGoogle = !(role === 'Photographer' && referralCode.trim());

  const kind = kindOf(role), [title, line] = step === 1 ? [w.name[0], w.name[1][role] ?? ''] : step === 2 ? w.reach : w.key;
  const social = step === 1 && showGoogle && !googlePrefill;

  return (
    <AuthGlassLayout
      make={{ kind, done: step - 1, name: `${watch('firstName') ?? ''} ${watch('lastName') ?? ''}`, sharp: sharpness(password ?? '') }}
      say={w.say[role]?.[step - 1] ?? ''}
      title={title}
      subtitle={line}
      onBack={goBack}
      eyebrow={<Text style={styles.role} accessibilityLabel={w.step(step, TOTAL_STEPS)}>{w.roles[role]?.[0]}</Text>}
    >
      {/* The quick way replaces the whole form, so it stands before it and only at the first question. */}
      {social ? (
        <>
          <GoogleButton mode="signup" label={t('continueWithGoogle')} customerType={role} />
          <AppleButton mode="signup" label={t('continueWithApple')} customerType={role} />
          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>{w.byHand}</Text>
            <View style={styles.line} />
          </View>
        </>
      ) : null}
      <View style={[styles.ask, step !== 1 && styles.away]}>
      {invitePlan ? <InviteNotice plan={invitePlan} /> : null}
      <View style={styles.row}>
        <View style={styles.col}>
          <Field
            control={control}
            name="firstName"
            label={t('firstName')}
            editable={!googlePrefill}
            textContentType="givenName"
            autoComplete="given-name"
            error={errors.firstName?.message}
            returnKeyType="next"
            onSubmitEditing={() => lastNameRef.current?.focus()}
          />
        </View>
        <View style={styles.col}>
          <Field
            control={control}
            name="lastName"
            label={t('lastName')}
            editable={!googlePrefill}
            textContentType="familyName"
            autoComplete="family-name"
            error={errors.lastName?.message}
            inputRef={lastNameRef}
            returnKeyType="next"
            onSubmitEditing={() => (role === 'Photographer' ? usernameRef.current?.focus() : void goNext())}
          />
        </View>
      </View>

      {role === 'Photographer' ? (
        <View style={styles.usernameBlock}>
          <Input
            label={w.seen}
            value={username}
            onChangeText={(v) => { setUsername(v); setUsernameError(null); }}
            placeholder={`${watch('firstName') ?? ''} ${watch('lastName') ?? ''}`.trim() || 'e.g. Lume Creatives'}
            autoCapitalize="none"
            autoComplete="nickname"
            maxLength={40}
            error={usernameError ?? undefined}
            ref={usernameRef}
            returnKeyType="next"
            onSubmitEditing={() => void goNext()}
          />
          <Text style={styles.terms}>
            {w.seenNote}
          </Text>
        </View>
      ) : null}
      </View>

      <View style={[styles.ask, step !== 2 && styles.away]}>
      <Field
        control={control}
        name="email"
        label={t('yourEmail')}
        editable={!googlePrefill && !inviteLocksEmail}
        textContentType="emailAddress"
        autoComplete="email"
        error={errors.email?.message}
        keyboardType="email-address"
        autoCapitalize="none"
        inputRef={emailRef}
        returnKeyType="done"
        onSubmitEditing={() => void goNext()}
      />

      {taken ? (
        <View style={styles.taken} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <Text style={styles.takenText}>{w.taken}</Text>
          <Button variant="outline" title={w.takenGo} onPress={() => router.replace({ pathname: '/login', params: { known: (watch('email') ?? '').trim() } })} />
        </View>
      ) : null}
      <PhoneInput
        glass
        label={t('phone')}
        defaultIso2="RW"
        onChange={(v) => {
          setPhoneValue(v);
          if (v.isValid) setPhoneError(null);
        }}
        error={phoneError ?? undefined}
      />

      </View>

      <View style={[styles.ask, step !== 3 && styles.away]}>
      <View>
        <Field
          control={control}
          name="password"
          label={t('passwordLabel')}
          textContentType="newPassword"
          autoComplete="new-password"
          error={errors.password?.message}
          secureTextEntry
          autoCapitalize="none"
          inputRef={passwordRef}
          returnKeyType="done"
          onSubmitEditing={submitForm}
        />
        <View style={styles.rules}><Rules value={password ?? ''} strong /></View>
      </View>

      {role === 'Photographer' ? (
        <View style={styles.referral}>
          <ReferralCodeField value={referralCode} onChange={setReferralCode} />
          <Text style={styles.termsLink} onPress={() => router.push('/referral-program')}>
            {referralStrings(language).field.policy}
          </Text>
        </View>
      ) : null}

      {/* Terms sit on the final step, next to the button that accepts them. */}
      <Text style={styles.terms}>
        {t('termsNoticePrefix')}{' '}
        <Text style={styles.termsLink} onPress={() => router.push('/terms-of-service')}>
          {t('termsOfServiceText')}
        </Text>{' '}
        {t('andText')}{' '}
        <Text style={styles.termsLink} onPress={() => router.push('/privacy-policy')}>
          {t('privacyPolicyText')}
        </Text>
        .
      </Text>
      </View>

      {serverError ? <Text style={styles.serverError} accessibilityRole="alert" accessibilityLiveRegion="polite">{tr(serverError)}</Text> : null}

      {step < TOTAL_STEPS ? (
        <Button title={t('continueText')} onPress={goNext} loading={checking} />
      ) : (
        <Button
          title={t('createAccountBtn')}
          onPress={submitForm}
          loading={isSubmitting}
          disabled={!strong}
        />
      )}

      {step === 1 && !invitePlan?.requireSignup ? (
        <Pressable
          style={styles.signInLine}
          onPress={() => router.replace('/login')}
          hitSlop={8}
        >
          <Text style={styles.signInText}>
            {t('alreadyMemberSignIn')}{' '}
            <Text style={styles.signInLink}>{t('logIn')}</Text>
          </Text>
        </Pressable>
      ) : null}

    </AuthGlassLayout>
  );
}

// ────── Form field wrapper (Controller boilerplate) ─────────────────────

type FieldProps = {
  control: ReturnType<typeof useForm<FormValues>>['control'];
  name: keyof FormValues;
  label: string;
  error?: string;
  keyboardType?: 'email-address' | 'phone-pad';
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences';
  placeholder?: string;
  /** iOS Keychain / Android autofill hints. Without these iOS neither offers
   *  saved credentials nor prompts to save a new one at signup. */
  textContentType?: React.ComponentProps<typeof Input>['textContentType'];
  autoComplete?: React.ComponentProps<typeof Input>['autoComplete'];
  /** Locked when Google already supplied and verified the value. */
  editable?: boolean;
  inputRef?: React.Ref<TextInput>;
  returnKeyType?: 'next' | 'done';
  onSubmitEditing?: () => void;
};

function Field({
  control,
  name,
  label,
  error,
  keyboardType,
  secureTextEntry,
  autoCapitalize,
  placeholder,
  textContentType,
  autoComplete,
  editable,
  inputRef,
  returnKeyType,
  onSubmitEditing,
}: FieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value } }) => (
        <Input
          glass
          label={label}
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          error={error}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          placeholder={placeholder}
          textContentType={textContentType}
          autoComplete={autoComplete}
          editable={editable}
          ref={inputRef}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          blurOnSubmit={returnKeyType === 'done'}
        />
      )}
    />
  );
}

const useStyles = makeStyles((c) => ({
  role: { color: c.textSoft, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  ask: { gap: spacing.lg },
  away: { display: 'none' },
  rules: { marginTop: spacing.md },
  taken: { gap: spacing.sm },
  takenText: { color: c.error, fontSize: fontSize.sm, fontWeight: fontWeight.bold },

  row: { flexDirection: 'row', gap: spacing.sm },
  col: { flex: 1 },

  terms: { fontSize: fontSize.sm, color: c.textMuted, lineHeight: 19 },
  termsLink: { color: c.primary, fontWeight: fontWeight.bold, textDecorationLine: 'underline' },

  referral: { gap: spacing.sm },
  usernameBlock: { gap: spacing.xs },
  serverError: { color: c.error, fontSize: fontSize.sm, textAlign: 'center' },

  signInLine: { alignSelf: 'center', paddingVertical: 2 },
  signInText: { color: c.textMuted, fontSize: fontSize.sm },
  signInLink: { color: c.primary, fontWeight: fontWeight.bold },

  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.sm,
  },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: c.border },
  dividerText: { color: c.textMuted, fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
}));
