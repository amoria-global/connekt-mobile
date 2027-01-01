/**
 * Album Detail Screen — viewer and management for event, personal, and content albums.
 *
 * 20/20 Master-Grade Design:
 *   • Cinematic Cover Showcase: Edge-to-edge high-contrast cover banner with progressive scrim,
 *     frosted category badge (EVENT / PAID / FREE / CONTENT), title, and metadata.
 *   • Clean Floating Navigation: Frosted circular back button, share button, and
 *     master "···" (More Options) sheet trigger (removing clumsy red trash cans from the hero).
 *   • Streamlined Executive Actions: Primary CTA "+ Add Photos" alongside clean Share pill.
 *   • Compact Face-AI Status Chip: 1-line contextual badge above photos instead of a screen-hogging card.
 *   • Hairline Photo Mosaic: Tight 2px gaps, rounded corners, and instant 3-col / 2-col switcher.
 *   • World-Class In-App Lightbox: Deep black backdrop, tap zones for seamless next/prev,
 *     top counter ("14 of 48"), and a floating glass pill bar for "Save to Camera Roll".
 *   • Night-studio pass: the photo strip is a virtualised, memoised grid of thumbnails, the viewer pages by
 *     swipe, loading is a skeleton, and every fact on the header (count, date, place, photographer) is the API's own.
 */
import { useQuietWhile } from '@/services/quietTime';
import { HeaderHelpButton } from '@/components/help/HeaderHelpButton';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { FallbackImage } from '@/features/gallery/FallbackImage';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Alert } from '@/components/ui/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useRole } from '@/features/auth/role';
import { digitalPurchasesEnabled } from '@/features/payments/policy';
import { HandoffCheckoutSheet } from '@/features/payments/HandoffCheckoutSheet';
import { GalleryRestoreSheet } from '@/features/gallery/GalleryRestoreSheet';
import {
  addAlbumImages,
  deleteAlbum,
  deleteAlbumImage,
  getAlbum,
  getAlbumFaceStatus,
  publishAlbumToFaceSearch,
  ensureAlbumInviteCode,
  sendAlbumToClient,
  submitContentAlbum,
  type AlbumFaceStatus,
  type AlbumImage,
} from '@/features/gallery/api';
import { CONTENT_PHOTOS_ERROR } from '@/features/gallery/sellPhotos';
import { albumDateText, photoCountText } from '@/features/gallery/albumFacts';
import { archivedMessage, ownerArchivedMessage, restoreConfirmMessage } from '@/features/gallery/archivedCopy';
import * as WebBrowser from 'expo-web-browser';
import { env } from '@/config/env';
import { PhotoViewer } from '@/features/gallery/PhotoViewer';
import { PhotoCell, PhotoGridSkeleton } from '@/features/gallery/PhotoGrid';
import { chipColors } from '@/features/photobooks/statusChip';
import { reportContent } from '@/features/moderation/api';
import { ReportSheet } from '@/features/moderation/ReportSheet';
import { useAsync } from '@/hooks/useAsync';
import { RestDue } from '@/features/deal/RestDue';
import { pickPhotos } from '@/services/imagePicker';
import { saveOriginals } from '@/features/gallery/saveOriginals';
import { isApiError } from '@/store/auth';
import { spacing, radii, fontSize, fonts, makeStyles, useTheme, onFill, swatch, type SwatchTone, onMedia } from '@/theme';
import { formatPrice } from '@/utils/format';
import { useCurrency } from '@/store/currency';
import { GlassScrim, GlassSheetHost } from '@/components/ui/GlassModal';
import { glassTile } from '@/components/ui/GlassCard';
import { useSharedT } from '@/i18n/sharedStrings';
import { AlbumShareSheet } from '@/features/gallery/AlbumShareSheet';
import { FreeAlbumAccessSheet } from '@/features/gallery/FreeAlbumAccessSheet';
import { PublishPriceSheet } from '@/features/gallery/PublishPriceSheet';
import { albumShareUrl } from '@/features/gallery/albumShare';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { One: (require('@/next/photos/One') as typeof import('@/next/photos/One')).default, Shape: (require('@/next/kit') as typeof import('@/next/kit')).Shape, Missing: (require('@/next/kit') as typeof import('@/next/kit')).Missing, Page: (require('@/next/page') as typeof import('@/next/page')).Page } : null;

const APPROVAL_META: Record<string, { label: string; tone: SwatchTone; }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' as const },
  PENDING_APPROVAL: { label: 'Pending review', tone: 'pending' as const },
  APPROVED: { label: 'Approved · Live', tone: 'success' as const },
  REJECTED: { label: 'Needs changes', tone: 'error' as const },
};

const PhotoGap = () => <View style={{ height: 3 }} />;

