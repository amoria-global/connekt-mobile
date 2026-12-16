import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { ActionButton, Card, Chip, ErrorNotice, SectionHeader, SkeletonCard } from '@/features/photographer/kit';
import {
  addExperience, addProject, fetchPresence, fetchSuggestions, listCategories, listCityNames,
  saveImportantDetails, uploadPhoto, type Category, type SummaryPresence,
} from '@/features/onboarding/api';
import { SuggestSelect, SuggestText } from '@/features/onboarding/SuggestField';
import {
  recentYears, setFor, workingAreaOptions, type SuggestionsPayload,
} from '@/features/onboarding/suggestions';
import { submitProfileForReview } from '@/features/profile/api';
import { useSharedT } from '@/i18n/sharedStrings';
import { pickFromLibrary, type PickedImage } from '@/services/imagePicker';
import { isApiError, useAuth } from '@/store/auth';
import { fonts, makeStyles, radii, spacing, useTheme } from '@/theme';

const LANGUAGES = [
  { code: 'EN', label: 'English' }, { code: 'FR', label: 'French' }, { code: 'RW', label: 'Kinyarwanda' },
  { code: 'SWA', label: 'Swahili' }, { code: 'SPA', label: 'Spanish' }, { code: 'CHI', label: 'Chinese' },
];
const STEPS = ['Location', 'Specialties', 'Photos', 'Project', 'Experience', 'Finish'] as const;
const INSTAGRAM = /^(https?:\/\/)?(www\.)?(instagram\.com\/)?[A-Za-z0-9._]{1,30}\/?(\?.*)?$/;

/**
 * The photographer profile wizard, the same six steps as the web. Dropdowns and tap-to-use suggestions
 * (from the backend, per specialty) replace typing, so a profile takes a few taps instead of a page of writing.
 */
