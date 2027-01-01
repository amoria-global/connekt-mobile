import { fetchJourney, wantsStudio } from '@/features/onboarding/api';
import { MatchingInProgressHost } from '@/features/hybrid/MatchingInProgress';
import {
  addNotificationResponseListener,
  consumeInitialNotificationResponse,
  registerForPushNotifications,
  startPushTokenRefreshListener,
} from '@/features/notifications/push';
import { notificationTarget, shouldNavigateToTarget } from '@/features/notifications/routing';
import {
  clearOfferNotifications,
  GlobalOpportunityCallNotifier,
  showIncomingOpportunity,
} from '@/features/hybrid/GlobalOpportunityCallNotifier';
import { InAppNotificationWatcher } from '@/features/notifications/InAppNotificationWatcher';
import { BookingRequestCallNotifier } from '@/features/bookings/BookingRequestCallNotifier';
import { showIncomingRequest } from '@/features/bookings/incomingRequests';
import { useRole } from '@/features/auth/role';
import { nextNudgeState, parseNudgeState, shouldOpenSetup } from '@/features/onboarding/setupNudge';
import { storage, StorageKeys } from '@/services/storage';
import { useAuth } from '@/store/auth';
import { isBlockedInSharedWorkspace } from '@/features/workspace/model';
import { WorkspaceChip } from '@/features/workspace/WorkspaceChip';
import { WorkspacePicker } from '@/features/workspace/WorkspacePicker';
import { selectIsShared, useWorkspace } from '@/store/workspace';
import { useLanguage } from '@/store/language';
import { useLanguageSync } from '@/features/preferences/useLanguageSync';
import { setAudioModeAsync } from '@/utils/safeAudio';
import { DialogHost } from '@/components/ui/dialog';
import { SheetCloseButton } from '@/components/ui/SheetCloseButton';
import { fonts, useTheme } from '@/theme';
import { HeaderHelpButton } from '@/components/help/HeaderHelpButton';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { NEXT } from '@/next/shell/flag';

/** The new look draws this piece itself (src/next/bridge.tsx). Loaded only behind the switch, so tests and releases never touch it. */
const next = NEXT ? (require('@/next/bridge') as typeof import('@/next/bridge')) : null;