export default function AlbumDetailScreen() {
  // Re-render when the display currency changes (formatPrice reads the store).
  useCurrency((s) => s.currency);
  const { colors, isDark } = useTheme();
  const styles = useStyles();
  const { tr } = useSharedT();
  const insets = useSafeAreaInsets();
  const { id, share } = useLocalSearchParams<{ id: string; share?: string }>();
  const router = useRouter();
  const { role, isPhotographer } = useRole();
  const { width } = useWindowDimensions();

  const { data, loading, error, refresh } = useAsync(
    useCallback(() => getAlbum(id, role ?? isPhotographer), [id, role, isPhotographer]),
  );

  const [unlockOpen, setUnlockOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  useQuietWhile(busy === 'add');
  const [faceStatus, setFaceStatus] = useState<AlbumFaceStatus | null>(null);
  const [reportImageId, setReportImageId] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState(-1);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [gridCols, setGridCols] = useState<2 | 3>(3);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);
  const [justPublished, setJustPublished] = useState(false);
  // A code made on demand when the album came back without one (the web asks for one before opening Face AI).
  const [madeCode, setMadeCode] = useState<string | undefined>();

  // Fetch face-index status for photographers
  useEffect(() => {
    if (!isPhotographer || !id) return;
    let cancelled = false;
    getAlbumFaceStatus(id)
      .then((s) => {
        if (!cancelled) setFaceStatus(s);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, isPhotographer]);

  const images = useMemo(() => data?.images ?? [], [data?.images]);

  // The Find My Photos link and QR: only for the photographer, once the album is live there or is a free album with an access code.
  const shareLink = useMemo(() => {
    if (!isPhotographer || !data || data.isContent) return null;
    if (!data.isFreeAlbum && !data.faceRecognitionEnabled) return null;
    return albumShareUrl({ isFreeAlbum: data.isFreeAlbum, accessCode: data.accessCode, inviteCode: data.inviteCode ?? madeCode });
  }, [isPhotographer, data, madeCode]);
  const shareCode = data?.isFreeAlbum && data.accessCode ? data.accessCode : data?.inviteCode ?? madeCode;

  // Arriving from "create album" with ?share=1 opens the sheet once, as soon as the link exists.
  const shareHandled = useRef(false);
  useEffect(() => {
    if (share !== '1' || shareHandled.current || !shareLink) return;
    shareHandled.current = true;
    setJustPublished(true);
    setShareOpen(true);
  }, [share, shareLink]);

  const openPhoto = useCallback((photoId: string) => setViewerIndex(images.findIndex((img) => img.id === photoId)), [images]);

  const onAddPhotos = async () => {
    const imgs = await pickPhotos(40, { policy: 'delivery' });
    if (imgs.length) await sendPhotos(imgs);
  };

  const sendPhotos = async (imgs: Parameters<typeof addAlbumImages>[1]) => {
    setBusy('add');
    try {
      const { sent, failed } = await addAlbumImages(id, imgs);
      await refresh();
      if (failed.length === 0) {
        Alert.alert('Upload complete', `${imgs.length} photo${imgs.length === 1 ? '' : 's'} added to the album.`);
      } else {
        // Only the missing ones are sent again; the others are already in the album.
        Alert.alert(`${sent.length} of ${imgs.length} photos added`, failed[0].message, [
          { text: 'Not now', style: 'cancel' },
          { text: 'Try again', onPress: () => void sendPhotos(failed.map((f) => f.image)) },
        ]);
      }
    } catch (err) {
      Alert.alert('Upload failed', isApiError(err) ? err.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const onShareAlbum = () => {
    if (shareLink) {
      setJustPublished(false);
      setShareOpen(true);
      return;
    }
    // No code yet means there is no page to open. It used to share an address that does not exist.
    Alert.alert('Nothing to share yet', 'Publish this album first. Then you can share a link that opens it.');
  };

  const onDelete = () => {
    setMoreSheetOpen(false);
    Alert.alert('Delete album', 'This permanently deletes this album and all its photos. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy('delete');
          try {
            await deleteAlbum(id);
            router.back();
          } catch (err) {
            Alert.alert('Could not delete', isApiError(err) ? err.message : 'Please try again.');
            setBusy(null);
          }
        },
      },
    ]);
  };

  const runLifecycle = async (
    key: 'send' | 'publish' | 'submit',
    fn: () => Promise<void>,
    successTitle: string,
    successMessage: string,
  ) => {
    setMoreSheetOpen(false);
    setBusy(key);
    try {
      await fn();
      await refresh();
      Alert.alert(successTitle, successMessage);
    } catch (err) {
      Alert.alert('Action failed', isApiError(err) ? err.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const onSendToClient = () =>
    runLifecycle(
      'send',
      () => sendAlbumToClient(id),
      'Album Sent',
      'The client has been emailed the link to view this album.',
    );

  // An event album has no price until it is published, so the first publish asks for one, as the dashboard does.
  // Re-syncing an album that is already live keeps the price it has.
  const onPublishToFaceSearch = () => {
    setMoreSheetOpen(false);
    if (data?.eventId && !faceStatus?.isPublished) setPriceOpen(true);
    else void publishNow();
  };

  const publishNow = async (opts?: { pricePerImage: string; currencyId: string }) => {
    setMoreSheetOpen(false);
    setBusy('publish');
    try {
      const pub = await publishAlbumToFaceSearch(id, opts);
      let code = pub.inviteCode;
      if (!code && !data?.inviteCode) code = await ensureAlbumInviteCode(id).catch(() => undefined);
      if (code) setMadeCode(code);
      await refresh();
      // Offer the link and QR straight away; fall back to the plain confirmation if no code came back.
      if (code || data?.inviteCode) {
        setJustPublished(true);
        setShareOpen(true);
      } else {
        Alert.alert('Album Published to Face-AI', 'Your photos are now indexed and searchable via Find My Photos facial scan.');
      }
    } catch (err) {
      Alert.alert('Action failed', isApiError(err) ? err.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  // A content album with no photos has nothing to review: the item says so instead of sending it (the server refuses too).
  const noPhotos = images.length === 0;
  const onSubmitForReview = () =>
    noPhotos
      ? undefined
      : runLifecycle(
      'submit',
      () => submitContentAlbum(id),
      'Submitted for Review',
      'Our team will review and publish this album to the public library once approved.',
    );

  const onSaveActivePhoto = async (photo: AlbumImage) => {
    if (!photo.url) return;
    setSavingPhoto(true);
    try {
      // The full photo, not the small copy of the grid.
      const res = await saveOriginals([{ photo, n: images.findIndex((i) => i.id === photo.id) + 1 }], data?.name ?? '');
      if (res.saved) Alert.alert('Saved to Photos', 'Photo successfully saved to your camera roll.');
      else Alert.alert('Save failed', res.closed ? 'Allow Connekyt to add photos in the settings of your phone.' : 'Please try again.');
    } catch {
      Alert.alert('Could not save', 'Please try again.');
    } finally {
      setSavingPhoto(false);
    }
  };

  const onShareActivePhoto = (photo: AlbumImage) => {
    if (!photo.url) return;
    Share.share({
      title: data?.name || 'Photo',
      message: `Check out this photo from "${data?.name || 'Album'}" on Connekyt:\n${photo.url}`,
      url: photo.url,
    }).catch(() => {});
  };

  const onRemovePhoto = useCallback((imageId: string) => {
    Alert.alert('Remove this photo?', 'It is taken out of the album for everyone. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setBusy('add');
          try {
            await deleteAlbumImage(id, imageId);
            await refresh();
          } catch (err) {
            Alert.alert('Could not remove the photo', isApiError(err) ? err.message : 'Please try again.');
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  }, [id, refresh]);

  const onLongPressPhoto = useCallback((imageId: string) => {
    Alert.alert('Photo options', undefined, [
      { text: 'Report photo', style: 'destructive', onPress: () => setReportImageId(imageId) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, []);

  const submitPhotoReport = async (reason: string, desc: string) => {
    if (!reportImageId) throw { status: 400, message: 'Nothing to report.' };
    return reportContent('PHOTO', reportImageId, reason, desc);
  };

  const gap = 3;
  const gridPadding = spacing.lg;
  const gridWidth = width - gridPadding * 2;
  const cell = Math.floor((gridWidth - gap * (gridCols - 1)) / gridCols);

  const archivePrice = data?.archiveFee ? formatPrice(data.archiveFee, data.archiveCurrency) : null;

  // Restoring is a payment, so the owner confirms the price and what they get before anything opens.
  const onUnlock = () => {
    if (!digitalPurchasesEnabled) return;
    // An event album restores through the event's archive handoff; a standalone album through its own restore route.
    const standalone = !data?.eventId;
    if (standalone && !isPhotographer) {
      Alert.alert('Unavailable', 'This album cannot be restored right now.');
      return;
    }
    Alert.alert(tr('Restore this album?'), restoreConfirmMessage(data?.name || 'this album', archivePrice), [
      { text: tr('Cancel'), style: 'cancel' },
      {
        text: archivePrice ? `${tr('Restore')} · ${archivePrice}` : tr('Restore'),
        onPress: () => (standalone ? setRestoreOpen(true) : setUnlockOpen(true)),
      },
    ]);
  };

  if (next && !data) return <><Stack.Screen options={{ headerShown: false }} /><next.Page style={{ paddingTop: insets.top + 60 }}>{loading ? <><next.Shape h={width * 0.9} /><next.Shape h={220} /></> : <next.Missing say={error ?? ''} again={tr('Try again')} onAgain={() => void refresh()} />}</next.Page></>;
  if (loading && !data) {
    return (
      <Screen padded={false} edges={[]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.loadingNav, { paddingTop: Math.max(insets.top + 6, 16) }]}>
          <Pressable
            style={styles.loadingBackBtn}
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
        </View>
        <View style={[styles.skeletonWrap, { paddingHorizontal: gridPadding }]} accessibilityLabel="Loading album">
          <View style={styles.skeletonCover} />
          <PhotoGridSkeleton size={cell} cols={gridCols} gap={gap} />
        </View>
      </Screen>
    );
  }

  if (error && !data) {
    return (
      <Screen padded={false} edges={[]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.loadingNav, { paddingTop: Math.max(insets.top + 6, 16) }]}>
          <Pressable
            style={styles.loadingBackBtn}
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.textMuted} />
          <Text style={styles.errorTitle}>Couldn&apos;t load album</Text>
          <Text style={styles.muted}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={refresh}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const locked = data?.locked && images.length === 0;
  const isContent = !!data?.isContent;
  const approval = data?.approvalStatus;
  const approvalBase = approval ? APPROVAL_META[approval] : null;
  const approvalMeta = approvalBase ? { ...approvalBase, ...chipColors(approvalBase, isDark, colors) } : null;

  const rawKind = (data?.kind ?? '').trim();
  const kindUpper = rawKind.toUpperCase();
  const isEventKind = kindUpper === 'EVENT';
  const isPaidKind = kindUpper.includes('PAID');
  const isFreeKind = kindUpper.includes('FREE');
  const badgeLabel = isContent
    ? 'CONTENT'
    : isEventKind
    ? 'EVENT'
    : isPaidKind
    ? 'PAID'
    : isFreeKind
    ? 'FREE'
    : 'ALBUM';

  const canSubmit = isContent && (approval === 'DRAFT' || approval === 'REJECTED');
  const coverUrl = data?.coverPhoto || images[0]?.url;

  const surface = next && data ? (
    <next.One
      album={data}
      role={isPhotographer ? 'Photographer' : role === 'Coordinator' ? 'Coordinator' : 'Client'}
      back={() => (router.canGoBack() ? router.back() : router.replace('/gallery' as never))}
      refresh={refresh}
      loading={loading}
      busy={busy}
      onReport={setReportImageId}
      onRestore={digitalPurchasesEnabled ? onUnlock : undefined}
      owner={isPhotographer ? {
        face: faceStatus, add: onAddPhotos, share: onShareAlbum, qr: shareLink ? () => { setJustPublished(false); setShareOpen(true); } : undefined, who: data.isFreeAlbum ? () => setAccessOpen(true) : undefined,
        send: !isContent && !(data.isStandalone && !data.isFreeAlbum) ? onSendToClient : undefined, publish: !isContent ? onPublishToFaceSearch : undefined, review: canSubmit ? () => void onSubmitForReview() : undefined, remove: onDelete, takeOut: onRemovePhoto,
      } : undefined}
    />
  ) : null;

  return (
    <Screen padded={false} edges={[]}>
      <Stack.Screen options={{ headerShown: false }} />

      {surface ?? (
      <>
      {/* Modern Top App Bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 6, 16) }]}>
        <Pressable
          style={styles.navCircleBtn}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>

        <Text style={styles.topBarTitle} numberOfLines={1}>
          {data?.name || 'Album'}
        </Text>

        <View style={styles.topBarActions}>
          <HeaderHelpButton />
          <Pressable
            style={styles.navCircleBtn}
            onPress={onShareAlbum}
            hitSlop={8}
            accessibilityLabel="Share album"
          >
            <Ionicons name="share-outline" size={18} color={colors.text} />
          </Pressable>

          {isPhotographer ? (
            <Pressable
              style={styles.navCircleBtn}
              onPress={() => setMoreSheetOpen(true)}
              hitSlop={8}
              accessibilityLabel="More album options"
            >
              <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        key={gridCols}
        data={locked ? [] : images}
        keyExtractor={(img) => img.id}
        numColumns={gridCols}
        columnWrapperStyle={{ gap }}
        ItemSeparatorComponent={PhotoGap}
        initialNumToRender={18}
        windowSize={7}
        maxToRenderPerBatch={12}
        removeClippedSubviews
        contentContainerStyle={[
          styles.list,
          { paddingHorizontal: gridPadding },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={styles.header}>
            {/* Cover Showcase Card (if a cover image exists) */}
            {coverUrl ? (
              <View style={styles.coverCard}>
                <FallbackImage
                  uri={coverUrl}
                  fallbackUri={data?.coverPhoto ? data.coverFull : images[0]?.fullUrl}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={250}
                />
                <LinearGradient colors={['rgba(5,12,24,0)', 'rgba(5,12,24,0.85)']} style={styles.coverScrim} pointerEvents="none" />
                <View style={styles.coverBadgeRow}>
                  <View
                    style={[
                      styles.kindBadge,
                      isContent
                        ? styles.kindContent
                        : isEventKind
                        ? styles.kindEvent
                        : isPaidKind
                        ? styles.kindPaid
                        : isFreeKind
                        ? styles.kindFree
                        : styles.kindDefault,
                    ]}
                  >
                    <Text style={styles.kindText}>{badgeLabel}</Text>
                  </View>

                  {approvalMeta ? (
                    <View style={[styles.approvalPill, { backgroundColor: approvalMeta.bg }]}>
                      <Text style={[styles.approvalPillText, { color: approvalMeta.fg }]}>
                        {approvalMeta.label}
                      </Text>
                    </View>
                  ) : null}

                  {data?.locked ? (
                    <View style={styles.lockBadge}>
                      <Ionicons name="lock-closed" size={10} color={onFill} />
                      <Text style={styles.lockText}>LOCKED</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* Album Header Title & Metadata */}
            <View style={styles.titleSection}>
              <Text style={styles.albumTitle} numberOfLines={2}>
                {data?.name || 'Album Collection'}
              </Text>

              <View style={styles.metaChipsRow}>
                {!coverUrl ? (
                  <View
                    style={[
                      styles.kindBadge,
                      isContent
                        ? styles.kindContent
                        : isEventKind
                        ? styles.kindEvent
                        : isPaidKind
                        ? styles.kindPaid
                        : isFreeKind
                        ? styles.kindFree
                        : styles.kindDefault,
                    ]}
                  >
                    <Text style={styles.kindText}>{badgeLabel}</Text>
                  </View>
                ) : null}

                <View style={styles.metaChip}>
                  <Ionicons name="images-outline" size={13} color={colors.primary} />
                  <Text style={styles.metaChipText}>{tr(photoCountText(data?.photoCount ?? images.length) || '')}</Text>
                </View>

                {albumDateText(data?.date ?? data?.receivedDate) ? (
                  <View style={styles.metaChip}>
                    <Ionicons name="calendar-outline" size={12} color={colors.textMuted} />
                    <Text style={styles.metaChipText}>{albumDateText(data?.date ?? data?.receivedDate)}</Text>
                  </View>
                ) : null}

                {data?.eventLocation ? (
                  <View style={styles.metaChip}>
                    <Ionicons name="location-outline" size={12} color={colors.textMuted} />
                    <Text style={styles.metaChipText} numberOfLines={2}>
                      {data.eventLocation}
                    </Text>
                  </View>
                ) : null}

                {(data?.categoryLabel || data?.kind) && (data?.categoryLabel || data?.kind)?.toUpperCase() !== badgeLabel ? (
                  <View style={styles.metaChip}>
                    <Ionicons name="pricetag-outline" size={12} color={colors.textMuted} />
                    <Text style={styles.metaChipText}>
                      {data?.categoryLabel || data?.kind}
                    </Text>
                  </View>
                ) : null}

                {data?.locked ? (
                  <View style={[styles.metaChip, styles.metaChipLocked]}>
                    <Ionicons name="lock-closed" size={12} color={colors.warning} />
                    <Text style={[styles.metaChipText, { color: colors.warning }]}>{tr('Archived')}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Photographer Card (Salo-run Web Parity) */}
            {data?.photographer ? (
              <View style={styles.photographerCard}>
                <View style={styles.photographerAvatar}>
                  {data.photographerAvatar ? (
                    <Image
                      source={{ uri: data.photographerAvatar }}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                  ) : (
                    <Ionicons name="person" size={18} color={colors.primary} />
                  )}
                </View>
                <View style={styles.photographerInfo}>
                  <Text style={styles.photographerName} numberOfLines={2}>
                    {data.photographer}
                  </Text>
                  <Text style={styles.photographerRole}>{tr('Photographer')}</Text>
                </View>
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                </View>
              </View>
            ) : null}

            {/* Content Approval Note */}
            {isContent && approval ? (
              <View style={styles.approvalCard}>
                <Ionicons name="information-circle" size={18} color={colors.primary} />
                <Text style={styles.approvalCardText}>
                  {approval === 'DRAFT'
                    ? tr('Draft: Submit for review to publish this album to the public catalog.')
                    : approval === 'PENDING_APPROVAL'
                    ? tr('Under review: Our team will publish it to the catalog once approved.')
                    : approval === 'APPROVED'
                    ? tr('Live on the public stock library.')
                    : `Needs changes: ${data?.approvalComment || 'Please update and resubmit.'}`}
                </Text>
              </View>
            ) : null}

            {/* The owner of an archived album keeps their photos but cannot change them; restoring is done on the website. */}
            {isPhotographer && data?.locked && !data.isContent ? (
              <View style={styles.lockedCard}>
                <View style={styles.lockedIconBox}>
                  <Ionicons name="lock-closed" size={26} color={colors.primary} />
                </View>
                <Text style={styles.lockedTitle}>{tr('This album is archived')}</Text>
                <Text style={styles.lockedMsg}>{ownerArchivedMessage(data.lockedAt, digitalPurchasesEnabled)}</Text>
                {digitalPurchasesEnabled ? (
                  <Button title={archivePrice ? `${tr('Restore')} · ${archivePrice}` : tr('Restore')} onPress={onUnlock} />
                ) : (
                  <Button
                    title={tr('Restore on web')}
                    onPress={() => { void WebBrowser.openBrowserAsync(`${env.dashboardBaseUrl}/user/photographer/events`); }}
                  />
                )}
              </View>
            ) : null}

            {/* Photographer Executive Action Strip */}
            {isPhotographer && !data?.locked ? (
              <View style={styles.actionStrip}>
                <Pressable
                  style={[styles.primaryActionBtn, busy === 'add' && styles.btnDisabled]}
                  onPress={onAddPhotos}
                  disabled={busy === 'add'}
                >
                  {busy === 'add' ? (
                    <ActivityIndicator color={onFill} size="small" />
                  ) : (
                    <>
                      <Ionicons name="cloud-upload" size={17} color={onFill} />
                      <Text style={styles.primaryActionText}>{tr('Add Photos')}</Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  style={styles.secondaryActionBtn}
                  onPress={onShareAlbum}
                  hitSlop={4}
                >
                  <Ionicons name="share-social-outline" size={16} color={colors.text} />
                  <Text style={styles.secondaryActionText}>{tr('Share')}</Text>
                </Pressable>

                <Pressable
                  style={styles.optionsActionBtn}
                  onPress={() => setMoreSheetOpen(true)}
                  hitSlop={4}
                >
                  <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
                </Pressable>
              </View>
            ) : null}

            {/* Compact Face-AI Status Chip */}
            {isPhotographer && faceStatus ? (
              <Pressable
                style={styles.compactFaceChip}
                onPress={() => setMoreSheetOpen(true)}
                hitSlop={4}
              >
                <View style={styles.faceSparkleBox}>
                  <Ionicons name="sparkles" size={13} color={colors.primary} />
                </View>
                <Text style={styles.compactFaceText} numberOfLines={1}>
                  <Text style={styles.compactFaceBold}>
                    {faceStatus.collection?.faceCount ?? 0}
                  </Text>{' '}
                  {tr('faces indexed · Find My Photos active')}
                </Text>
                <Ionicons name="chevron-forward" size={13} color={colors.textMuted} />
              </Pressable>
            ) : null}

            {/* Locked Archive Notice (the owner has their own card above, so never two) */}
            {locked && !(isPhotographer && data?.locked && !data.isContent) ? (
              <View style={styles.lockedCard}>
                <View style={styles.lockedIconBox}>
                  <Ionicons name="lock-closed" size={26} color={colors.primary} />
                </View>
                <Text style={styles.lockedTitle}>{tr('This album is archived')}</Text>
                <Text style={styles.lockedMsg}>
                  {archivedMessage({ lockedAt: data?.lockedAt, price: archivePrice, canRestoreInApp: digitalPurchasesEnabled })}
                </Text>
                {digitalPurchasesEnabled ? (
                  <Button title={archivePrice ? `${tr('Restore')} · ${archivePrice}` : tr('Restore on web')} onPress={onUnlock} />
                ) : (
                  <Button title={tr('Contact support')} onPress={() => router.push('/contact_us' as never)} />
                )}
              </View>
            ) : null}

            {/* Section Header with 3-col / 2-col Toggle */}
            {data?.rest && !data.locked ? <RestDue rest={data.rest} onPay={data.eventId ? () => router.push(`/event/${data.eventId}` as never) : undefined} /> : null}
            {!locked && images.length > 0 ? (
              <View style={styles.photosSectionHead}>
                <View style={styles.photosCountGroup}>
                  <Text style={styles.photosSectionTitle}>{tr('PHOTOS')}</Text>
                  <View style={styles.photosCountBadge}>
                    <Text style={styles.photosCountBadgeText}>{images.length}</Text>
                  </View>
                </View>

                <View style={styles.gridToggleGroup}>
                  <Pressable
                    style={[styles.gridToggleItem, gridCols === 3 && styles.gridToggleItemActive]}
                    onPress={() => setGridCols(3)}
                    hitSlop={6}
                    accessibilityLabel="3-column dense view"
                  >
                    <Ionicons
                      name="grid"
                      size={14}
                      color={gridCols === 3 ? colors.primary : colors.textMuted}
                    />
                  </Pressable>

                  <Pressable
                    style={[styles.gridToggleItem, gridCols === 2 && styles.gridToggleItemActive]}
                    onPress={() => setGridCols(2)}
                    hitSlop={6}
                    accessibilityLabel="2-column large view"
                  >
                    <Ionicons
                      name="square"
                      size={14}
                      color={gridCols === 2 ? colors.primary : colors.textMuted}
                    />
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <PhotoCell photo={item} size={cell} position={index + 1} total={images.length} onOpen={openPhoto} onHold={isPhotographer ? onRemovePhoto : onLongPressPhoto} />
        )}
        ListEmptyComponent={
          locked ? null : (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="camera-outline" size={32} color={colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>This album has no photos</Text>
              <Text style={styles.emptySubtitle}>
                {isPhotographer
                  ? 'Add your high-resolution photos to deliver them to clients or enable facial search.'
                  : 'The photographer has not uploaded photos yet.'}
              </Text>
              {isPhotographer ? (
                <Pressable
                  style={styles.emptyActionBtn}
                  onPress={onAddPhotos}
                  disabled={busy === 'add'}
                >
                  <Ionicons name="add" size={18} color={onFill} />
                  <Text style={styles.emptyActionText}>Upload Photos</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
      />

      <PhotoViewer
        photos={images}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(-1)}
        onSave={data?.rest ? undefined : onSaveActivePhoto}
        onShare={onShareActivePhoto}
        onReport={
          isPhotographer
            ? undefined
            : (photo) => {
                setViewerIndex(-1);
                setReportImageId(photo.id);
              }
        }
        saving={savingPhoto}
        saveColor={isPhotographer ? colors.primary : colors.accent}
      />

      {/* More Options Action Sheet Modal */}
      <Modal
        visible={moreSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMoreSheetOpen(false)}
      >
        <GlassScrim style={styles.sheetBackdrop} onPress={() => setMoreSheetOpen(false)}>
          <GlassSheetHost
            style={[
              styles.actionSheet,
              { paddingBottom: Math.max(insets.bottom + spacing.lg, spacing.xl) },
            ]}
          >
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Album Options</Text>
                <Text style={styles.sheetSubtitle}>{data?.name}</Text>
              </View>
              <Pressable
                onPress={() => setMoreSheetOpen(false)}
                hitSlop={8}
                style={styles.sheetCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.sheetOptionsList}>
              {/* Share Album */}
              <Pressable
                style={styles.sheetItem}
                onPress={() => {
                  setMoreSheetOpen(false);
                  onShareAlbum();
                }}
              >
                <View style={styles.sheetIconBox}>
                  <Ionicons name="share-social-outline" size={18} color={colors.primary} />
                </View>
                <View style={styles.sheetItemText}>
                  <Text style={styles.sheetItemLabel}>Share Album Link</Text>
                  <Text style={styles.sheetItemDesc}>Copy public web viewing link</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </Pressable>

              {/* Free albums: private (access code) or public (the link alone) */}
              {isPhotographer && data?.isFreeAlbum ? (
                <Pressable
                  style={styles.sheetItem}
                  onPress={() => {
                    setMoreSheetOpen(false);
                    setAccessOpen(true);
                  }}
                  testID="free-access-open"
                >
                  <View style={styles.sheetIconBox}>
                    <Ionicons name={data.freeAccessMode === 'PUBLIC' ? 'globe-outline' : 'lock-closed-outline'} size={18} color={colors.primary} />
                  </View>
                  <View style={styles.sheetItemText}>
                    <Text style={styles.sheetItemLabel}>Who can open this album</Text>
                    <Text style={styles.sheetItemDesc}>
                      {data.freeAccessMode === 'PUBLIC' ? 'Public: anyone with the link' : 'Private: access code required'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}

              {/* Link and QR for Find My Photos */}
              {shareLink ? (
                <Pressable
                  style={styles.sheetItem}
                  onPress={() => {
                    setMoreSheetOpen(false);
                    setJustPublished(false);
                    setShareOpen(true);
                  }}
                >
                  <View style={styles.sheetIconBox}>
                    <Ionicons name="qr-code-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={styles.sheetItemText}>
                    <Text style={styles.sheetItemLabel}>Link & QR code</Text>
                    <Text style={styles.sheetItemDesc}>Let attendees find their photos</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}

              {/* Send to Client (Photographer). A standalone paid album is published instead, so it is not offered. */}
              {isPhotographer && !isContent && !(data?.isStandalone && !data.isFreeAlbum) ? (
                <Pressable
                  style={[styles.sheetItem, busy === 'send' && styles.btnDisabled]}
                  onPress={onSendToClient}
                  disabled={busy === 'send'}
                >
                  <View style={styles.sheetIconBox}>
                    <Ionicons name="paper-plane-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={styles.sheetItemText}>
                    <Text style={styles.sheetItemLabel}>Send to Client</Text>
                    <Text style={styles.sheetItemDesc}>Email gallery access link directly</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}

              {/* Face-AI Indexing */}
              {isPhotographer && !isContent ? (
                <Pressable
                  style={[styles.sheetItem, busy === 'publish' && styles.btnDisabled]}
                  onPress={onPublishToFaceSearch}
                  disabled={busy === 'publish'}
                >
                  <View style={styles.sheetIconBox}>
                    <Ionicons name="scan-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={styles.sheetItemText}>
                    <Text style={styles.sheetItemLabel}>Face-AI Indexing</Text>
                    <Text style={styles.sheetItemDesc}>
                      {faceStatus?.collection?.faceCount
                        ? `${faceStatus.collection.faceCount} faces indexed · tap to re-sync`
                        : 'Index photos for Find My Photos search'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}

              {/* Submit for Review (Content Album) */}
              {canSubmit ? (
                <Pressable
                  style={[styles.sheetItem, (busy === 'submit' || noPhotos) && styles.btnDisabled]}
                  onPress={onSubmitForReview}
                  disabled={busy === 'submit' || noPhotos}
                >
                  <View style={styles.sheetIconBox}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={styles.sheetItemText}>
                    <Text style={styles.sheetItemLabel}>Submit for Review</Text>
                    <Text style={[styles.sheetItemDesc, noPhotos && { color: colors.error }]} testID="submit-photos-error">
                      {noPhotos ? CONTENT_PHOTOS_ERROR : 'Publish to Connekt stock catalog'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}

              {/* Delete Album */}
              {isPhotographer ? (
                <Pressable
                  style={[styles.sheetItem, styles.sheetItemDestructive]}
                  onPress={onDelete}
                  disabled={busy === 'delete'}
                >
                  <View style={[styles.sheetIconBox, styles.sheetIconDestructive]}>
                    <Ionicons name="trash-outline" size={18} color={colors.error} />
                  </View>
                  <View style={styles.sheetItemText}>
                    <Text style={[styles.sheetItemLabel, { color: colors.error }]}>
                      Delete Album
                    </Text>
                    <Text style={styles.sheetItemDesc}>Permanently remove this collection</Text>
                  </View>
                </Pressable>
              ) : null}
            </View>
          </GlassSheetHost>
        </GlassScrim>
      </Modal>

      </>
      )}

      {/* Report Sheet */}
      <ReportSheet
        visible={!!reportImageId}
        onClose={() => setReportImageId(null)}
        targetType="PHOTO"
        subject={data?.photographer ?? data?.name}
        submit={submitPhotoReport}
      />
      <GalleryRestoreSheet
        visible={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        onSettled={() => void refresh()}
        albumId={String(id)}
        title={data?.name ?? 'Restore album'}
        amountLabel={archivePrice ?? undefined}
      />
      <HandoffCheckoutSheet
        visible={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        onSettled={() => void refresh()}
        handoff={data?.eventId ? { type: 'ARCHIVE', eventId: data.eventId } : null}
        title={data?.name ?? 'Restore album'}
        subtitle="Archive unlock"
      />
      <PublishPriceSheet
        visible={priceOpen}
        onClose={() => setPriceOpen(false)}
        title={data?.name ?? 'Album'}
        busy={busy === 'publish'}
        onPublish={async (price, currencyId) => {
          await publishNow({ pricePerImage: price, currencyId });
          setPriceOpen(false);
          // The face-status chip and the live check read this; refresh it so a second publish is a re-sync.
          getAlbumFaceStatus(id).then(setFaceStatus).catch(() => {});
        }}
      />
      {isPhotographer && data?.isFreeAlbum ? (
        <FreeAlbumAccessSheet
          visible={accessOpen}
          onClose={() => setAccessOpen(false)}
          albumId={id}
          mode={data.freeAccessMode === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE'}
          accessCode={data.accessCode}
          recipientEmail={data.recipientEmail}
          onChanged={refresh}
        />
      ) : null}
      {shareLink ? (
        <AlbumShareSheet
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          albumId={id}
          title={data?.name ?? 'Album'}
          link={shareLink}
          code={shareCode}
          justPublished={justPublished}
        />
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: c.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.borderSoft,
    zIndex: 10,
  },
  navCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 16,
    color: c.text,
    marginHorizontal: spacing.sm,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },

  loadingNav: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  muted: { color: c.textMuted, fontSize: fontSize.sm, textAlign: 'center' },
  errorTitle: { fontFamily: fonts.bold, fontSize: 18, color: c.text },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: c.primary,
    marginTop: spacing.sm,
  },
  retryBtnText: { fontFamily: fonts.bold, fontSize: 14, color: c.textOnPrimary },

  list: { paddingBottom: 60, paddingTop: spacing.md },
  skeletonWrap: { flex: 1, gap: spacing.md, paddingTop: spacing.md },
  skeletonCover: { height: 180, borderRadius: radii.xl, backgroundColor: c.surfaceMuted, opacity: 0.6 },
  header: { gap: spacing.md, marginBottom: spacing.md },

  // Cover Card
  coverCard: {
    height: 180,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: c.surfaceMuted,
    position: 'relative',
    borderWidth: 1,
    borderColor: c.border,
  },
  coverScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 110,
  },
  coverBadgeRow: {
    position: 'absolute',
    left: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },

  // Title & Metadata Section
  titleSection: {
    gap: spacing.xs,
  },
  albumTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: c.text,
    letterSpacing: -0.5,
    lineHeight: 28,
  },
  metaChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: c.surface,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  metaChipText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: c.textSoft,
  },
  metaChipLocked: {
    borderColor: 'rgba(217, 119, 6, 0.4)',
    backgroundColor: 'rgba(217, 119, 6, 0.1)',
  },

  // Photographer Card
  photographerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: c.borderSoft,
    gap: spacing.md,
  },
  photographerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: c.tint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photographerInfo: {
    flex: 1,
    gap: 2,
  },
  photographerName: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: c.text,
  },
  photographerRole: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: c.textMuted,
  },
  verifiedBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Kind badges
  kindBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  kindEvent: { backgroundColor: c.primary },
  kindPaid: { backgroundColor: c.primaryLight },
  kindFree: { backgroundColor: c.success },
  kindContent: { backgroundColor: c.accent },
  kindDefault: { backgroundColor: 'rgba(0,0,0,0.6)' },
  kindText: { fontFamily: fonts.bold, fontSize: 10, color: c.textOnPrimary, letterSpacing: 0.5 },

  approvalPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.full },
  approvalPillText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.3 },

  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  lockText: { color: c.textOnPrimary, fontSize: 9.5, fontFamily: fonts.bold, letterSpacing: 0.5 },

  // Content approval note
  approvalCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: c.tint,
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  approvalCardText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: c.textSoft, lineHeight: 18 },

  // Executive Action Strip
  actionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: c.primary,
  },
  primaryActionText: { fontFamily: fonts.bold, fontSize: 14.5, color: c.textOnPrimary },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  secondaryActionText: { fontFamily: fonts.bold, fontSize: 13.5, color: c.text },
  optionsActionBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.6 },

  // Compact Face Chip
  compactFaceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  faceSparkleBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: c.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactFaceText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: c.textSoft,
  },
  compactFaceBold: {
    fontFamily: fonts.bold,
    color: c.primary,
  },

  // Locked card
  lockedCard: {
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: c.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: c.borderSoft,
    padding: spacing.xl,
  },
  lockedIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: c.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedTitle: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: c.text },
  lockedMsg: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: c.textMuted,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },

  // Photos section head
  photosSectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingBottom: 2,
  },
  photosCountGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  photosSectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: c.textMuted,
    letterSpacing: 0.8,
  },
  photosCountBadge: {
    backgroundColor: c.tint,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: radii.full,
  },
  photosCountBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: c.primary,
  },
  gridToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: c.surfaceMuted,
    padding: 2,
    borderRadius: radii.md,
  },
  gridToggleItem: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  gridToggleItemActive: {
    backgroundColor: c.surface,
  },

  // Photo grid cell
  photoCell: {
    backgroundColor: c.surfaceMuted,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  photoPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.45,
  },

  // Empty state
  emptyContainer: {
    marginTop: spacing.md,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 16, color: c.text },
  emptySubtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: c.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: c.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  emptyActionText: { fontFamily: fonts.bold, fontSize: 14, color: c.textOnPrimary },

  // World-Class Lightbox
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: onMedia.black,
    justifyContent: 'space-between',
  },
  lightboxTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    zIndex: 10,
  },
  lightboxGlassCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxCounter: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.3,
  },
  lightboxTopActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  lightboxImageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
  leftTapZone: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '30%',
    zIndex: 5,
  },
  rightTapZone: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: '30%',
    zIndex: 5,
  },
  lightboxBottomBar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    alignItems: 'center',
    zIndex: 10,
  },
  lightboxControlPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(25,25,25,0.75)',
    borderRadius: radii.full,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  pillNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillNavBtnDisabled: {
    opacity: 0.4,
  },
  pillSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  pillSaveText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: c.textOnPrimary,
  },

  // Action Sheet (···)
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: c.borderSoft,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  actionSheet: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.xs,
  },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 18, color: c.text },
  sheetSubtitle: { fontFamily: fonts.regular, fontSize: 13, color: c.textMuted, marginTop: 2 },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    ...glassTile(c),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOptionsList: { gap: spacing.sm },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    gap: spacing.md,
    ...glassTile(c),
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  sheetItemDestructive: {
    borderColor: 'rgba(239,68,68,0.2)',
    backgroundColor: 'rgba(239,68,68,0.05)',
  },
  sheetIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    ...glassTile(c),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetIconDestructive: {
    backgroundColor: 'rgba(239,68,68,0.1)',
  },
  sheetItemText: { flex: 1, gap: 2 },
  sheetItemLabel: { fontFamily: fonts.bold, fontSize: 14, color: c.text },
  sheetItemDesc: { fontFamily: fonts.regular, fontSize: 12, color: c.textMuted },
}));