export default function ProfileSetupScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { tr } = useSharedT();
  const router = useRouter();
  const user = useAuth((s) => s.user);

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [payload, setPayload] = useState<SuggestionsPayload | null>(null);
  const [presence, setPresence] = useState<SummaryPresence | null>(null);

  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [instagram, setInstagram] = useState('');
  const [freelancer, setFreelancer] = useState(true);
  const [companyName, setCompanyName] = useState('');
  const [tin, setTin] = useState('');
  const [specialtyIds, setSpecialtyIds] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [about, setAbout] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<PickedImage | null>(null);
  const [coverPhoto, setCoverPhoto] = useState<PickedImage | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projYear, setProjYear] = useState(String(new Date().getFullYear()));
  const [projDescription, setProjDescription] = useState('');
  const [projImage, setProjImage] = useState<PickedImage | null>(null);
  const [expPosition, setExpPosition] = useState('');
  const [expCompany, setExpCompany] = useState('');
  const [expLocation, setExpLocation] = useState('');
  const [expStartYear, setExpStartYear] = useState('');
  const [expEndYear, setExpEndYear] = useState('');
  const [expDescription, setExpDescription] = useState('');
  const [sent, setSent] = useState(false);
  const [resumed, setResumed] = useState(false);

  const lastAuto = useRef<Record<string, string>>({});

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let dead = false;
    Promise.all([listCategories(), listCityNames(), fetchSuggestions(), fetchPresence()])
      .then(([cats, cityNames, sug, pres]) => {
        if (dead) return;
        setCategories(cats);
        setCities(cityNames);
        setPayload(sug);
        setPresence(pres);
        setAddress((a) => a || pres.address);
        setAbout((a) => a || pres.about);
        setSpecialtyIds((l) => (l.length ? l : pres.specialtyIds));
        // Resume where they left off: details are saved once the specialties step is done, then each later step.
        if (pres.specialtyIds.length >= 2) {
          const at = !pres.hasProfilePhoto ? 2 : !pres.hasProject ? 3 : !pres.hasExperience ? 4 : 5;
          setStep(at);
          setResumed(true);
        }
        setLoadError(null);
        setLoading(false);
      })
      .catch((e) => {
        if (dead) return;
        setLoadError(isApiError(e) ? e.message : 'Could not load the profile setup.');
        setLoading(false);
      });
    return () => { dead = true; };
  }, [attempt]);
  const retry = () => { setLoading(true); setAttempt((n) => n + 1); };

  const chosenNames = useMemo(
    // In the order the photographer picked them, so the first pick leads the suggestions.
    () => specialtyIds.map((id) => categories.find((c) => c.id === id)?.name).filter((n): n is string => !!n),
    [categories, specialtyIds],
  );
  const set = useMemo(() => setFor(payload, chosenNames), [payload, chosenNames]);

  // Same rule as the web: fill with the first suggestion while a field is empty or still the earlier untouched suggestion.
  useEffect(() => {
    const fill = (key: string, cur: string, put: (v: string) => void, first: string | undefined) => {
      if (!first) return;
      if (cur === '' || cur === lastAuto.current[key]) {
        if (cur !== first) put(first);
        lastAuto.current[key] = first;
      }
    };
    fill('about', about, setAbout, set.about[0]);
    fill('projTitle', projTitle, setProjTitle, set.projectTitles[0]);
    fill('projDescription', projDescription, setProjDescription, set.projectDescriptions[0]);
    fill('expPosition', expPosition, setExpPosition, set.experienceRoles[0]);
    fill('expDescription', expDescription, setExpDescription, set.experienceDescriptions[0]);
    fill('expCompany', expCompany, setExpCompany, payload?.experienceCompanies[0]);
    fill('expLocation', expLocation, setExpLocation, city || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, payload, city]);

  const pickCity = (c: string) => {
    setCity(c);
    if (c && (address === '' || address === lastAuto.current.address)) {
      const next = workingAreaOptions(c)[0];
      setAddress(next);
      lastAuto.current.address = next;
    }
  };

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const pick = async (put: (p: PickedImage) => void, quality = 0.7) => {
    const img = await pickFromLibrary({ quality });
    if (img) put(img);
  };

  const fail = (e: unknown, fallback: string) => setError(isApiError(e) ? e.message : fallback);

  const next = async () => {
    setError(null);
    if (step === 0) {
      if (!city && cities.length > 0) return setError('Please choose the city you are based in');
      if (!address.trim()) return setError('Please choose where you work');
      const ig = instagram.trim().replace(/^@/, '');
      if (ig && !INSTAGRAM.test(ig)) return setError('That Instagram does not look right. Use @yourname or instagram.com/yourname, or leave it empty.');
      if (!freelancer && !companyName.trim()) return setError('Please enter your company name');
      if (!freelancer && !tin.trim()) return setError('Please enter your TIN number');
      return setStep(1);
    }
    if (step === 1) {
      if (specialtyIds.length < 2) return setError('Please select at least two specialties');
      if (languages.length === 0) return setError('Please select at least one spoken language');
      setBusy(true);
      try {
        const ig = instagram.trim().replace(/^@/, '');
        await saveImportantDetails({
          firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', phone: user?.phone ?? '',
          about: about.trim(), address: address.trim(), specialtyIds, spokenLanguages: languages,
          businessType: freelancer ? 'Freelancer' : 'Registered Company',
          ...(freelancer ? {} : { organizationName: companyName.trim(), taxId: tin.trim() }),
          ...(ig ? { instagramHandle: ig } : {}),
          ...(city ? { city } : {}),
        });
        setStep(2);
      } catch (e) { fail(e, 'Could not save your details.'); } finally { setBusy(false); }
      return;
    }
    if (step === 2) {
      if (!profilePhoto && !presence?.hasProfilePhoto) return setError('Please add a profile photo');
      setBusy(true);
      try {
        if (profilePhoto) { await uploadPhoto('profile', profilePhoto); setProfilePhoto(null); setPresence((p) => (p ? { ...p, hasProfilePhoto: true } : p)); }
        if (coverPhoto) { await uploadPhoto('cover', coverPhoto); setCoverPhoto(null); }
        setStep(3);
      } catch (e) { fail(e, 'Could not upload the photo.'); } finally { setBusy(false); }
      return;
    }
    if (step === 3) {
      if (!projTitle.trim()) return setError('Please choose a project title');
      if (projDescription.trim().length < 10) return setError('Please write a short description of the project');
      setBusy(true);
      try {
        if (!presence?.hasProject) {
          await addProject({ title: projTitle.trim(), description: projDescription.trim(), year: projYear }, projImage);
          setPresence((p) => (p ? { ...p, hasProject: true } : p));
        }
        setStep(4);
      } catch (e) { fail(e, 'Could not save the project.'); } finally { setBusy(false); }
      return;
    }
    if (step === 4) {
      if (!expPosition.trim()) return setError('Please choose your role');
      if (!expCompany.trim()) return setError('Please choose where you worked');
      if (expDescription.trim().length < 50) return setError('Please write at least a short paragraph (50+ characters) about this role');
      setBusy(true);
      try {
        if (!presence?.hasExperience) {
          await addExperience({
            position: expPosition.trim(), company: expCompany.trim(), location: expLocation.trim(),
            startDate: expStartYear ? `${expStartYear}-01` : '', endDate: expEndYear ? `${expEndYear}-12` : '',
            description: expDescription.trim(),
          });
          setPresence((p) => (p ? { ...p, hasExperience: true } : p));
        }
        setStep(5);
      } catch (e) { fail(e, 'Could not save the experience.'); } finally { setBusy(false); }
    }
  };

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      await submitProfileForReview();
      setSent(true);
    } catch (e) { fail(e, 'Could not send your profile.'); } finally { setBusy(false); }
  };

  // Say where the person is whenever the step changes, and read each error aloud, since a banner alone is silent on iOS.
  useEffect(() => {
    if (!loading) AccessibilityInfo.announceForAccessibility(tr(`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`));
  }, [step, loading, tr]);
  useEffect(() => {
    if (error) AccessibilityInfo.announceForAccessibility(tr(error));
  }, [error, tr]);

  const years = useMemo(() => recentYears(new Date().getFullYear(), 15), []);

  if (loading) {
    return (
      <Screen>
        <View style={styles.scroll}>
          <SkeletonCard height={56} />
          <SkeletonCard height={180} />
          <SkeletonCard height={120} />
        </View>
      </Screen>
    );
  }
  if (loadError) {
    return (
      <Screen>
        <View style={styles.center}><ErrorNotice message={loadError} onRetry={retry} /></View>
      </Screen>
    );
  }

  const photoTile = (img: PickedImage | null, existing: boolean, onPick: () => void, label: string) => (
    <Pressable style={styles.photo} onPress={onPick} accessibilityRole="button" accessibilityLabel={label}>
      {img ? <Image source={{ uri: img.uri }} style={styles.photoImg} /> : (
        <View style={styles.photoEmpty}>
          <Ionicons name={existing ? 'checkmark-circle' : 'image-outline'} size={26} color={existing ? colors.success : colors.textMuted} />
          <Text style={styles.hint}>{existing ? tr('Already added. Tap to change.') : tr(label)}</Text>
        </View>
      )}
    </Pressable>
  );

  return (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View accessibilityRole="progressbar" accessibilityLabel={`${tr('Step')} ${step + 1} / ${STEPS.length}`} style={styles.dots}>
            {STEPS.map((s, i) => <View key={s} style={[styles.dot, i <= step && styles.dotOn]} />)}
          </View>
          <SectionHeader flush title={tr(`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`)} />
          {step === 0 ? (
            <Text style={styles.hint}>{tr('About 3 minutes. Most answers are pre-filled for you to confirm, and your progress is saved, so you can leave and come back.')}</Text>
          ) : null}
          {resumed && step > 1 ? <Text style={styles.hint}>{tr('Welcome back. We saved your earlier answers, so you continue where you left off.')}</Text> : null}
          {error ? <ErrorNotice flush message={tr(error)} /> : null}

          <Card style={styles.card}>
            {step === 0 ? (
              <>
                <SuggestSelect label="City you are based in" required value={city} onChange={pickCity} options={cities} placeholder="Choose your city" />
                <SuggestSelect label="Where do you work?" required value={address} onChange={setAddress}
                  options={workingAreaOptions(city)} placeholder="Choose your working area" typePlaceholder="e.g. Kigali, Rwanda" />
                <Input label="Instagram (optional)" value={instagram} onChangeText={setInstagram} autoCapitalize="none" autoCorrect={false}
                  autoComplete="off" textContentType="none" keyboardType="url" returnKeyType="next"
                  placeholder="@yourstudio or instagram.com/yourstudio" />
                <Text style={styles.label}>{tr('Business type *')}</Text>
                <View style={styles.chips}>
                  <Chip label="Freelancer" selected={freelancer} onPress={() => setFreelancer(true)} />
                  <Chip label="Registered Company" selected={!freelancer} onPress={() => setFreelancer(false)} />
                </View>
                {!freelancer ? (
                  <>
                    <Input label="Company name *" value={companyName} onChangeText={setCompanyName} autoComplete="organization" textContentType="organizationName" returnKeyType="next" placeholder="e.g. Studio Kigali Ltd" />
                    <Input label="TIN (Tax Identification Number) *" value={tin} onChangeText={setTin} keyboardType="number-pad" autoComplete="off" textContentType="none" returnKeyType="done" placeholder="e.g. 123456789" />
                  </>
                ) : null}
              </>
            ) : null}

            {step === 1 ? (
              <>
                <Text style={styles.label}>{tr('Specialties * (pick at least two)')}</Text>
                <View style={styles.chips}>
                  {categories.map((c) => (
                    <Chip key={c.id} label={c.name} selected={specialtyIds.includes(c.id)} onPress={() => setSpecialtyIds((l) => toggle(l, c.id))} />
                  ))}
                </View>
                <Text style={styles.label}>{tr('Languages you speak * (pick at least one)')}</Text>
                <View style={styles.chips}>
                  {LANGUAGES.map((l) => (
                    <Chip key={l.code} label={l.label} selected={languages.includes(l.code)} onPress={() => setLanguages((x) => toggle(x, l.code))} />
                  ))}
                </View>
                <SuggestText label="About you" optional value={about} onChange={setAbout} suggestions={set.about}
                  placeholder="Tell clients about your experience and style" />
              </>
            ) : null}

            {step === 2 ? (
              <>
                <Text style={styles.label}>{tr('Profile photo *')}</Text>
                {photoTile(profilePhoto, !!presence?.hasProfilePhoto, () => void pick(setProfilePhoto), 'Choose a profile photo')}
                <Text style={styles.label}>{tr('Cover photo (optional)')}</Text>
                {photoTile(coverPhoto, false, () => void pick(setCoverPhoto, 0.8), 'Choose a cover photo')}
              </>
            ) : null}

            {step === 3 ? (
              presence?.hasProject ? (
                <Text style={styles.hint}>{tr('You already added a sample project. You can add more from your profile.')}</Text>
              ) : (
                <>
                  <SuggestSelect label="Project title" required value={projTitle} onChange={setProjTitle}
                    options={set.projectTitles} placeholder="Choose a project" typePlaceholder="e.g. Bella & Eric's Wedding" />
                  <SuggestSelect label="Year" required value={projYear} onChange={setProjYear} options={years} placeholder="Choose the year" />
                  <SuggestText label="Description" required value={projDescription} onChange={setProjDescription}
                    suggestions={set.projectDescriptions} placeholder="What was the brief? Where was it?" />
                  <Text style={styles.label}>{tr('Cover image (optional)')}</Text>
                  {photoTile(projImage, false, () => void pick(setProjImage, 0.8), 'Choose a cover image')}
                </>
              )
            ) : null}

            {step === 4 ? (
              presence?.hasExperience ? (
                <Text style={styles.hint}>{tr('You already added your experience. You can add more from your profile.')}</Text>
              ) : (
                <>
                  <SuggestSelect label="Role / position" required value={expPosition} onChange={setExpPosition}
                    options={set.experienceRoles} placeholder="Choose your role" typePlaceholder="e.g. Lead Photographer" />
                  <SuggestSelect label="Company / studio" required value={expCompany} onChange={setExpCompany}
                    options={payload?.experienceCompanies ?? []} placeholder="Choose where you worked" typePlaceholder="e.g. Studio Kigali" />
                  <SuggestSelect label="Location" value={expLocation} onChange={setExpLocation} options={cities} placeholder="Choose a city" typePlaceholder="e.g. Kigali, Rwanda" />
                  <SuggestSelect label="From year (optional)" value={expStartYear} onChange={setExpStartYear} options={years} placeholder="Choose a year" />
                  <SuggestSelect label="To year (optional, empty if you still work there)" value={expEndYear} onChange={setExpEndYear} options={years} placeholder="Choose a year" />
                  <SuggestText label="What did you do?" required value={expDescription} onChange={setExpDescription}
                    suggestions={set.experienceDescriptions} minHint={50} placeholder="Describe the work, kinds of shoots, scale, results" />
                </>
              )
            ) : null}

            {step === 5 ? (
              sent ? (
                <>
                  <Ionicons name="checkmark-circle" size={32} color={colors.success} />
                  <Text style={styles.title}>{tr('Your profile is with our team')}</Text>
                  <Text style={styles.hint}>{tr('We review it, then it goes public. You can keep editing from your profile.')}</Text>
                </>
              ) : (
                <>
                  <Text style={styles.title}>{tr('Last step: your packages')}</Text>
                  <Text style={styles.hint}>
                    {presence && presence.packageCount > 0
                      ? tr(`You have ${presence.packageCount} package(s). You can add more or send your profile now.`)
                      : tr('Upload your price list and we build your packages for you, or add them later.')}
                  </Text>
                  <ActionButton label="Add packages" icon="pricetags-outline" variant="secondary" onPress={() => router.push('/packages' as Href)} />
                </>
              )
            ) : null}
          </Card>
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 && !sent ? (
            <ActionButton label="Back" variant="tertiary" disabled={busy} onPress={() => { setError(null); setStep(step - 1); }} />
          ) : null}
          {sent ? (
            <ActionButton label="Done" variant="primary" onPress={() => router.replace('/(tabs)/profile' as Href)} />
          ) : step < 5 ? (
            <ActionButton label="Continue" variant="primary" busy={busy} onPress={() => void next()} />
          ) : (
            <ActionButton label="Send my profile for review" variant="primary" busy={busy} onPress={() => void submit()} />
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingVertical: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  dots: { flexDirection: 'row', gap: 6, paddingHorizontal: spacing.lg },
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: c.stroke },
  dotOn: { backgroundColor: c.link },
  card: { gap: spacing.md },
  label: { color: c.textSoft, fontSize: 13, fontFamily: fonts.medium },
  hint: { color: c.textMuted, fontSize: 13, lineHeight: 18, fontFamily: fonts.regular },
  title: { color: c.text, fontSize: 18, fontFamily: fonts.display },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photo: { height: 120, borderRadius: radii.md, borderWidth: 1, borderStyle: 'dashed', borderColor: c.stroke, overflow: 'hidden' },
  photoImg: { width: '100%', height: '100%' },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  footer: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
}));
