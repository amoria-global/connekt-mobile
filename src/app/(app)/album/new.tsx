/**
 * Create Album — event and personal photo album creator for photographers.
 *
 * 20/20 Master-Grade Design:
 *   • Confident Editorial Header: Clean navigation bar with back chevron,
 *     collection eyebrow, and prominent title.
 *   • Seamless Segmented Mode Switcher: Event Album (booking-linked) vs
 *     Personal Album (monetized or private invite).
 *   • Grouped Form Cards: Polished container cards with crisp typography,
 *     floating-style field labels, and focused inputs.
 *   • Interactive Event Picker: Slide-up modal sheet with live search, clean metadata,
 *     and selected checkmark states.
 *   • Visual Personal Album Cards: Side-by-side selection between PAID (facial recognition)
 *     and FREE (private code invite) with transparent commission breakdowns.
 *   • Modern Photo Drop-Zone: High-contrast upload box, live counter, and rounded
 *     thumbnail mosaic with one-tap removal.
 *   • Resilient Flow: Photos are optional at creation (photographers can create
 *     an album shell and upload photos later).
 *   • NO LinearGradient, NO top-tear accents — pure solid theme tokens.
 */
import { useQuietWhile } from '@/services/quietTime';
import { MoneyInput, useMoneyCurrency } from '@/components/ui/MoneyInput';
import { priceError, priceOk, usePaymentLimit } from '@/features/payments/paymentLimits';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Alert } from '@/components/ui/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/ui/Screen';
import {
  AlbumPhotosMissing,
  finishAlbum,
  createEventAlbum,
  createFreeAlbum,
  createPaidAlbum,
  describePublishFailure,
  getAlbumFaceStatus,
  publishAlbumToFaceSearch,
  type AlbumCreateResult,
} from '@/features/gallery/api';
import { PublishOutcomeView } from '@/features/gallery/PublishOutcomeView';
import { outcomeFromIndexing, publishOutcome, sellPhotosError, SELL_FORM_NOTE, SELL_SUBTITLE, type PublishOutcome } from '@/features/gallery/sellPhotos';
import { listPhotographerEvents } from '@/features/events/api';
import { listCurrencies } from '@/features/reference/api';
import { useAsync } from '@/hooks/useAsync';
import { pickMultipleFromLibrary, type PickedImage } from '@/services/imagePicker';
import { FieldError, invalidFieldStyle } from '@/components/ui/FieldError';
import { pluralize } from '@/features/errors/presentError';
import { showError } from '@/features/errors/useErrors';
import type { EventItem } from '@/features/events/types';
import { spacing, radii, fonts, makeStyles, useTheme, onFill } from '@/theme';

