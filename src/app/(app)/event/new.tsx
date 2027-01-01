import { useCallback, useEffect, useState } from 'react';
import { MoneyInput } from '@/components/ui/MoneyInput';
import { priceError, sanitizePriceInput, usePaymentLimit } from '@/features/payments/paymentLimits';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { WishInvitesField } from '@/features/wishes/WishInvitesField';
import { useScrollToKey } from '@/features/events/useScrollToKey';
import { AttendanceField } from '@/features/events/AttendanceField';
import { invitesOn, wishInvitesError } from '@/features/wishes/wishInvites';
import { FieldError, invalidFieldStyle } from '@/components/ui/FieldError';
import { parsePhone } from '@/lib/phoneKit';
import {
  attendanceFromSaved,
  firstInvalidField,
  locationPayload,
  maxGuestsPayload,
  validateEventForm,
  type AttendanceChoice,
  type RequiredFieldKey,
} from '@/features/events/eventFormRules';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Alert } from '@/components/ui/dialog';
import { confirmYear } from '@/features/events/farFutureDate';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { TimeField } from '@/components/ui/TimeField';
import { createEvent, getEvent, listEventCategories, updateEvent, uploadEventPhoto } from '@/features/events/api';
import { HandoffCheckoutSheet } from '@/features/payments/HandoffCheckoutSheet';
import {
  getPhotographer,
  type Photographer,
  type PhotographerPackage,
} from '@/features/photographers/api';
import { usePhotographerPages } from '@/features/photographers/usePhotographerPages';
import { useAsync } from '@/hooks/useAsync';
import { pickPhoto, type PickedImage } from '@/services/imagePicker';
import { isApiError, useAuth } from '@/store/auth';
import { useRole } from '@/features/auth/role';
import { showCoverageChoice, showSelfStreamLink } from '@/features/events/coverage';
import { SelfStreamLink } from '@/features/hosting/SelfStreamLink';
import { listCurrencies, type Currency } from '@/features/reference/api';
import { getGeoLocations, getGeoPricing } from '@/features/geopricing/api';
import { LocationRulesField, type LocationsStatus } from '@/features/geopricing/LocationRulesField';
import {
  OPEN_RULE_HINT,
  hasOpenDraft,
  ruleErrorIndex,
  ruleKey,
  toPayload,
  type GeoLocation,
  type LocationRule,
  type RuleDraft,
} from '@/features/geopricing/locationRules';
import { spacing, radii, fontSize, fontWeight, makeStyles, useTheme } from '@/theme';
import { formatPrice } from '@/utils/format';
import { useCurrency } from '@/store/currency';

import { useLanguage } from '@/hooks/useLanguage';
import { translate, type TranslationKey } from '@/i18n/translations';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { NEXT } from '@/next/shell/flag';
import { useHouseRules } from '@/features/deal/contractFirst';
import { useMakeWords } from '@/next/words/make';
import { sortCategories } from '@/features/hosting/hostFlow';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { EventForm: (require('@/next/make/EventForm') as typeof import('@/next/make/EventForm')).default } : null;
const tr = (k: TranslationKey) => translate(useLanguage.getState().language, k);

/**
 * The values the form holds. Which of them are required is decided in one place, `eventFormRules`, which also drives the
 * Create button and the inline errors. Required fields are always in the main form. "More options (optional)" holds only
 * fields the server treats as optional, so collapsing it can never block Create.
 */
type FormValues = {
  title: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime?: string;
  venueName: string;
  address: string;
  city: string;
  country: string;
  price?: string;
  maxGuests?: string;
  organizer?: string;
  description?: string;
};