function extractCandidateIdFromLink(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const match = raw.match(/\/(?:opportunities|offers)\/([^/?#]+)/i);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

export default function AppLayout() {
  const { isDark, colors: c } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const { role, isPhotographer, isCollaboratorLogin, isCollaboratorWorkspace } = useRole();
  useLanguageSync();
  const pathname = usePathname();
  // Which workspace the photographer is working in. Everything below is keyed by it, so a switch remounts the whole
  // signed-in app and nothing from one workspace can show up in the other.
  const hydrated = useWorkspace((s) => s.hydrated);
  const activeId = useWorkspace((s) => s.activeId);
  const isShared = useWorkspace(selectIsShared);
  const hydrate = useWorkspace((s) => s.hydrate);
  const refreshWorkspaces = useWorkspace((s) => s.refresh);

  useEffect(() => { void hydrate(); }, [hydrate]);
  // Any signed-in login may have been invited to a workspace as a collaborator, so the list is read for every role.
  const mayHaveWorkspaces = role !== undefined || isCollaboratorLogin;
  useEffect(() => {
    if (hydrated && mayHaveWorkspaces) void refreshWorkspaces();
  }, [hydrated, mayHaveWorkspaces, refreshWorkspaces]);
  // A photographer who signs in with an unfinished profile is taken to the profile setup once (see setupNudge.ts),
  // instead of waiting for them to find the banner on the Profile tab.
  const completion = useAuth((s) => s.user?.profileCompletionPercentage);
  const customerId = useAuth((s) => s.user?.customerId);
  const nudgeChecked = useRef(false);
  useEffect(() => {
    if (nudgeChecked.current || customerId == null || completion == null) return;
    nudgeChecked.current = true;
    const key = `${StorageKeys.setupNudge}.${String(customerId)}`;
    void (async () => {
      try {
        const previous = parseNudgeState(await storage.get(key));
        const now = Date.now();
        // The percentage alone kept calling people who were finished: without a price list nobody gets past 80. The server says who really has
        // something left to answer.
        if (shouldOpenSetup({ isPhotographer, isCollaboratorWorkspace, completion, pathname, state: previous, now }) && wantsStudio(await fetchJourney())) {
          await storage.set(key, JSON.stringify(nextNudgeState(previous, now)));
          router.push('/profile-setup');
        }
      } catch {
        // Storage can be unavailable; the banner on the Profile tab is still there.
      }
    })();
  }, [completion, customerId, isPhotographer, isCollaboratorWorkspace, pathname, router]);

  // Money, account and notification screens are not part of a shared workspace: a deep link or a stale route goes home.
  useEffect(() => {
    if (isShared && isBlockedInSharedWorkspace(pathname, isCollaboratorWorkspace)) router.replace('/');
  }, [isShared, isCollaboratorWorkspace, pathname, router]);

  // Signed-in: register for push notifications and route taps (including cold-start taps from terminated state).
  // The (app) group only mounts once authenticated, so this runs once navigation is ready.
  // Push is native-only — skip on web (expo-notifications has no web push).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    // Silent mode is strictly respected (no sound if mute switch on, vibration only).
    void setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
    });
    void registerForPushNotifications();
    const stopTokenRefresh = startPushTokenRefreshListener();

    const handleNotificationOpen = async (data: Record<string, unknown>, actionIdentifier?: string) => {
      const candidateId =
        typeof data.candidateId === 'string'
          ? data.candidateId
          : typeof data.offerId === 'string'
            ? data.offerId
            : typeof data.opportunityId === 'string'
              ? data.opportunityId
              : typeof data.referenceId === 'string'
                ? data.referenceId
                : extractCandidateIdFromLink(data.link) ?? extractCandidateIdFromLink(data.deepLink);

      // Tapping Accept, Reject, or an Opportunity/Offer notification opens the photographer's Offer Details
      // and executes server-validated Accept/Reject when an action button was tapped.
      const isOpportunityPush =
        actionIdentifier === 'ACTION_APPROVE' ||
        actionIdentifier === 'ACTION_DECLINE' ||
        data.type === 'OPPORTUNITY' ||
        data.type === 'HYBRID_OPPORTUNITY' ||
        data.type === 'OFFER' ||
        (typeof data.link === 'string' &&
          (data.link.includes('/opportunities') || data.link.includes('/offers'))) ||
        (typeof data.deepLink === 'string' &&
          (data.deepLink.includes('/opportunities') || data.deepLink.includes('/offers')));

      if (isOpportunityPush && candidateId) {
        void clearOfferNotifications(candidateId);
        const action =
          actionIdentifier === 'ACTION_APPROVE'
            ? 'approve'
            : actionIdentifier === 'ACTION_DECLINE'
              ? 'reject'
              : undefined;
        const target = '/bookings?tab=opportunities';
        if (shouldNavigateToTarget(target)) {
          router.push(target as never);
        }
        showIncomingOpportunity(candidateId, 'details', action);
        return;
      }

      // A direct booking request (its "View & respond" button, kind === 'BOOKING_REQUEST',
      // or a notification of type 'BOOKING' for a photographer)
      // opens the full-screen incoming request instead of the event page.
      const isBookingRequestPush =
        data.kind === 'BOOKING_REQUEST' ||
        actionIdentifier === 'ACTION_OPEN' ||
        actionIdentifier === 'VIEW_REQUEST' ||
        (isPhotographer &&
          (data.type === 'BOOKING' || data.type === 'EVENT') &&
          typeof data.referenceId === 'string');

      if (isBookingRequestPush) {
        const eventId =
          typeof data.eventId === 'string'
            ? data.eventId
            : typeof data.referenceId === 'string'
              ? data.referenceId
              : undefined;
        if (eventId) {
          showIncomingRequest(eventId);
          return;
        }
      }

      // Deep-link to the exact entity the notification is about, deduplicating rapid multi-event fires.
      const target = notificationTarget({
        type: typeof data.type === 'string' ? data.type : undefined,
        referenceId: typeof data.referenceId === 'string' ? data.referenceId : undefined,
        eventId: typeof data.eventId === 'string' ? data.eventId : undefined,
        candidateId,
        link: typeof data.link === 'string' ? data.link : undefined,
        deepLink: typeof data.deepLink === 'string' ? data.deepLink : undefined,
      });
      if (shouldNavigateToTarget(String(target))) {
        router.push(target);
      }
    };

    void consumeInitialNotificationResponse(handleNotificationOpen);
    const unsubscribe = addNotificationResponseListener(handleNotificationOpen);
    return () => {
      unsubscribe();
      stopTokenRefresh();
    };
  }, [isPhotographer, router]);

  const sheetHeaderRight = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {isShared ? <WorkspaceChip /> : null}
      <SheetCloseButton />
    </View>
  );

  // Until the stored selection is read, paint nothing: the wrong workspace must never flash.
  if (!hydrated) return <View style={{ flex: 1, backgroundColor: c.background }} />;

  // A collaborator login has no business of its own: until it has chosen a workspace there is nothing else to show, and
  // the server refuses every other route. The picker opens the only workspace by itself, or asks which one.
  if (isCollaboratorLogin && !activeId) return <WorkspacePicker />;

  return (
    <View style={{ flex: 1 }} key={activeId ?? 'own'}>
      <Stack
        screenOptions={{
          // Only while a shared workspace is open. The chip renders nothing otherwise, but on iOS 26 an empty header
          // item is still drawn as a blank glass circle, so no item is registered at all.
          // Help sits in every header (Midnight Glass: nothing floats over a button), beside the workspace chip
          // while a shared workspace is open. Screens with their own headerRight (sheets with a close) keep theirs.
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {isShared ? <WorkspaceChip /> : null}
              {NEXT ? null : <HeaderHelpButton />}
            </View>
          ),
          // The header is the page itself, so a pushed screen reads as one piece of Midnight Glass.
          headerTintColor: c.link,
          headerStyle: { backgroundColor: c.background },
          headerTitleStyle: { color: c.text, fontFamily: fonts.display },
          contentStyle: { backgroundColor: c.background },
          headerBackButtonDisplayMode: 'minimal', // chevron only, no "‹ Home" text
          headerShadowVisible: false,
          ...(next ? { headerTitle: next.HeadTitle as never } : {}),
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="workspace-picker" options={{ title: 'Workspaces' }} />
        <Stack.Screen
          name="event/new"
          options={{
            title: t('navNewEvent'),
            presentation: 'formSheet',
            // The form is long and its first screen is the cover photo and title, so it opens at full height rather
            // than at a partial detent the user has to drag up.
            sheetAllowedDetents: [1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 24,
            headerRight: sheetHeaderRight,
          }}
        />
        <Stack.Screen name="host/index" options={{ title: 'My hosted events' }} />
        <Stack.Screen name="host/new" options={{ title: 'Host an event' }} />
        <Stack.Screen name="event/[id]" options={{ title: t('navEvent') }} />
        <Stack.Screen name="event/geo-pricing" options={{ title: NEXT ? '' : t('navGeoPricing') }} />
        <Stack.Screen
          name="event/hybrid-wizard"
          options={{
            headerShown: false,
            presentation: 'transparentModal',
            animation: 'fade',
          }}
        />
        <Stack.Screen name="photographers" options={{ title: t('navPhotographers') }} />
        <Stack.Screen name="photographer/[id]" options={{ title: t('navPhotographer') }} />
        <Stack.Screen name="conversation/[id]" options={{ title: t('navChat') }} />
        <Stack.Screen name="packages" options={{ title: t('navMyPackages') }} />
        <Stack.Screen name="package/new" options={{ title: t('navNewPackage'), presentation: 'modal' }} />
        <Stack.Screen name="calendar" options={{ title: 'Calendar' }} />
        <Stack.Screen name="streams" options={{ title: t('navLiveStreams') }} />
        <Stack.Screen name="stream/[id]" options={{ title: t('navStream'), headerShown: false }} />
        <Stack.Screen name="stream/control/[id]" options={{ title: t('navGoLive'), headerShown: false }} />
        <Stack.Screen name="notifications" options={{ title: t('notificationsTitle'), headerShown: false }} />
        <Stack.Screen name="find-my-photos" options={{ headerShown: false }} />
        <Stack.Screen name="edit-profile" options={{ title: t('navEditProfile') }} />
        <Stack.Screen name="profile-setup" options={{ title: t('completeYourProfile'), headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="preferences" options={{ title: t('navPreferences') }} />
        <Stack.Screen
          name="album/new"
          options={{
            title: t('navNewAlbum'),
            headerShown: false,
            presentation: 'formSheet',
            sheetAllowedDetents: [1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 24,
          }}
        />
        <Stack.Screen name="album/[id]" options={{ title: t('navAlbum'), headerShown: false }} />
        <Stack.Screen name="gallery" options={{ title: t('navGallery') }} />
        <Stack.Screen name="bookings" options={{ title: t('navBookings') }} />
        <Stack.Screen name="content-albums" options={{ title: t('navContentAlbums') }} />
        <Stack.Screen
          name="content-album/new"
          options={{
            title: t('navNewContentAlbum'),
            headerShown: false,
          }}
        />
        <Stack.Screen name="photobooks" options={{ title: t('navPhotobooks') }} />
        <Stack.Screen name="photobook/[id]" options={{ title: t('navPhotobook'), headerShown: false }} />
        <Stack.Screen name="photobook/new" options={{ title: t('navNewPhotobook'), headerShown: false }} />
        <Stack.Screen name="wallet/movements" options={{ title: t('navWalletMovements') }} />
        <Stack.Screen name="withdraw" options={{ title: t('navWithdraw') }} />
        <Stack.Screen name="payment-accounts" options={{ title: t('navPaymentAccounts') }} />
        <Stack.Screen name="transactions" options={{ title: t('navTransactions') }} />
        <Stack.Screen name="payroll" options={{ title: t('navPayrollReport') }} />
        <Stack.Screen name="analytics" options={{ title: t('navAnalytics'), headerShown: false }} />
        <Stack.Screen name="payments" options={{ title: t('navPayments') }} />
        <Stack.Screen name="payment/[id]" options={{ title: t('navPayment') }} />
        <Stack.Screen name="donations" options={{ title: t('navDonate') }} />
        <Stack.Screen name="clients" options={{ title: t('navClients') }} />
        <Stack.Screen name="client/[id]" options={{ title: t('navClient') }} />
        <Stack.Screen name="two-factor" options={{ title: t('navTwoFactor') }} />
        <Stack.Screen name="tv-devices" options={{ title: NEXT ? '' : t('navManageTvs') }} />
        <Stack.Screen
          name="connect-to-tv"
          options={{ title: t('navConnectToTv'), presentation: 'fullScreenModal', headerShown: false }}
        />
        <Stack.Screen
          name="pay-on-tv"
          options={{ title: t('navPayOnTv'), presentation: 'fullScreenModal', headerShown: false }}
        />
        <Stack.Screen name="kyc" options={{ headerShown: false }} />
        <Stack.Screen name="delete-account" options={{ title: t('navDeleteAccount') }} />
        <Stack.Screen name="blocked-accounts" options={{ title: t('navBlockedAccounts') }} />
        <Stack.Screen name="collaborate/index" options={{ title: t('navCollaborate') }} />
        <Stack.Screen name="collaborate/album/[id]" options={{ title: t('navAlbum') }} />
        <Stack.Screen name="collaborate/joined/[id]" options={{ title: t('navAlbum') }} />
        <Stack.Screen name="collaborate/join/[token]" options={{ title: t('navJoinAlbum') }} />
      </Stack>
      <GlobalOpportunityCallNotifier />
      <InAppNotificationWatcher />
      <BookingRequestCallNotifier />
      <DialogHost />
      <MatchingInProgressHost />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </View>
  );
}