import { useLanguage } from '@/hooks/useLanguage';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { glassTile } from '@/components/ui/GlassCard';
const ALB_MAP: Record<string, { fr: string; es: string }> = {
  'Cancel': { fr: 'Annuler', es: 'Cancelar' },
  'Change': { fr: 'Modifier', es: 'Cambiar' },
  'Choose an event booking…': { fr: 'Choisir une réservation d’événement…', es: 'Elegir una reserva de evento…' },
  'Clear all': { fr: 'Tout effacer', es: 'Borrar todo' },
  'Create Album': { fr: 'Créer l’album', es: 'Crear álbum' },
  'Event Album': { fr: 'Album d’événement', es: 'Álbum de evento' },
  'FREE': { fr: 'GRATUIT', es: 'GRATIS' },
  'FREE Album Details': { fr: 'Détails de l’album GRATUIT', es: 'Detalles del álbum GRATIS' },
  'NEW COLLECTION': { fr: 'NOUVELLE COLLECTION', es: 'NUEVA COLECCIÓN' },
  'PAID': { fr: 'PAYANT', es: 'DE PAGO' },
  'PAID Album Details': { fr: 'Détails de l’album PAYANT', es: 'Detalles del álbum DE PAGO' },
  'Personal Album': { fr: 'Album personnel', es: 'Álbum personal' },
  'Select Event': { fr: 'Sélectionner un événement', es: 'Seleccionar evento' },
  '• Album expires in 6 months with warning': { fr: '• L’album expire dans 6 mois avec avertissement', es: '• El álbum caduca en 6 meses con aviso' },
  '• Full-resolution downloads enabled': { fr: '• Téléchargements haute résolution activés', es: '• Descargas en alta resolución habilitadas' },
  '• Indexed for facial-recognition search': { fr: '• Indexé pour la recherche par reconnaissance faciale', es: '• Indexado para búsqueda por reconocimiento facial' },
  '• NOT indexed on public face search': { fr: '• NON indexé dans la recherche faciale publique', es: '• NO indexado en la búsqueda facial pública' },
  '• Platform takes 30% commission per sale': { fr: '• La plateforme prélève 30 % de commission par vente', es: '• La plataforma toma un 30% de comisión por venta' },
  '• Recipient receives email with access code': { fr: '• Le destinataire reçoit un e-mail avec le code d’accès', es: '• El destinatario recibe un correo con el código de acceso' },
  'ALBUM DETAILS': { fr: 'DÉTAILS DE L’ALBUM', es: 'DETALLES DEL ÁLBUM' },
  'ALBUM TITLE': { fr: 'TITRE DE L’ALBUM', es: 'TÍTULO DEL ÁLBUM' },
  'DESCRIPTION (OPTIONAL)': { fr: 'DESCRIPTION (OPTIONNEL)', es: 'DESCRIPCIÓN (OPCIONAL)' },
  'EVENT BOOKING': { fr: 'RÉSERVATION D’ÉVÉNEMENT', es: 'RESERVA DE EVENTO' },
  'ALBUM TYPE': { fr: 'TYPE D’ALBUM', es: 'TIPO DE ÁLBUM' },
  'PRICING & ACCESS': { fr: 'TARIFICATION ET ACCÈS', es: 'PRECIOS Y ACCESO' },
  'PRICE PER PHOTO': { fr: 'PRIX PAR PHOTO', es: 'PRECIO POR FOTO' },
  'CURRENCY': { fr: 'DEVISE', es: 'MONEDA' },
  'RECIPIENT EMAIL': { fr: 'E-MAIL DU DESTINATAIRE', es: 'CORREO DEL DESTINATARIO' },
  'RECIPIENT NAME (OPTIONAL)': { fr: 'NOM DU DESTINATAIRE (OPTIONNEL)', es: 'NOMBRE DEL DESTINATARIO (OPCIONAL)' },
  'COVER PHOTO (OPTIONAL)': { fr: 'PHOTO DE COUVERTURE (OPTIONNEL)', es: 'FOTO DE PORTADA (OPCIONAL)' },
  'ALBUM PHOTOS': { fr: 'PHOTOS DE L’ALBUM', es: 'FOTOS DEL ÁLBUM' },
  'Ready to upload': { fr: 'Prêt à téléverser', es: 'Listo para subir' },
  'Add Photos': { fr: 'Ajouter des photos', es: 'Añadir fotos' },
  'Album Options': { fr: 'Options de l’album', es: 'Opciones del álbum' },
  'Copy public web viewing link': { fr: 'Copier le lien public de visionnage', es: 'Copiar enlace público de visualización' },
  'Couldn&apos;t load album': { fr: 'Impossible de charger l’album', es: 'No se pudo cargar el álbum' },
  'Delete Album': { fr: 'Supprimer l’album', es: 'Eliminar álbum' },
  'Email gallery access link directly': { fr: 'Envoyer le lien d’accès par e-mail', es: 'Enviar enlace de acceso por correo' },
  'Face-AI Indexing': { fr: 'Indexation IA faciale', es: 'Indexación facial con IA' },
  'LOCKED': { fr: 'VERROUILLÉ', es: 'BLOQUEADO' },
  'Loading album…': { fr: 'Chargement de l’album…', es: 'Cargando álbum…' },
  'Locked': { fr: 'Verrouillé', es: 'Bloqueado' },
  'PHOTOS': { fr: 'PHOTOS', es: 'FOTOS' },
  'Permanently remove this collection': { fr: 'Supprimer définitivement cette collection', es: 'Eliminar permanentemente esta colección' },
  'Photographer': { fr: 'Photographe', es: 'Fotógrafo' },
  'Photos are in cold storage. Contact support to restore this album.': { fr: 'Les photos sont archivées. Contactez le support pour restaurer cet album.', es: 'Las fotos están archivadas. Contacta con soporte para restaurar este álbum.' },
  'Publish to Connekt stock catalog': { fr: 'Publier dans le catalogue Connekt', es: 'Publicar en el catálogo de Connekt' },
  'Retry': { fr: 'Réessayer', es: 'Reintentar' },
  'Save to Camera Roll': { fr: 'Enregistrer dans la pellicule', es: 'Guardar en el carrete' },
  'Send to Client': { fr: 'Envoyer au client', es: 'Enviar al cliente' },
  'Share': { fr: 'Partager', es: 'Compartir' },
  'Share Album Link': { fr: 'Partager le lien de l’album', es: 'Compartir enlace del álbum' },
  'Submit for Review': { fr: 'Soumettre pour examen', es: 'Enviar a revisión' },
  'This album has no photos': { fr: 'Cet album ne contient aucune photo', es: 'Este álbum no tiene fotos' },
  'This album is locked': { fr: 'Cet album est verrouillé', es: 'Este álbum está bloqueado' },
  'Unlock this album to view and download all high-resolution photos.': { fr: 'Déverrouillez cet album pour voir et télécharger toutes les photos haute résolution.', es: 'Desbloquea este álbum para ver y descargar todas las fotos en alta resolución.' },
  'Upload Photos': { fr: 'Téléverser des photos', es: 'Subir fotos' }
};
import { translateSharedRw } from '@/i18n/kinyarwanda';
import { translateSharedSw } from '@/i18n/swahili';
import { confirmAlbumDate } from '@/features/events/farFutureDate';
const trAlb = (s: string) => {
  const lang = useLanguage.getState().language;
  if (lang === 'en') return s;
  if (lang === 'rw') return translateSharedRw(s);
  if (lang === 'sw') return translateSharedSw(s);
  return (ALB_MAP[s] as Record<string, string> | undefined)?.[lang] ?? s;
};

type Mode = 'event' | 'personal';
type PersonalType = 'PAID' | 'FREE';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The inputs on this form that can carry an error under them. The server names them the same way (`field`). */
type FormField = 'title' | 'price' | 'currency' | 'recipientEmail' | 'photos';
const FORM_FIELDS: FormField[] = ['title', 'price', 'currency', 'recipientEmail', 'photos'];

function shortDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function NewAlbumScreen() {
  useLanguage();
  const { colors } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ eventId?: string; sell?: string }>();
  // "Sell photos" from Home: the same form, preset to a standalone PAID album so it lands on Find my photos.
  const sell = params.sell === '1';

  const events = useAsync(useCallback(() => listPhotographerEvents(), []));
  const currencies = useAsync(useCallback(() => listCurrencies(), []));

  const [mode, setMode] = useState<Mode>(sell ? 'personal' : 'event');
  const [personalType, setPersonalType] = useState<PersonalType>('PAID');

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [eventPickerOpen, setEventPickerOpen] = useState(false);
  const [eventSearch, setEventSearch] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');

  const [price, setPrice] = useState('');
  // One currency per form: the last one this device used, else the account's own, chosen inside the price field.
  const [currencyId, setCurrencyId] = useMoneyCurrency(currencies.data);

  const [recipientEmail, setRecipientEmail] = useState('');
  // Free albums: private (access code, optionally emailed to one person) or public (anyone with the link).
  const [freeAccess, setFreeAccess] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE');
  const [maxFree, setMaxFree] = useState('');
  const [extraPrice, setExtraPrice] = useState('');

  const [images, setImages] = useState<PickedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  // A problem belongs next to the input it is about, never in a box at the bottom. The input keeps what was typed.
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FormField, string>>>({});
  const scrollRef = useRef<ScrollView>(null);
  const fieldY = useRef<Partial<Record<FormField, number>>>({});
  const showFieldError = (field: FormField, message: string) => {
    setFieldErrors((prev) => ({ ...prev, [field]: message }));
    scrollRef.current?.scrollTo({ y: Math.max((fieldY.current[field] ?? 0) - 24, 0), animated: true });
  };
  const clearField = (...fields: FormField[]) =>
    setFieldErrors((prev) => (fields.some((f) => prev[f]) ? { ...prev, ...Object.fromEntries(fields.map((f) => [f, undefined])) } : prev));
  const [submitting, setSubmitting] = useState(false);
  useQuietWhile(submitting);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  // Once a PAID album is saved this replaces the form: listed on Find my photos, or why not, with a publish-only retry.
  const [saved, setSaved] = useState<{ id: string; title: string; price: string; currencyId: string; outcome: PublishOutcome } | null>(null);
  const [retrying, setRetrying] = useState(false);

  // The minimum is per currency and comes from the backend, so USD 4 is judged as USD, never as "below 100".
  const currencyCode = currencies.data?.find((c) => c.id === currencyId)?.code;
  const limit = usePaymentLimit(currencyCode);
  const extraMsg = priceError(extraPrice, currencyCode, limit);
  const pricesOk = personalType === 'PAID' ? priceOk(price, currencyCode, limit) : !extraPrice.trim() || extraMsg === null;
  const canCreate = mode === 'event' || pricesOk;

  const applyEvent = useCallback((ev: EventItem) => {
    setSelectedEvent(ev);
    setTitle((t) => t || `${ev.title} Album`);
    setDescription((d) => d || `Photo collection from ${ev.title}`);
    setCategory((c) => c || ev.category || '');
  }, []);

  // Preselect event when opened from "Create Album" on an event
  useEffect(() => {
    if (!params.eventId || selectedEvent || !events.data) return;
    const match = events.data.find((e) => e.id === params.eventId);
    if (match) {
      setMode('event');
      applyEvent(match);
    }
  }, [params.eventId, events.data, selectedEvent, applyEvent]);

  const filteredEvents = useMemo(() => {
    const list = events.data ?? [];
    const q = eventSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.clientName ?? '').toLowerCase().includes(q) ||
        (e.category ?? '').toLowerCase().includes(q),
    );
  }, [events.data, eventSearch]);

  const addPhotos = async () => {
    const arr = await pickMultipleFromLibrary(40, { policy: 'delivery' });
    if (arr.length) setImages((prev) => [...prev, ...arr]);
  };

  const removePhoto = (uri: string) => {
    setImages((prev) => prev.filter((x) => x.uri !== uri));
  };

  // Set once the album exists but some photos are missing. From then on the button finishes that album and never makes another.
  const unfinished = useRef<{ album: AlbumCreateResult; terms?: AlbumPhotosMissing['terms']; sent: Set<string> } | null>(null);

  const onSubmit = async (withoutTheRest = false) => {
    setError(null);
    setFieldErrors({});
    if (!title.trim()) {
      return showFieldError('title', 'Add a title for this album.');
    }

    if (mode === 'event') {
      if (!selectedEvent) {
        return setError('Please choose an event for this album.');
      }
    } else if (personalType === 'PAID') {
      if (!priceOk(price, currencyCode, limit)) {
        return showFieldError('price', priceError(price, currencyCode, limit) ?? 'Enter a price per photo.');
      }
      if (!currencyId) {
        return showFieldError('currency', 'Choose a currency.');
      }
      // Find my photos lists an album by the faces in its photos: with none there is nothing to find.
      const photosMsg = sell ? sellPhotosError(images.length) : null;
      if (photosMsg) return showFieldError('photos', photosMsg);
    } else {
      if (freeAccess === 'PRIVATE' && recipientEmail.trim() && !EMAIL_RE.test(recipientEmail.trim())) {
        return showFieldError('recipientEmail', 'That email address does not look right. Fix it, or leave it empty to share the access code yourself.');
      }
    }

    // Only the personal albums send a date; an event album takes the event's own.
    if (mode !== 'event' && !(await confirmAlbumDate(date.trim()))) return;

    setSubmitting(true);
    setUploadStatus(
      images.length > 0
        ? `Creating album & uploading ${pluralize(images.length, 'photo')}…`
        : 'Creating album…',
    );

    const onProgress = (done: number, total: number) => setUploadStatus(`Uploading photo ${done + 1} of ${total}…`);
    try {
      let result: AlbumCreateResult;
      const begun = unfinished.current;
      if (begun) {
        const left = withoutTheRest ? [] : images.filter((i) => !begun.sent.has(i.uri));
        result = await finishAlbum(begun.album, left, begun.terms, { onProgress });
      } else if (mode === 'event' && selectedEvent) {
        result = await createEventAlbum({
          eventId: selectedEvent.id,
          title: title.trim(),
          description: description.trim() || undefined,
          category: category.trim() || undefined,
          images,
          onProgress,
        });
      } else if (personalType === 'PAID') {
        result = await createPaidAlbum({
          title: title.trim(),
          description: description.trim() || undefined,
          category: category.trim() || undefined,
          location: location.trim() || undefined,
          date: date.trim() || undefined,
          pricePerImage: price,
          currencyId,
          images,
          onProgress,
          onStage: (stage) =>
            setUploadStatus(
              stage === 'publishing'
                ? 'Preparing your photos for Find my photos. This can take a minute for a large album…'
                : `Uploading ${pluralize(images.length, 'photo')}…`,
            ),
        });
      } else {
        result = await createFreeAlbum({
          title: title.trim(),
          description: description.trim() || undefined,
          category: category.trim() || undefined,
          location: location.trim() || undefined,
          date: date.trim() || undefined,
          accessMode: freeAccess,
          recipientEmail: freeAccess === 'PRIVATE' ? recipientEmail.trim() : '',
          maxFreeDownloads: freeAccess === 'PRIVATE' ? maxFree || undefined : undefined,
          pricePerExtraImage: freeAccess === 'PRIVATE' ? extraPrice || undefined : undefined,
          currencyId: freeAccess === 'PRIVATE' && extraPrice ? currencyId : undefined,
          images,
          onProgress,
        });
      }

      unfinished.current = null;
      if (personalType === 'FREE' && mode === 'personal' && result.accessCode) {
        const body = freeAccess === 'PUBLIC'
          ? 'This album is public. Anyone with its link can view and download the photos, no code needed. Share the link from the album page.'
          : recipientEmail.trim()
            ? `Access Code: ${result.accessCode}\n\nAn invitation email has also been sent to ${recipientEmail.trim()}.`
            : `Access Code: ${result.accessCode}\n\nShare this code with your clients. Each viewer confirms their own email to open the album.`;
        Alert.alert(
          'Album Created Successfully',
          body,
          [
            {
              text: 'View Album',
              onPress: () => router.replace(`/album/${result.id}?share=1` as Href),
            },
          ],
        );
      } else if (mode === 'personal' && personalType === 'PAID') {
        // Never a silent redirect: say it is listed, or say why it is not and offer a publish-only retry.
        setSaved({ id: result.id, title: title.trim(), price, currencyId, outcome: publishOutcome(result) });
      } else {
        router.replace(`/album/${result.id}` as Href);
      }
    } catch (e) {
      if (e instanceof AlbumPhotosMissing) {
        const sent = unfinished.current?.sent ?? new Set<string>();
        e.upload.sent.forEach((i) => sent.add(i.uri));
        unfinished.current = { album: e.album, terms: e.terms, sent };
        Alert.alert(
          `${images.filter((i) => sent.has(i.uri)).length} of ${images.length} photos uploaded`,
          `Your album is saved. ${e.message} Try again sends only the missing photos.`,
          [
            { text: 'Continue without them', style: 'cancel', onPress: () => void onSubmit(true) },
            { text: 'Try again', onPress: () => void onSubmit() },
          ],
        );
        return;
      }
      const shown = showError(e, { intent: 'validate' }, { onRetry: () => void onSubmit(), where: 'album.create' });
      if (shown.kind === 'field') {
        if (shown.field && (FORM_FIELDS as string[]).includes(shown.field)) showFieldError(shown.field as FormField, shown.message);
        else setError(shown.message);
      }
    } finally {
      setSubmitting(false);
      setUploadStatus(null);
    }
  };

  // A large album is published at once and indexed in the background: follow it until it is ready or has failed.
  const savedId = saved?.id;
  const preparing = saved?.outcome.state === 'preparing';
  useEffect(() => {
    if (!savedId || !preparing) return;
    let stopped = false;
    const tick = async () => {
      try {
        const next = outcomeFromIndexing((await getAlbumFaceStatus(savedId)).indexing);
        if (!stopped && next) setSaved((cur) => (cur && cur.id === savedId ? { ...cur, outcome: next } : cur));
      } catch {
        // A missed poll is not a failure: the next one will say.
      }
    };
    const timer = setInterval(() => void tick(), 4000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [savedId, preparing]);

  const retryPublish = async () => {
    if (!saved || retrying) return;
    setRetrying(true);
    try {
      const pub = await publishAlbumToFaceSearch(saved.id, { pricePerImage: saved.price, currencyId: saved.currencyId });
      setSaved({ ...saved, outcome: publishOutcome({ published: true, facesIndexed: pub.facesIndexed, indexing: pub.indexing }) });
    } catch (e) {
      setSaved({ ...saved, outcome: publishOutcome({ publishFailure: describePublishFailure(e) }) });
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Screen padded={false} edges={[]}>
      {/* Pinned above the scroll so the close control never scrolls out of reach. */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14), paddingBottom: 8, paddingHorizontal: spacing.lg }]}>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={styles.eyebrow}>{sell ? SELL_SUBTITLE.toUpperCase() : trAlb('NEW COLLECTION')}</Text>
          <Text style={styles.h1}>{sell ? 'Sell photos' : trAlb('Create Album')}</Text>
        </View>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          disabled={submitting}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={20} color={colors.text} />
        </Pressable>
      </View>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Math.max(insets.bottom + 40, 60) },
        ]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {saved ? (
          <PublishOutcomeView
            outcome={saved.outcome}
            title={saved.title}
            retrying={retrying}
            onRetry={retryPublish}
            onView={() => router.replace(`/album/${saved.id}` as Href)}
            onShare={() => router.replace(`/album/${saved.id}?share=1` as Href)}
          />
        ) : (
        <>
        {/* Seamless Segmented Mode Switcher (hidden for Sell photos: it is always a personal PAID album) */}
        {sell ? null : (
        <View style={styles.modeContainer}>
          <Pressable
            style={[styles.modeTab, mode === 'event' && styles.modeTabActive]}
            onPress={() => setMode('event')}
          >
            <Ionicons
              name="calendar"
              size={16}
              color={mode === 'event' ? colors.primary : colors.textMuted}
            />
            <Text style={[styles.modeTabText, mode === 'event' && styles.modeTabTextActive]}>
              {trAlb('Event Album')}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.modeTab, mode === 'personal' && styles.modeTabActive]}
            onPress={() => setMode('personal')}
          >
            <Ionicons
              name="person"
              size={16}
              color={mode === 'personal' ? colors.primary : colors.textMuted}
            />
            <Text style={[styles.modeTabText, mode === 'personal' && styles.modeTabTextActive]}>
              {trAlb('Personal Album')}
            </Text>
          </Pressable>
        </View>
        )}

        {mode === 'event' ? (
          <View style={styles.formSection}>
            {/* Event selection */}
            <FieldLabel text="SELECT EVENT" required />
            {selectedEvent ? (
              <View style={styles.selectedEventCard}>
                <View style={styles.selectedEventIconBox}>
                  <Ionicons name="calendar" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.selectedEventTitle} numberOfLines={2}>
                    {selectedEvent.title}
                  </Text>
                  <Text style={styles.selectedEventMeta}>
                    {[
                      shortDate(selectedEvent.eventDate),
                      selectedEvent.clientName ? `Client: ${selectedEvent.clientName}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <Pressable
                  style={styles.changeEventBtn}
                  onPress={() => setEventPickerOpen(true)}
                  hitSlop={8}
                >
                  <Text style={styles.changeEventText}>{trAlb('Change')}</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable style={styles.select} onPress={() => setEventPickerOpen(true)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Ionicons name="calendar-outline" size={18} color={colors.textMuted} />
                  <Text style={styles.selectPlaceholder} numberOfLines={1}>
                    {trAlb('Choose an event booking…')}
                  </Text>
                </View>
                <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
              </Pressable>
            )}

            <FieldLabel text={trAlb('ALBUM TITLE')} required />
            <View onLayout={(e) => (fieldY.current.title = e.nativeEvent.layout.y)}>
              <TextInput
                style={[styles.input, fieldErrors.title ? invalidFieldStyle(colors) : null]}
                value={title}
                onChangeText={(v) => {
                  setTitle(v);
                  clearField('title');
                }}
                placeholder="e.g. Wedding Ceremony, Main Session"
                placeholderTextColor={colors.textMuted}
                accessibilityHint={fieldErrors.title}
              />
              <FieldError message={fieldErrors.title} />
            </View>

            <View style={styles.row}>
              <View style={styles.rowItem}>
                <FieldLabel text="CATEGORY" />
                <TextInput
                  style={styles.input}
                  value={category}
                  onChangeText={setCategory}
                  placeholder="e.g. Wedding, Concert"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <View style={styles.rowItem}>
                <FieldLabel text="CLIENT" />
                <View style={[styles.input, styles.readonly]}>
                  <Text style={styles.readonlyText} numberOfLines={2}>
                    {selectedEvent?.clientName || 'Select an event'}
                  </Text>
                </View>
              </View>
            </View>

            <FieldLabel text="DESCRIPTION" />
            <TextInput
              style={[styles.input, styles.multiline]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe what is in this album…"
              placeholderTextColor={colors.textMuted}
              multiline
            />
          </View>
        ) : (
          <View style={styles.formSection}>
            {sell ? (
              <View style={styles.note} testID="sell-note">
                <Ionicons name="scan" size={18} color={colors.primary} />
                <Text style={styles.noteText}>{SELL_FORM_NOTE}</Text>
              </View>
            ) : (
            <View style={styles.note}>
              <Ionicons name="information-circle" size={18} color={colors.primary} />
              <Text style={styles.noteText}>
                Personal albums can be <Text style={styles.bold}>{trAlb('PAID')}</Text> with facial
                recognition search, or{' '}
                <Text style={[styles.bold, { color: colors.success }]}>{trAlb('FREE')}</Text> with private email
                invite access.
              </Text>
            </View>
            )}

            {sell ? null : <FieldLabel text={trAlb('ALBUM TYPE')} required />}
            {sell ? null : (
            <View style={styles.typeRow}>
              <TypeCard
                active={personalType === 'PAID'}
                icon="scan"
                tag="MONETIZED"
                title="PAID Album"
                lines={[
                  'Facial recognition search',
                  'Set price per image',
                  '70% photographer payout',
                ]}
                onPress={() => setPersonalType('PAID')}
              />
              <TypeCard
                active={personalType === 'FREE'}
                icon="mail"
                tag="PRIVATE INVITE"
                title="FREE Album"
                lines={[
                  'Private access code invite',
                  'Client downloads free',
                  'Single recipient email',
                ]}
                onPress={() => setPersonalType('FREE')}
              />
            </View>
            )}

            <FieldLabel text={trAlb('ALBUM TITLE')} required />
            <View onLayout={(e) => (fieldY.current.title = e.nativeEvent.layout.y)}>
              <TextInput
                style={[styles.input, fieldErrors.title ? invalidFieldStyle(colors) : null]}
                value={title}
                onChangeText={(v) => {
                  setTitle(v);
                  clearField('title');
                }}
                placeholder="e.g. Kigali Fashion Shoot"
                placeholderTextColor={colors.textMuted}
                accessibilityHint={fieldErrors.title}
              />
              <FieldError message={fieldErrors.title} />
            </View>

            <View style={styles.row}>
              <View style={styles.rowItem}>
                <FieldLabel text="CATEGORY" />
                <TextInput
                  style={styles.input}
                  value={category}
                  onChangeText={setCategory}
                  placeholder="e.g. Portrait, Studio"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <View style={styles.rowItem}>
                <FieldLabel text="DATE" />
                <TextInput
                  style={styles.input}
                  value={date}
                  onChangeText={setDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>

            <FieldLabel text="LOCATION" />
            <TextInput
              style={styles.input}
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Kigali, Rwanda"
              placeholderTextColor={colors.textMuted}
            />

            <FieldLabel text="DESCRIPTION" />
            <TextInput
              style={[styles.input, styles.multiline]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe this photo collection…"
              placeholderTextColor={colors.textMuted}
              multiline
            />

            {personalType === 'PAID' ? (
              <>
                <View style={[styles.detailNote, styles.detailNoteInfo]}>
                  <Text style={styles.detailNoteTitle}>{trAlb('PAID Album Details')}</Text>
                  <Text style={styles.detailNoteText}>{trAlb('• Indexed for facial-recognition search')}</Text>
                  <Text style={styles.detailNoteText}>{trAlb('• Platform takes 30% commission per sale')}</Text>
                  <Text style={styles.detailNoteText}>{trAlb('• Album expires in 6 months with warning')}</Text>
                </View>

                <MoneyInput
                  label="PRICE PER IMAGE"
                  required
                  error={fieldErrors.price ?? fieldErrors.currency}
                  value={price}
                  onChangeText={(v) => {
                    setPrice(v);
                    clearField('price', 'currency');
                  }}
                  currencyId={currencyId}
                  onCurrencyChange={setCurrencyId}
                  currencies={currencies.data ?? []}
                  placeholder="Enter price per photo"
                  disabled={submitting}
                  testID="album-price"
                />
              </>
            ) : (
              <>
                <View style={[styles.detailNote, styles.detailNoteFree]}>
                  <Text style={[styles.detailNoteTitle, { color: colors.success }]}>
                    {trAlb('FREE Album Details')}
                  </Text>
                  <Text style={styles.detailNoteText}>{trAlb('• NOT indexed on public face search')}</Text>
                  <Text style={styles.detailNoteText}>
                    {freeAccess === 'PUBLIC'
                      ? 'Anyone with the album link can open and download'
                      : 'Viewers need the access code that only you share'}
                  </Text>
                  <Text style={styles.detailNoteText}>{trAlb('• Full-resolution downloads enabled')}</Text>
                </View>

                <FieldLabel text="WHO CAN OPEN THIS ALBUM?" />
                <View style={styles.chips} accessibilityRole="radiogroup">
                  {(['PRIVATE', 'PUBLIC'] as const).map((m) => (
                    <Pressable
                      key={m}
                      style={[styles.chip, freeAccess === m && styles.chipActive]}
                      onPress={() => setFreeAccess(m)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: freeAccess === m }}
                      accessibilityLabel={m === 'PRIVATE' ? 'Private, access code required' : 'Public, anyone with the link'}
                      testID={`album-access-${m.toLowerCase()}`}
                    >
                      <Text style={[styles.chipText, freeAccess === m && styles.chipTextActive]}>
                        {m === 'PRIVATE' ? 'Private (access code)' : 'Public (anyone with link)'}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {freeAccess === 'PRIVATE' ? (
                <>
                <FieldLabel text="SEND TO ONE PERSON BY EMAIL (OPTIONAL)" />
                <TextInput
                  style={[styles.input, fieldErrors.recipientEmail ? invalidFieldStyle(colors) : null]}
                  value={recipientEmail}
                  onChangeText={(v) => {
                    setRecipientEmail(v);
                    clearField('recipientEmail');
                  }}
                  placeholder="client@example.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  accessibilityHint={fieldErrors.recipientEmail}
                />
                <FieldError message={fieldErrors.recipientEmail} />

                <View style={styles.row}>
                  <View style={styles.rowItem}>
                    <FieldLabel text="MAX FREE DOWNLOADS" />
                    <TextInput
                      style={styles.input}
                      value={maxFree}
                      onChangeText={(t) => setMaxFree(t.replace(/[^0-9]/g, ''))}
                      placeholder="Blank = all free"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>

                <MoneyInput
                  label="PRICE PER EXTRA PHOTO"
                  value={extraPrice}
                  onChangeText={setExtraPrice}
                  currencyId={currencyId}
                  onCurrencyChange={setCurrencyId}
                  currencies={currencies.data ?? []}
                  placeholder="Blank = no extras"
                  showQuickPick={false}
                  disabled={submitting}
                  testID="album-extra-price"
                />
                </>
                ) : null}
              </>
            )}
          </View>
        )}

        {/* Photos upload section */}
        <View style={styles.formSection} onLayout={(e) => (fieldY.current.photos = e.nativeEvent.layout.y)}>
          <FieldLabel text={sell ? 'ALBUM PHOTOS' : 'ALBUM PHOTOS (OPTIONAL)'} required={sell} />
          <Pressable style={[styles.uploadBox, fieldErrors.photos ? invalidFieldStyle(colors) : null]} onPress={() => { clearField('photos'); void addPhotos(); }}>
            <View style={styles.uploadIcon}>
              <Ionicons name="images" size={22} color={onFill} />
            </View>
            <Text style={styles.uploadTitle}>
              {images.length > 0 ? 'Add more photos' : 'Select photos from library'}
            </Text>
            <Text style={styles.helper}>
              {images.length > 0
                ? `${images.length} photo${images.length === 1 ? '' : 's'} selected`
                : sell ? 'Upload high-resolution images. Buyers find them by their face.' : 'Upload high-resolution images now or add them later.'}
            </Text>
          </Pressable>
          <FieldError message={fieldErrors.photos} />

          {images.length ? (
            <View style={styles.thumbsContainer}>
              <View style={styles.thumbsHeader}>
                <Text style={styles.thumbsTitle}>{pluralize(images.length, 'photo')} ready to upload</Text>
                <Pressable onPress={() => setImages([])} hitSlop={8}>
                  <Text style={styles.clearPhotosText}>{trAlb('Clear all')}</Text>
                </Pressable>
              </View>

              <View style={styles.thumbs}>
                {images.map((img) => (
                  <View key={img.uri} style={styles.thumbWrap}>
                    <Image source={{ uri: img.uri }} style={styles.thumb} contentFit="cover" />
                    <Pressable
                      style={styles.thumbX}
                      onPress={() => removePhoto(img.uri)}
                      hitSlop={6}
                      accessibilityLabel="Remove photo"
                    >
                      <Ionicons name="close" size={11} color={onFill} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>

        {/* Error message */}
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={16} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Upload status message */}
        {uploadStatus ? (
          <View style={styles.statusBox}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.statusText}>{uploadStatus}</Text>
          </View>
        ) : null}

        {/* Action buttons */}
        <View style={styles.actions}>
          <Pressable
            style={[styles.btn, styles.cancel]}
            onPress={() => router.back()}
            disabled={submitting}
          >
            <Text style={styles.cancelText}>{trAlb('Cancel')}</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.create, (submitting || !canCreate) && styles.btnDisabled]}
            onPress={() => void onSubmit()}
            disabled={submitting || !canCreate}
          >
            {submitting ? (
              <ActivityIndicator color={onFill} />
            ) : (
              <Text style={styles.createText}>{sell ? 'Upload and publish' : trAlb('Create Album')}</Text>
            )}
          </Pressable>
        </View>
        </>
        )}
      </ScrollView>

      {/* Event Picker Modal */}
      <Modal
        visible={eventPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEventPickerOpen(false)}
      >
        <GlassScrim style={styles.pickerBackdrop} onPress={() => setEventPickerOpen(false)}>
          <GlassSheetHost style={styles.picker}>
            <View style={styles.pickerHandle} />
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{trAlb('Select Event')}</Text>
              <Pressable onPress={() => setEventPickerOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            {/* Event Search */}
            <View style={styles.pickerSearch}>
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={eventSearch}
                onChangeText={setEventSearch}
                placeholder="Search events by title or client…"
                placeholderTextColor={colors.textMuted}
                style={styles.pickerSearchInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {eventSearch ? (
                <Pressable onPress={() => setEventSearch('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            {events.loading && !events.data ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.xl }} />
            ) : filteredEvents.length === 0 ? (
              <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
                <Text style={styles.helper}>
                  {eventSearch ? 'No events matching search.' : 'No events found.'}
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                {filteredEvents.map((ev) => {
                  const isSelected = selectedEvent?.id === ev.id;
                  return (
                    <Pressable
                      key={ev.id}
                      style={[styles.pickerRow, isSelected && styles.pickerRowSelected]}
                      onPress={() => {
                        applyEvent(ev);
                        setEventPickerOpen(false);
                      }}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.pickerRowTitle} numberOfLines={2}>
                          {ev.title}
                        </Text>
                        <Text style={styles.pickerRowMeta}>
                          {[
                            shortDate(ev.eventDate),
                            ev.clientName ? `Client: ${ev.clientName}` : '',
                            ev.category,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      </View>
                      {isSelected ? (
                        <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                      ) : (
                        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </GlassSheetHost>
        </GlassScrim>
      </Modal>
    </Screen>
  );
}

// ─── Presentational Components ──────────────────────────────────────────

function FieldLabel({ text, required }: { text: string; required?: boolean }) {
  const styles = useStyles();
  return (
    <Text style={styles.fieldLabel}>
      {text} {required ? <Text style={styles.requiredStar}>*</Text> : null}
    </Text>
  );
}

function TypeCard({
  active,
  icon,
  tag,
  title,
  lines,
  onPress,
}: {
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  tag: string;
  title: string;
  lines: string[];
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      style={[styles.typeCard, active && styles.typeCardActive]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.typeHead}>
        <View style={[styles.typeIcon, active && styles.typeIconActive]}>
          <Ionicons name={icon} size={18} color={active ? onFill : colors.textMuted} />
        </View>
        <View style={[styles.radio, active && styles.radioActive]}>
          {active ? <Ionicons name="checkmark" size={11} color={onFill} /> : null}
        </View>
      </View>
      <Text style={styles.typeTag}>{tag}</Text>
      <Text style={styles.typeTitle}>{title}</Text>
      {lines.map((l) => (
        <View key={l} style={styles.typeLine}>
          <Ionicons name="checkmark" size={12} color={active ? colors.primary : colors.textMuted} />
          <Text style={styles.typeLineText}>{l}</Text>
        </View>
      ))}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  scroll: { padding: spacing.lg, gap: spacing.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.xs,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontFamily: fonts.bold, fontSize: 12, color: c.primary, letterSpacing: 1.2 },
  h1: { fontFamily: fonts.bold, fontSize: 24, color: c.text, letterSpacing: -0.5 },

  // Mode segmented control
  modeContainer: {
    flexDirection: 'row',
    backgroundColor: c.surfaceMuted,
    borderRadius: radii.lg,
    padding: 3,
    gap: 3,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  modeTabActive: {
    backgroundColor: c.surface,
    shadowColor: c.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  modeTabText: { fontFamily: fonts.bold, fontSize: 13.5, color: c.textMuted },
  modeTabTextActive: { color: c.primary },

  // Form Section Card
  formSection: {
    backgroundColor: c.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: c.borderSoft,
    padding: spacing.lg,
    gap: spacing.xs,
  },

  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: c.textSoft,
    letterSpacing: 0.6,
    marginTop: spacing.sm,
  },
  requiredStar: { color: c.primary },
  input: {
    borderWidth: 1,
    borderColor: c.borderSoft,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: c.text,
    backgroundColor: c.background,
  },
  multiline: { height: 76, textAlignVertical: 'top', paddingTop: 10 },
  readonly: { backgroundColor: c.surfaceMuted, justifyContent: 'center' },
  readonlyText: { fontFamily: fonts.regular, fontSize: 14, color: c.textSoft },
  helper: { fontFamily: fonts.regular, fontSize: 12, color: c.textMuted, lineHeight: 16 },

  // Selected event card
  selectedEventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: c.tint,
    borderWidth: 1,
    borderColor: c.primary,
  },
  selectedEventIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedEventTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: c.text },
  selectedEventMeta: { fontFamily: fonts.regular, fontSize: 12, color: c.textMuted },
  changeEventBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: c.surface,
  },
  changeEventText: { fontFamily: fonts.bold, fontSize: 12, color: c.primary },

  // Select trigger
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: c.borderSoft,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    height: 46,
    backgroundColor: c.background,
  },
  selectPlaceholder: { fontFamily: fonts.regular, fontSize: 14, color: c.textMuted },

  row: { flexDirection: 'row', gap: spacing.md },
  rowItem: { flex: 1 },

  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: c.tint,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  noteText: { flex: 1, fontFamily: fonts.regular, fontSize: 12.5, color: c.textSoft, lineHeight: 17 },
  bold: { fontFamily: fonts.bold, color: c.primary },

  // Type row
  typeRow: { flexDirection: 'row', gap: spacing.sm },
  typeCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: c.borderSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    backgroundColor: c.background,
    gap: 4,
  },
  typeCardActive: { borderColor: c.primary, backgroundColor: c.tint },
  typeHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.md,
    backgroundColor: c.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeIconActive: { backgroundColor: c.primary },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: c.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { backgroundColor: c.primary, borderColor: c.primary },
  typeTag: { fontFamily: fonts.bold, fontSize: 12, color: c.textMuted, letterSpacing: 0.6 },
  typeTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: c.text, marginBottom: 2 },
  typeLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  typeLineText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: c.textSoft },

  detailNote: { borderRadius: radii.md, padding: spacing.md, gap: 2, marginTop: spacing.xs },
  detailNoteInfo: { backgroundColor: c.tint },
  detailNoteFree: { backgroundColor: c.surfaceMuted },
  detailNoteTitle: { fontFamily: fonts.bold, fontSize: 13, color: c.primary, marginBottom: 2 },
  detailNoteText: { fontFamily: fonts.regular, fontSize: 12, color: c.textSoft, lineHeight: 17 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.borderSoft,
    backgroundColor: c.surface,
  },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontFamily: fonts.bold, fontSize: 12.5, color: c.textSoft },
  chipTextActive: { color: c.textOnPrimary },

  // Upload box
  uploadBox: {
    borderWidth: 1.5,
    borderColor: c.borderSoft,
    borderStyle: 'dashed',
    borderRadius: radii.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    gap: 4,
    backgroundColor: c.background,
  },
  uploadIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  uploadTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: c.text },

  // Thumbs
  thumbsContainer: {
    backgroundColor: c.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.borderSoft,
    padding: spacing.md,
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  thumbsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  thumbsTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: c.text },
  clearPhotosText: { fontFamily: fonts.bold, fontSize: 12, color: c.primary },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  thumbWrap: { width: 62, height: 62, borderRadius: radii.md, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  thumbX: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Error & Status
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: 'rgba(239,68,68,0.08)',
  },
  errorText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: c.error },

  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: c.tint,
  },
  statusText: { fontFamily: fonts.bold, fontSize: 13, color: c.primary },

  // Actions
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: { backgroundColor: c.surfaceMuted },
  cancelText: { fontFamily: fonts.bold, fontSize: 14, color: c.textSoft },
  create: { backgroundColor: c.primary },
  createText: { fontFamily: fonts.bold, fontSize: 14, color: c.textOnPrimary },
  btnDisabled: { opacity: 0.6 },

  // Event Picker Modal
  pickerBackdrop: { flex: 1, justifyContent: 'flex-end' },
  picker: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  pickerHandle: {
    width: 36,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: c.borderSoft,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.xs,
  },
  pickerTitle: { fontFamily: fonts.bold, fontSize: 18, color: c.text },
  pickerSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: radii.md,
    ...glassTile(c),
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  pickerSearchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: c.text, padding: 0 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: c.borderSoft,
  },
  pickerRowSelected: { backgroundColor: c.tint },
  pickerRowTitle: { fontFamily: fonts.bold, fontSize: 15, color: c.text },
  pickerRowMeta: { fontFamily: fonts.regular, fontSize: 12, color: c.textMuted, marginTop: 1 },
}));