export default function NewEventScreen() {
  useLanguage();
  // Re-render when the display currency changes (formatPrice reads the store).
  useCurrency((s) => s.currency);
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { isCoordinator, isPhotographer } = useRole();
  const user = useAuth((s) => s.user);
  const params = useLocalSearchParams<{
    photographerId?: string;
    photographerName?: string;
    packageId?: string;
    amount?: string;
    currency?: string;
    editId?: string;
  }>();

  const amount = params.amount ? Number(params.amount) : undefined;
  const isBooking = !!params.photographerId;
  const isEditing = !!params.editId;

  const [serverError, setServerError] = useState<string | null>(null);
  const [payEventId, setPayEventId] = useState<string | null>(null);
  const [cover, setCover] = useState<PickedImage | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [existingCover, setExistingCover] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  // Wish invites: no default on a new event, so the choice is required before it can be saved.
  const [wishInvites, setWishInvites] = useState<boolean | null>(null);
  // Errors stay hidden until the first tap on Create, then follow the form live as the person fixes each field.
  const [showErrors, setShowErrors] = useState(false);
  // How guests attend: no default on a new event, so the choice is required (see eventFormRules).
  const [attendance, setAttendance] = useState<AttendanceChoice | null>(null);
  // An edited event's saved location is one joined string, so venue and city cannot be told apart until it is retyped.
  const [legacyLocation, setLegacyLocation] = useState(false);
  // Cheaper together: what each of a group saves on the ticket of an organizer's event.
  const [group, setGroup] = useState('0');
  const groupSize = useHouseRules(!!next && isCoordinator).streaming?.groupSize ?? 5;
  const [hasWho, setHasWho] = useState(false);
  const [touched, setTouched] = useState(false);
  const words = useMakeWords().event;
  const { scrollRef, onScroll, holder, input, scrollTo } = useScrollToKey<RequiredFieldKey>();

  // Optional, non-text controls
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [escrow, setEscrow] = useState<'50' | '70' | '100'>('50');

  // Currencies & Geo-pricing (Coordinator role parity)
  const currencies = useAsync(useCallback(() => listCurrencies(), []));
  const [selectedCurrency, setSelectedCurrency] = useState<string>(params.currency || 'RWF');
  const [currencyId, setCurrencyId] = useState<string>('');
  // The minimum fee is per currency and comes from the backend, so a USD 4 fee is judged as USD.
  const feeLimit = usePaymentLimit(selectedCurrency);

  // Location rules travel with the event and are saved with it. `rulesLoaded` is false on an edit until the saved
  // rules have been read, so a failed read never wipes them (the payload then leaves them untouched).
  const [geoRules, setGeoRules] = useState<LocationRule[]>([]);
  const [rulesLoaded, setRulesLoaded] = useState<boolean>(!params.editId);
  const [geoDraft, setGeoDraft] = useState<RuleDraft | null>(null);
  const [showGeoPricing, setShowGeoPricing] = useState<boolean>(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoRuleErrors, setGeoRuleErrors] = useState<Record<number, string>>({});
  const [geoLocations, setGeoLocations] = useState<GeoLocation[]>([]);
  const [geoLocationsStatus, setGeoLocationsStatus] = useState<LocationsStatus>('loading');

  // In-form photographer + package assignment (skipped when arriving via a booking link)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState<'photographer' | 'package'>('photographer');
  const [selPhotog, setSelPhotog] = useState<{ id: string; name: string } | null>(null);
  const [selPackage, setSelPackage] = useState<PhotographerPackage | null>(null);
  const [pkgs, setPkgs] = useState<PhotographerPackage[]>([]);
  const [pkgLoading, setPkgLoading] = useState(false);

  const categories = useAsync(useCallback(() => listEventCategories(), []));
  const photographers = usePhotographerPages(!isBooking);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isSubmitting, isDirty },
  } = useForm<FormValues>({
    defaultValues: {
      title: '',
      category: isCoordinator ? 'Entertainment' : '',
      eventDate: '',
      startTime: '',
      endTime: '',
      venueName: '',
      address: '',
      city: '',
      // The country of the phone number on the profile; empty when it cannot be told.
      country: parsePhone(user?.phone ?? '').country?.name ?? '',
      price: '',
      maxGuests: '',
      organizer: `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim(),
      description: '',
    },
  });

  const serverEntertainment = (categories.data ?? []).find(
    (c) => c.toLowerCase() === 'entertainment',
  );
  const entertainmentCategory = serverEntertainment || 'Entertainment';

  useEffect(() => {
    if (isCoordinator && !params.editId) {
      setValue('category', entertainmentCategory);
    }
  }, [isCoordinator, params.editId, entertainmentCategory, setValue]);

  // A photographer creates an event through Host an event, the one screen for it, so any other way in lands there.
  useEffect(() => {
    if (isPhotographer && !params.editId) router.replace('/host/new' as never);
  }, [isPhotographer, params.editId, router]);

  // Prefill when editing an existing event.
  const hhmm = (t?: string) => {
    if (!t) return '';
    const m = t.match(/(\d{1,2}):(\d{2})/);
    return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
  };
  useEffect(() => {
    if (!params.editId) return;
    let active = true;
    (async () => {
      try {
        const ev = await getEvent(params.editId!, isCoordinator);
        if (!active) return;
        setExistingCover(ev.coverImage ?? null);
        // Pull every editable field from the server, not just title/
        // date/time/venue. Previously price, maxGuests, organizer, tags
        // and visibility were silently cleared on each edit — the user
        // had to retype them or lose them on save.
        reset({
          title: ev.title ?? '',
          category: ev.category ?? '',
          eventDate: (ev.eventDate ?? '').slice(0, 10),
          startTime: hhmm(ev.startTime),
          endTime: hhmm(ev.endTime),
          venueName: ev.location ?? '',
          address: '',
          city: '',
          country: '',
          price: ev.price != null ? String(ev.price) : '',
          maxGuests: ev.maxGuests != null ? String(ev.maxGuests) : '',
          organizer:
            ev.organizer ?? `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim(),
          description: ev.description ?? '',
        });
        // Preselect the saved mode, and keep the saved location as one string until the person retypes it.
        setAttendance(attendanceFromSaved(ev.attendanceMode, ev.location));
        setLegacyLocation(!!ev.location);
        // The saved value; an event from before the setting reads as on.
        setWishInvites(invitesOn(ev.allowWishInvites));
        if (ev.currency) {
          setSelectedCurrency(ev.currency);
        }
        if (ev.tags?.length) setTags(ev.tags);
        setGroup(String(ev.groupDiscountPercentage ?? 0));
        setHasWho(!!ev.photographerId);
        if (ev.eventVisibility === 'PRIVATE' || ev.eventVisibility === 'PUBLIC') {
          setVisibility(ev.eventVisibility);
        }
        // Open the "more settings" reveal automatically when the
        // existing event uses any of those values, so the user can see
        // (and edit) the data that's actually on the record.
        if (ev.maxGuests != null || (ev.tags?.length ?? 0) > 0 || ev.description || ev.organizer) {
          setShowMore(true);
        }

        // The event's saved location rules, read into the field. A failed read leaves them unloaded and unsent.
        if (params.editId) {
          try {
            const geoConfig = await getGeoPricing(params.editId);
            if (active) {
              setGeoRules(
                (geoConfig?.rules ?? []).map((r) => ({
                  key: ruleKey(r.scopeType, r.scopeValue),
                  id: r.id,
                  scopeType: r.scopeType,
                  scopeValue: r.scopeValue,
                  label: r.scopeValue,
                  action: r.action,
                  price: r.action === 'BLOCK' ? undefined : r.price,
                  currencyId: r.currencyId,
                  currencyCode: r.currencyAbbreviation,
                })),
              );
              setRulesLoaded(true);
              if ((geoConfig?.rules?.length ?? 0) > 0) setShowGeoPricing(true);
            }
          } catch {
            // rulesLoaded stays false: the save leaves the saved rules as they are
          }
        }
      } catch {
        // leave the form empty; the user can still edit
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.editId, isCoordinator]);

  const pickCover = async () => {
    const img = await pickPhoto({ policy: 'cover' });
    if (img) {
      setCover(img);
      setCoverError(null);
    }
  };

  const addTag = () => {
    const t = tagInput.trim().replace(/^#/, '');
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput('');
  };

  const choosePhotographer = async (p: Photographer) => {
    setSelPhotog({ id: p.id, name: p.name });
    setSelPackage(null);
    setPickerStep('package');
    setPkgLoading(true);
    try {
      const detail = await getPhotographer(p.id);
      setPkgs(detail.packages ?? []);
    } catch {
      setPkgs([]);
    } finally {
      setPkgLoading(false);
    }
  };

  const clearAssignment = () => {
    setSelPhotog(null);
    setSelPackage(null);
    setPkgs([]);
  };

  const hasPackage = !!params.packageId || !!selPackage;
  // Location rules apply to a streamed event: a coordinator's, or one the host streams themselves.
  const geoEnabled = isCoordinator || visibility === 'PRIVATE';

  const currenciesList: { id: string; code: string; name?: string }[] =
    currencies.data && currencies.data.length > 0
      ? currencies.data
      : [
          { id: 'cur-rwf', code: 'RWF' },
          { id: 'cur-usd', code: 'USD' },
          { id: 'cur-eur', code: 'EUR' },
        ];
  // The price fields hold the currency inside the amount field (MoneyInput); it takes ids, this form keeps the code.
  const moneyCurrencies = currenciesList.map((c) => ({ id: c.id, code: c.code, name: c.name ?? c.code }));
  const selectedMoneyId = moneyCurrencies.find((c) => c.code === selectedCurrency)?.id ?? '';
  const pickMoneyCurrency = (id: string) => {
    const c = moneyCurrencies.find((x) => x.id === id);
    if (!c) return;
    setSelectedCurrency(c.code);
    setCurrencyId(c.id);
  };

  // The countries and continents come from the server, the one list every client uses.
  const loadGeoLocations = useCallback(() => {
    setGeoLocationsStatus('loading');
    getGeoLocations()
      .then((list) => {
        setGeoLocations([...list.countries, ...list.continents]);
        setGeoLocationsStatus('ready');
      })
      .catch(() => setGeoLocationsStatus('error'));
  }, []);
  useEffect(() => {
    if (showGeoPricing && geoLocationsStatus === 'loading' && geoLocations.length === 0) loadGeoLocations();
  }, [showGeoPricing, geoLocationsStatus, geoLocations.length, loadGeoLocations]);

  // A saved rule only knows its code; show the place's name once the list is here.
  useEffect(() => {
    if (geoLocations.length === 0) return;
    setGeoRules((prev) =>
      prev.map((r) => {
        const hit = geoLocations.find((l) => l.scopeType === r.scopeType && l.code === r.scopeValue);
        return hit && hit.name !== r.label ? { ...r, label: hit.name } : r;
      }),
    );
  }, [geoLocations]);

  const changeGeoRules = (next: LocationRule[]) => {
    setGeoRules(next);
    setGeoMessage(null);
    setGeoRuleErrors({});
  };

  const live = watch();
  const hasCover = !!cover || !!(isEditing && existingCover);
  // A fee problem only counts where the fee field is on screen: a private (self-streamed) event.
  const livePrice = live.price ? Number(sanitizePriceInput(live.price, selectedCurrency, feeLimit)) || 0 : 0;
  const liveFeeMsg = livePrice > 0 ? priceError(String(livePrice), selectedCurrency, feeLimit) : null;
  const feeProblem =
    visibility === 'PRIVATE' && (livePrice <= 0 || liveFeeMsg)
      ? (liveFeeMsg ?? 'A private event needs a live stream fee.')
      : null;
  const rules = validateEventForm(
    {
      hasCover,
      title: live.title ?? '',
      category: live.category ?? '',
      eventDate: live.eventDate ?? '',
      startTime: live.startTime ?? '',
      attendance,
      venueName: live.venueName ?? '',
      city: live.city ?? '',
      wishInvites,
    },
    { legacyLocation, priceError: feeProblem },
  );
  const canCreate = Object.keys(rules).length === 0;
  const shown = showErrors ? rules : {};

  const submit = () => {
    setServerError(null);
    setShowErrors(true);
    // Required fields are never inside "More options", so an error never needs it opened: scroll to the first one.
    const first = firstInvalidField(rules);
    if (first) {
      if (first === 'cover') scrollRef.current?.scrollTo({ y: 0, animated: true });
      else scrollTo(first);
      return;
    }
    void handleSubmit(onSubmit)();
  };

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    if (wishInvitesError(wishInvites) || !attendance) return;
    // A cover photo is required to create; on edit the existing one is kept.
    if (!cover && !(isEditing && existingCover)) {
      setCoverError('A cover photo is required');
      return;
    }

    if (!(await confirmYear(values.eventDate))) return;

    const priceNum = values.price ? Number(sanitizePriceInput(values.price, selectedCurrency, feeLimit)) || 0 : 0;
    const feeMsg = priceNum > 0 ? priceError(String(priceNum), selectedCurrency, feeLimit) : null;
    // A private event is self-streamed and paid — it must charge at least the
    // minimum. Public events may be free, but a non-zero fee still can't be
    // below the minimum. 
    // Coordinators self-stream a private event under the same rule as clients.
    if (visibility === 'PRIVATE' && (priceNum <= 0 || feeMsg)) {
      const err = feeMsg ?? 'A private event needs a live stream fee.'; setServerError(err); Alert.alert('Live stream fee required', err);
      return;
    }
    if (!isCoordinator) {
      if (feeMsg) {
        setServerError(feeMsg);
        return;
      }
    }

    // Clients create free events only. The fee field is hidden for them unless
    // they stream a PRIVATE event themselves, so a stale value (edit prefill,
    // a draft, or a fee typed before switching back to a photographer) must
    // never reach the server for a public client event.
    const feeNum = isCoordinator || visibility === 'PRIVATE' ? priceNum : 0;

    // Only an in-person event has a venue; a stream-only event sends none.
    const location = locationPayload(attendance, {
      venueName: values.venueName ?? '',
      address: values.address ?? '',
      city: values.city ?? '',
      country: values.country ?? '',
    });

    // A rule typed into the new-rule row but not added would be lost on save, so ask for it to be finished first.
    if (geoEnabled && hasOpenDraft(geoDraft)) {
      setShowGeoPricing(true);
      setGeoMessage(OPEN_RULE_HINT);
      return;
    }

    const photographerId = params.photographerId ?? selPhotog?.id;
    const packageId = params.packageId ?? selPackage?.id;

    const input = {
      title: values.title,
      description: values.description || undefined,
      category: values.category,
      eventDate: values.eventDate,
      startTime: values.startTime,
      endTime: values.endTime || undefined,
      location: location || undefined,
      attendanceMode: attendance === 'STREAM_ONLY' ? ('STREAM_ONLY' as const) : ('IN_PERSON' as const),
      organizer: values.organizer?.trim() || undefined,
      price: amount ?? (feeNum || undefined),
      // The "Live stream fee" field IS the stream fee (viewer paywall). Booking
      // events (amount param) carry no stream fee of their own.
      streamFee: feeNum || undefined,
      // The fee is charged in the picked currency (coordinators always, clients on a self-streamed event).
      currency: isCoordinator || visibility === 'PRIVATE' ? selectedCurrency : params.currency,
      streamFeeCurrencyId: feeNum ? currenciesList.find((c) => c.code === selectedCurrency)?.id : undefined,
      groupDiscountPercentage: next && isCoordinator ? Number(group) || 0 : undefined,
      maxGuests: maxGuestsPayload(values.maxGuests),
      eventVisibility: visibility,
      allowWishInvites: wishInvites === true,
      tags: tags.length ? tags : undefined,
      photographerId,
      packageId,
      escrowPercentage: packageId ? Number(escrow) : undefined,
      // Rules save with the event, in one go. Left out when the field is not shown, or on an edit whose saved rules were
      // not read, so the saved ones stay as they are.
      geoRules: geoEnabled && rulesLoaded ? toPayload(geoRules) : undefined,
    };

    try {
      // --- Edit path -----------------------------------------------------
      if (isEditing && params.editId) {
        await updateEvent(params.editId, input, isCoordinator);
        if (cover) {
          try {
            await uploadEventPhoto(params.editId, cover, isCoordinator);
          } catch {
            // non-fatal
          }
        }
        router.replace(`/event/${params.editId}`);
        return;
      }

      // --- Create / book path -------------------------------------------
      const event = await createEvent(input, isCoordinator);

      // The event exists at this point, so a failed cover isn't fatal — but it
      // must be said out loud. An event without a cover cannot be published,
      // and an unpublished event never appears on connekyt.com, so silently
      // ignoring this left people with an event that was invisible for reasons
      // they had no way to discover.
      let coverFailed: string | null = null;
      try {
        await uploadEventPhoto(event.id, cover!, isCoordinator);
      } catch (e) {
        coverFailed = isApiError(e) ? e.message : 'The cover photo could not be uploaded.';
      }
      if (coverFailed) {
        Alert.alert(
          tr('b3_evnew_cover_not_uploaded_title'),
          `${coverFailed}\n\nYour event was created, but it needs a cover photo before it can be published. Open the event and edit it to add one.`,
        );
      }

      // Booking payment is completed in the app. Bookings are a real-world
      // service (Play-exempt). The sheet mints the handoff itself, so if the
      // declaration is not ready yet the user sees why and can pay later from
      // the event's Payments.
      if (amount && amount > 0) {
        setPayEventId(event.id);
        return;
      }

      router.replace(`/event/${event.id}`);
    } catch (err) {
      const errMsg = isApiError(err) ? err.message : 'Something went wrong. Please try again.';
      // A rule the server refused names its row (geoRules[2].price): show it there, with the field open.
      const bad = isApiError(err) ? ruleErrorIndex(typeof err.body?.field === 'string' ? err.body.field : undefined) : null;
      if (bad) {
        setShowGeoPricing(true);
        setGeoRuleErrors({ [bad.index]: errMsg });
      }
      setServerError(errMsg);
      Alert.alert('Could not save event', errMsg);
    }
  };

  const busy = isSubmitting;
  const cats = isCoordinator ? [entertainmentCategory] : (categories.data ?? []);

  if (next) {
    const edit = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => { setTouched(true); f(...a); };
    const close = () => (router.canGoBack() ? router.back() : router.replace('/events' as never));
    const asksFee = isCoordinator || visibility === 'PRIVATE';
    return (
      <>
        <next.EventForm
          make={!isEditing} organizer={isCoordinator} v={live} set={(k, v) => { if (k === 'venueName') setLegacyLocation(false); setValue(k, v, { shouldDirty: true }); }}
          cover={cover?.uri ?? existingCover} pickCover={() => void pickCover()} kinds={isCoordinator ? cats : sortCategories(categories.data)} come={attendance} setCome={edit(setAttendance)} wish={wishInvites} setWish={edit(setWishInvites)} tags={tags} setTags={edit(setTags)} need={rules}
          fee={asksFee ? <MoneyInput label={words.fee} value={live.price ?? ''} onChangeText={(x) => setValue('price', x, { shouldDirty: true })} currencyId={selectedMoneyId} onCurrencyChange={edit(pickMoneyCurrency)} currencies={moneyCurrencies} placeholder="0" testID="event-price" /> : null}
          places={geoEnabled ? <LocationRulesField expanded={showGeoPricing} onToggle={() => setShowGeoPricing((v) => !v)} rules={geoRules} onRulesChange={edit(changeGeoRules)} draft={geoDraft} onDraftChange={(d) => { setGeoDraft(d); if (d == null || !hasOpenDraft(d)) setGeoMessage(null); }} locations={geoLocations} locationsStatus={geoLocationsStatus} onRetryLocations={loadGeoLocations} currencies={moneyCurrencies} defaultCurrencyId={selectedMoneyId} message={geoMessage} ruleErrors={geoRuleErrors} testID="event-geo-rules" /> : null}
          self={showCoverageChoice({ editing: isEditing, visibility }) ? { on: visibility === 'PRIVATE', set: edit((on: boolean) => setVisibility(on ? 'PRIVATE' : 'PUBLIC')) } : undefined}
          group={group} setGroup={edit(setGroup)} groupSize={groupSize}
          mayWho={!isBooking && !hasWho && visibility === 'PUBLIC'} who={selPhotog} choose={edit((x: Photographer) => void choosePhotographer(x))} drop={clearAssignment} packs={pkgs} packsWait={pkgLoading} pack={selPackage} setPack={edit(setSelPackage)} escrow={escrow} setEscrow={setEscrow}
          submit={submit} busy={busy} error={serverError ?? geoMessage} clear={() => setServerError(null)} close={close} dirty={touched || isDirty || !!cover}
        />
        <HandoffCheckoutSheet visible={!!payEventId} onClose={() => router.replace(`/event/${payEventId}`)} handoff={payEventId ? { type: 'BOOKING_DECLARATION', eventId: payEventId } : null} title={tr('b3_evnew_booking_payment')} subtitle={tr('b3_evnew_reserve_date')} />
      </>
    );
  }

  return (
    <Screen padded={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
          {isBooking ? (
            <LinearGradient colors={gradients.heroBlue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
              <Text style={styles.bannerLabel}>{tr('b3_evnew_booking')}</Text>
              <Text style={styles.bannerName}>{params.photographerName ?? 'Photographer'}</Text>
              {amount ? <Text style={styles.bannerPrice}>{formatPrice(amount, params.currency)}</Text> : null}
            </LinearGradient>
          ) : // The sheet header already says "New event"; only editing needs the in-body title for photographers.
          isPhotographer && !isEditing ? null : (
            <Text style={styles.title}>{isEditing ? 'Edit event' : 'New event'}</Text>
          )}

          <View style={styles.form}>
            <Text style={styles.formEyebrow}>EVENT</Text>
            {/* Cover photo (required) */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{tr('b3_evnew_cover_photo')} *</Text>
              <Pressable onPress={pickCover} style={[styles.cover, (!!coverError || !!shown.cover) && styles.coverError]}>
                {cover || existingCover ? (
                  <>
                    <Image source={{ uri: cover?.uri ?? existingCover! }} style={styles.coverImg} contentFit="cover" />
                    <View style={styles.coverEditBadge}>
                      <Ionicons name="pencil" size={14} color={colors.textOnPrimary} />
                    </View>
                  </>
                ) : (
                  <View style={styles.coverPlaceholder}>
                    <Ionicons name="image-outline" size={28} color={colors.primary} />
                    <Text style={styles.coverHint}>{tr('b3_evnew_add_cover')}</Text>
                  </View>
                )}
              </Pressable>
              <FieldError message={shown.cover ?? coverError} />
            </View>

            <Controller
              control={control}
              name="title"
              render={({ field: { onChange, onBlur, value } }) => (
                <View ref={holder('title')}><Input ref={input('title')} label={`${tr('b3_evnew_title_label')} *`} placeholder={tr('b3_evnew_title_ph')} value={value} onChangeText={onChange} onBlur={onBlur} error={shown.title} /></View>
              )}
            />

            {/* Category */}
            <View style={styles.fieldGroup} ref={holder('category')}>
              <Text style={styles.fieldLabel}>{tr('b3_evnew_category_label')} *</Text>
              {isCoordinator ? (
                <Controller
                  control={control}
                  name="category"
                  render={({ field: { onChange } }) => (
                    <View style={styles.chips}>
                      <Pressable
                        onPress={() => onChange(entertainmentCategory)}
                        style={[styles.chip, styles.chipActiveAccent]}
                      >
                        <Text style={[styles.chipText, styles.chipTextActive]}>
                          {entertainmentCategory}
                        </Text>
                      </Pressable>
                      <Text style={styles.categoryNote}>Coordinator events are listed under Entertainment.</Text>
                    </View>
                  )}
                />
              ) : categories.loading && !categories.data ? (
                <ActivityIndicator color={colors.primary} style={styles.alignStart} />
              ) : cats.length ? (
                <Controller
                  control={control}
                  name="category"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.chips}>
                      {cats.map((c) => {
                        const active = value === c;
                        return (
                          <Pressable
                            key={c}
                            onPress={() => onChange(c)}
                            style={[styles.chip, active && (isPhotographer ? styles.chipActive : styles.chipActiveAccent)]}
                          >
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                />
              ) : (
                <Controller
                  control={control}
                  name="category"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input placeholder={tr('b3_evnew_category_ph')} value={value} onChangeText={onChange} onBlur={onBlur} />
                  )}
                />
              )}
              <FieldError message={shown.category} />
            </View>

            <Text style={styles.formEyebrow}>WHEN</Text>
            <Controller
              control={control}
              name="eventDate"
              render={({ field: { onChange, value } }) => (
                <View ref={holder('eventDate')}><DateField label={`${tr('b3_evnew_date_label')} *`} value={value} onChange={onChange} error={shown.eventDate} minimumDate={new Date()} /></View>
              )}
            />

            <View style={styles.row}>
              <View style={styles.rowItem}>
                <Controller
                  control={control}
                  name="startTime"
                  render={({ field: { onChange, value } }) => (
                    <View ref={holder('startTime')}><TimeField label={`${tr('b3_evnew_start_label')} *`} value={value} onChange={onChange} error={shown.startTime} /></View>
                  )}
                />
              </View>
              <View style={styles.rowItem}>
                <Controller
                  control={control}
                  name="endTime"
                  render={({ field: { onChange, value } }) => (
                    <TimeField label={`${tr('b3_evnew_end_label')} (optional)`} value={value ?? ''} onChange={onChange} />
                  )}
                />
              </View>
            </View>

            <Text style={styles.formEyebrow}>WHERE</Text>
            <AttendanceField
              value={attendance}
              containerRef={holder('attendance')}
              error={shown.attendance}
              disabled={busy}
              onChange={(v) => setAttendance(v)}
            />
            {attendance === 'IN_PERSON' ? (
              <>
                <Controller control={control} name="venueName" render={({ field: { onChange, onBlur, value } }) => (
                  <View ref={holder('venueName')}>
                    <Input
                      ref={input('venueName')}
                      label={`${tr('b3_evnew_venue_label')} *`}
                      placeholder={tr('b3_evnew_venue_ph')}
                      value={value}
                      onChangeText={(t) => { setLegacyLocation(false); onChange(t); }}
                      onBlur={onBlur}
                      error={shown.venueName}
                    />
                  </View>
                )} />
                <Controller control={control} name="city" render={({ field: { onChange, onBlur, value } }) => (
                  <View ref={holder('city')}>
                    <Input ref={input('city')} label={`${tr('b3_evnew_city_label')} *`} placeholder={tr('b3_evnew_city_label')} value={value} onChangeText={onChange} onBlur={onBlur} error={shown.city} />
                  </View>
                )} />
                <Controller control={control} name="address" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label={`${tr('b3_evnew_address_label')} (optional)`} placeholder={tr('b3_evnew_address_ph')} value={value} onChangeText={onChange} onBlur={onBlur} />
                )} />
              </>
            ) : null}

            {/* Coordinator: Pricing & Stream Fee (Prominently displayed) */}
            {isCoordinator ? (
              <View style={styles.coordinatorSection}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.sectionIconBadge}>
                    <Ionicons name="pricetag-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.sectionHeading}>{tr('b3_evnew_pricing_heading')}</Text>
                    <Text style={styles.sectionSubheading}>
                      {tr('b3_evnew_pricing_sub')}
                    </Text>
                  </View>
                </View>

                <View style={styles.stack}>
                  <Controller
                    control={control}
                    name="price"
                    render={({ field: { onChange, value } }) => (
                      <MoneyInput
                        label={tr('b3_evnew_default_price')}
                        value={value ?? ''}
                        onChangeText={onChange}
                        currencyId={selectedMoneyId}
                        onCurrencyChange={pickMoneyCurrency}
                        currencies={moneyCurrencies}
                        placeholder="0"
                        testID="event-price"
                      />
                    )}
                  />
                </View>
              </View>
            ) : null}

            {isCoordinator ? (
              <WishInvitesField
                event={{ title: live.title, category: live.category }}
                value={wishInvites}
                containerRef={holder('wishInvites')}
                error={shown.wishInvites}
                onChange={(v) => setWishInvites(v)}
              />
            ) : null}

            {/* Location pricing & access: inline, collapsible, saved with the event */}
            {geoEnabled ? (
              <LocationRulesField
                expanded={showGeoPricing}
                onToggle={() => setShowGeoPricing((v) => !v)}
                rules={geoRules}
                onRulesChange={changeGeoRules}
                draft={geoDraft}
                onDraftChange={(d) => {
                  setGeoDraft(d);
                  if (d == null || !hasOpenDraft(d)) setGeoMessage(null);
                }}
                locations={geoLocations}
                locationsStatus={geoLocationsStatus}
                onRetryLocations={loadGeoLocations}
                currencies={moneyCurrencies}
                defaultCurrencyId={selectedMoneyId}
                message={geoMessage}
                ruleErrors={geoRuleErrors}
                testID="event-geo-rules"
              />
            ) : null}

            {/* The wizard is for an event a photographer covers. Streaming it yourself is Go live (Host an event), so the
                question and its "I stream it myself" answer are gone; they stay only on an old self-streamed event
                that is being edited, so its fee and visibility can still change. */}
            {showCoverageChoice({ editing: !!params.editId, visibility }) ? (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{tr('b3_evnew_who_covers')}</Text>
              <Segmented
                value={visibility}
                onChange={(v) => setVisibility(v)}
                options={[
                  { label: 'A photographer', value: 'PUBLIC' },
                  { label: 'I stream it myself', value: 'PRIVATE' },
                ]}
              />
              <View style={styles.visibilityHintBox}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={15}
                  color={colors.success}
                  style={styles.visibilityHintIcon}
                />
                <Text style={styles.visibilityHint}>
                  You go live yourself, with no photographer and no booking. Viewers pay to watch, so it needs a fee above the minimum for the currency you pick.
                </Text>
              </View>
            </View>
            ) : showSelfStreamLink({ editing: !!params.editId, isPhotographer }) ? (
              <SelfStreamLink />
            ) : null}

            {!isCoordinator && visibility === 'PRIVATE' ? (
              <>
                <Controller
                  control={control}
                  name="price"
                  render={({ field: { onChange, value } }) => (
                    <MoneyInput
                      label={tr('b3_evnew_stream_fee_label')}
                      value={value ?? ''}
                      onChangeText={onChange}
                      currencyId={selectedMoneyId}
                      onCurrencyChange={pickMoneyCurrency}
                      currencies={moneyCurrencies}
                      placeholder={tr('b3_evnew_stream_fee_ph')}
                      testID="event-stream-fee"
                      error={shown.price}
                    />
                  )}
                />
              </>
            ) : null}

            {!isCoordinator ? (
              <WishInvitesField
                event={{ title: live.title, category: live.category }}
                value={wishInvites}
                containerRef={holder('wishInvites')}
                error={shown.wishInvites}
                onChange={(v) => setWishInvites(v)}
              />
            ) : null}

            {/* More options: only fields the server treats as optional. Nothing in here can block Create. */}
            <Pressable style={styles.moreToggle} onPress={() => setShowMore((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: showMore }}>
              <Text style={styles.moreToggleText}>{tr('b3_evnew_more_options')}</Text>
              <Ionicons name={showMore ? 'chevron-up' : 'chevron-down'} size={18} color={colors.primary} />
            </Pressable>

            {showMore ? (
              <View style={styles.moreSection}>
                {attendance === 'IN_PERSON' ? (
                  <Controller control={control} name="country" render={({ field: { onChange, onBlur, value } }) => (
                    <Input label={`${tr('b3_evnew_country_label')} (optional)`} placeholder={tr('b3_evnew_country_label')} value={value} onChangeText={onChange} onBlur={onBlur} />
                  )} />
                ) : null}

                {/* Max guests: empty means no limit and sends nothing */}
                <Controller control={control} name="maxGuests" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label={`${tr('b3_evnew_max_guests')} (optional)`} placeholder="No limit" keyboardType="number-pad" value={value} onChangeText={onChange} onBlur={onBlur} />
                )} />

                {/* Tags */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>{tr('b3_evnew_tags')} (optional)</Text>
                  <View style={styles.tagRow}>
                    <View style={styles.tagInput}>
                      <Input placeholder={tr('b3_evnew_add_tag_ph')} value={tagInput} onChangeText={setTagInput} onSubmitEditing={addTag} returnKeyType="done" />
                    </View>
                    <Pressable style={styles.tagAdd} onPress={addTag}>
                      <Ionicons name="add" size={20} color={colors.textOnPrimary} />
                    </Pressable>
                  </View>
                  {tags.length ? (
                    <View style={styles.chips}>
                      {tags.map((t) => (
                        <Pressable key={t} style={styles.tagChip} onPress={() => setTags(tags.filter((x) => x !== t))}>
                          <Text style={styles.tagChipText}>{t}</Text>
                          <Ionicons name="close" size={14} color={colors.textSoft} />
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>

                {/* Organizer */}
                <Controller control={control} name="organizer" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label={`${tr('b3_evnew_organizer_label')} (optional)`} placeholder={tr('b3_evnew_organizer_ph')} value={value} onChangeText={onChange} onBlur={onBlur} />
                )} />

                <Controller control={control} name="description" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label={`${tr('b3_evnew_desc_label')} (optional)`} placeholder={tr('b3_evnew_desc_ph')} value={value} onChangeText={onChange} onBlur={onBlur} multiline style={styles.multiline} />
                )} />

                {/* Assign photographer — public events only; a private event is
                    self-streamed and never takes a photographer. */}
                {!isBooking && visibility === 'PUBLIC' ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>{tr('b3_evnew_photog_opt')}</Text>
                    {selPhotog ? (
                      <View style={styles.assignCard}>
                        <View style={styles.flex}>
                          <Text style={styles.assignName}>{selPhotog.name}</Text>
                          {selPackage ? (
                            <Text style={styles.assignSub}>
                              {selPackage.name}
                              {selPackage.price != null ? ` · ${formatPrice(selPackage.price, selPackage.currency)}` : ''}
                            </Text>
                          ) : (
                            <Text style={styles.assignSub}>{tr('b3_evnew_no_pkg')}</Text>
                          )}
                        </View>
                        <Pressable onPress={clearAssignment} hitSlop={8}>
                          <Ionicons name="close-circle" size={22} color={colors.textMuted} />
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        style={styles.assignBtn}
                        onPress={() => {
                          setPickerStep('photographer');
                          setPickerOpen(true);
                        }}
                      >
                        <Ionicons name="person-add-outline" size={18} color={colors.primary} />
                        <Text style={styles.assignBtnText}>{tr('b3_evnew_assign_photog')}</Text>
                      </Pressable>
                    )}
                  </View>
                ) : null}

                {/* Escrow (only when a package is in play) */}
                {hasPackage ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>{tr('b3_evnew_escrow_label')}</Text>
                    <Text style={styles.hint}>{tr('b3_evnew_escrow_hint')}</Text>
                    <Segmented
                      value={escrow}
                      onChange={(v) => setEscrow(v)}
                      options={[
                        { label: '50%', value: '50' },
                        { label: '70%', value: '70' },
                        { label: '100%', value: '100' },
                      ]}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}

          </View>
        </ScrollView>
        <View style={styles.stickyBar}>
          {serverError ? <Text style={styles.serverError}>{serverError}</Text> : null}
          <Button
            title={
              isEditing
                ? 'Save changes'
                : amount
                  ? `Book & pay ${formatPrice(amount, params.currency)}`
                  : 'Create event'
            }
            onPress={submit}
            loading={busy}
            // Looks disabled until every required field is valid, but stays tappable: a tap shows what is missing and
            // scrolls to the first such field, which a truly disabled button could not do.
            style={!canCreate ? styles.softDisabled : undefined}
            accessibilityHint={!canCreate ? 'Some required fields are missing. Tap to see which.' : undefined}
          />
        </View>
      </KeyboardAvoidingView>

      {/* Photographer / package picker */}
      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <GlassScrim style={styles.pickerBackdrop} onPress={() => setPickerOpen(false)}>
          <GlassSheetHost style={styles.pickerSheet}>
            <View style={styles.pickerHeader}>
              {pickerStep === 'package' ? (
                <Pressable onPress={() => setPickerStep('photographer')} hitSlop={8}>
                  <Ionicons name="chevron-back" size={22} color={colors.primary} />
                </Pressable>
              ) : (
                <View style={styles.iconSpacer} />
              )}
              <Text style={styles.pickerTitle}>{pickerStep === 'photographer' ? 'Choose photographer' : 'Choose package'}</Text>
              <Pressable onPress={() => setPickerOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </View>

            {pickerStep === 'photographer' ? (
              photographers.loading && photographers.items.length === 0 ? (
                <ActivityIndicator color={colors.primary} style={styles.pickerLoader} />
              ) : (
                <FlatList
                  data={photographers.items}
                  keyExtractor={(p) => p.id}
                  onEndReached={() => void photographers.loadMore()}
                  onEndReachedThreshold={0.6}
                  contentContainerStyle={styles.pickerList}
                  ListEmptyComponent={<Text style={styles.pickerEmpty}>{tr('b3_evnew_no_photogs')}</Text>}
                  renderItem={({ item }) => (
                    <Pressable style={styles.pickerRow} onPress={() => choosePhotographer(item)}>
                      <View style={styles.flex}>
                        <Text style={styles.pickerName}>{item.name}</Text>
                        {item.category ? <Text style={styles.pickerSub}>{item.category}</Text> : null}
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </Pressable>
                  )}
                />
              )
            ) : pkgLoading ? (
              <ActivityIndicator color={colors.primary} style={styles.pickerLoader} />
            ) : (
              <FlatList
                data={pkgs}
                keyExtractor={(p) => p.id}
                contentContainerStyle={styles.pickerList}
                ListEmptyComponent={<Text style={styles.pickerEmpty}>{tr('b3_evnew_no_pkgs')}</Text>}
                renderItem={({ item }) => (
                  <Pressable
                    style={styles.pickerRow}
                    onPress={() => {
                      setSelPackage(item);
                      setPickerOpen(false);
                    }}
                  >
                    <View style={styles.flex}>
                      <Text style={styles.pickerName}>{item.name}</Text>
                      {item.price != null ? <Text style={styles.pickerSub}>{formatPrice(item.price, item.currency)}</Text> : null}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </Pressable>
                )}
              />
            )}
          </GlassSheetHost>
        </GlassScrim>
      </Modal>
      <HandoffCheckoutSheet
        visible={!!payEventId}
        onClose={() => router.replace(`/event/${payEventId}`)}
        handoff={payEventId ? { type: 'BOOKING_DECLARATION', eventId: payEventId } : null}
        title={tr('b3_evnew_booking_payment')}
        subtitle={tr('b3_evnew_reserve_date')}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  scroll: { padding: spacing.xl, paddingBottom: spacing.xl, gap: spacing.xl },
  title: { fontSize: fontSize['2xl'], fontWeight: fontWeight.extrabold, color: c.text },
  banner: { borderRadius: radii.xl, padding: spacing.lg, gap: 2 },
  formEyebrow: { fontSize: fontSize.xs, fontWeight: fontWeight.extrabold, color: c.accent, letterSpacing: 1.2, marginBottom: -spacing.xs },
  stickyBar: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.xs, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.borderSoft },
  bannerLabel: { color: 'rgba(255,255,255,0.82)', fontSize: fontSize.xs, fontWeight: fontWeight.bold, textTransform: 'uppercase', letterSpacing: 1 },
  bannerName: { color: c.textOnPrimary, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  bannerPrice: { color: 'rgba(255,255,255,0.92)', fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginTop: 2 },
  form: { gap: spacing.lg },

  fieldGroup: { gap: spacing.xs },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: c.textSoft },
  hint: { fontSize: fontSize.xs, color: c.textMuted },
  visibilityHintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: c.successBg,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginTop: 4,
    borderWidth: 1,
    borderColor: c.success + '25',
  },
  visibilityHintIcon: {
    marginTop: 2,
  },
  visibilityHint: {
    flex: 1,
    fontSize: fontSize.xs,
    color: c.success,
    lineHeight: 18,
    fontWeight: fontWeight.medium,
  },
  errText: { fontSize: fontSize.xs, color: c.error },
  attestRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  attestBody: { flex: 1, gap: 2 },
  attestTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: c.text },
  alignStart: { alignSelf: 'flex-start' },

  cover: { height: 170, borderRadius: radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  coverError: { borderColor: c.error },
  coverImg: { width: '100%', height: '100%' },
  coverPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  coverHint: { fontSize: fontSize.sm, color: c.textSoft, fontWeight: fontWeight.semibold },
  coverEditBadge: { position: 'absolute', right: spacing.md, bottom: spacing.md, width: 32, height: 32, borderRadius: radii.full, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radii.full, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  chipActiveAccent: { backgroundColor: c.accent, borderColor: c.accent },
  chipText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: c.textSoft },
  chipTextActive: { color: c.textOnPrimary },

  row: { flexDirection: 'row', gap: spacing.md },
  rowItem: { flex: 1, justifyContent: 'flex-end' },

  moreToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs },
  moreToggleText: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: c.primary },
  moreSection: { gap: spacing.lg },
  softDisabled: { opacity: 0.55 },

  tagRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tagInput: { flex: 1 },
  tagAdd: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  tagChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.full, backgroundColor: c.surfaceMuted },
  tagChipText: { fontSize: fontSize.sm, color: c.textSoft, fontWeight: fontWeight.semibold },

  assignBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: c.border, borderRadius: radii.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, backgroundColor: c.surface },
  assignBtnText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: c.primary },
  assignCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderColor: c.borderSoft, borderRadius: radii.md, padding: spacing.lg, backgroundColor: c.surface },
  assignName: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: c.text },
  assignSub: { fontSize: fontSize.sm, color: c.textMuted },

  multiline: { minHeight: 100, paddingTop: spacing.md, textAlignVertical: 'top' },
  serverError: { color: c.error, fontSize: fontSize.sm, textAlign: 'center' },

  pickerBackdrop: { flex: 1, justifyContent: 'flex-end' },
  pickerSheet: { maxHeight: '75%', paddingBottom: spacing.xl },
  pickerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.borderSoft },
  pickerTitle: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: c.text },
  iconSpacer: { width: 22 },
  pickerLoader: { paddingVertical: spacing['2xl'] },
  pickerList: { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  pickerEmpty: { textAlign: 'center', color: c.textMuted, paddingVertical: spacing['2xl'] },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.borderSoft },
  pickerName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: c.text },
  pickerSub: { fontSize: fontSize.sm, color: c.textMuted },

  coordinatorSection: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sectionIconBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: c.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeading: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: c.text,
  },
  sectionSubheading: {
    fontSize: fontSize.xs,
    color: c.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
  stack: { gap: spacing.md },
  stackItem: { gap: spacing.xs },
  currencyWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  currencyChip: { minWidth: 64, minHeight: 40, paddingHorizontal: spacing.md, alignItems: 'center', justifyContent: 'center', borderRadius: radii.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  categoryNote: { width: '100%', fontSize: fontSize.xs, color: c.textMuted },
  currencyChipsScroll: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  geoBody: {
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.borderSoft,
  },
  geoIntroText: {
    fontSize: fontSize.xs,
    color: c.textMuted,
    lineHeight: 17,
  },
  geoFilterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 4,
  },
  geoTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  geoFilterTab: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: c.borderSoft,
    backgroundColor: c.surface,
  },
  geoFilterTabActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  geoFilterTabText: {
    fontSize: 12,
    fontWeight: fontWeight.medium,
    color: c.textSoft,
  },
  geoFilterTabTextActive: {
    color: c.textOnPrimary,
    fontWeight: fontWeight.bold,
  },
  selectedLocationsTray: {
    backgroundColor: c.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  selectedLocationsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedLocationsCount: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: c.text,
  },
  clearSelectionLink: {
    fontSize: fontSize.xs,
    color: c.primary,
    fontWeight: fontWeight.semibold,
  },
  selectedChipsScroll: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  selectedTrayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.primary,
  },
  selectedTrayChipText: {
    fontSize: fontSize.xs,
    color: c.text,
    fontWeight: fontWeight.semibold,
  },
  locationsListContainer: {
    gap: 4,
    marginTop: 2,
  },
  locationsListHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  locationsAvailableText: {
    fontSize: 12,
    color: c.textMuted,
  },
  selectAllLink: {
    fontSize: 12,
    color: c.primary,
    fontWeight: fontWeight.semibold,
  },
  locationsScrollArea: {
    maxHeight: 180,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.borderSoft,
    backgroundColor: c.surfaceMuted,
    padding: spacing.sm,
  },
  locationsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  geoItemChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  geoItemChipSelected: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  geoItemChipHasRule: {
    borderColor: c.primary,
    borderStyle: 'dashed',
  },
  geoItemChipText: {
    fontSize: fontSize.xs,
    color: c.textSoft,
    fontWeight: fontWeight.medium,
  },
  geoItemChipTextSelected: {
    color: c.textOnPrimary,
    fontWeight: fontWeight.bold,
  },
  geoItemScopeBadge: {
    fontSize: 12,
    color: c.textMuted,
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: c.surfaceMuted,
    textTransform: 'uppercase',
  },
  geoItemScopeBadgeSelected: {
    color: c.textOnPrimary,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  noMatchText: {
    fontSize: fontSize.xs,
    color: c.textMuted,
    fontStyle: 'italic',
    paddingVertical: spacing.sm,
    textAlign: 'center',
    width: '100%',
  },
  rulesList: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  rulesListHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  rulesListHeader: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: c.textSoft,
    textTransform: 'uppercase',
  },
  clearAllRulesText: {
    fontSize: fontSize.xs,
    color: c.error,
    fontWeight: fontWeight.semibold,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: c.surfaceMuted,
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  ruleBadge: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleLocationText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: c.text,
  },
  ruleScopeText: {
    fontSize: fontSize.xs,
    color: c.textMuted,
  },
  rulePriceText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: c.primary,
  },
  ruleDeleteBtn: {
    padding: spacing.xs,
  },
  noRulesText: {
    fontSize: fontSize.xs,
    color: c.textMuted,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
  openDedicatedGeoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  openDedicatedGeoText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: c.primary,
  },
}));
