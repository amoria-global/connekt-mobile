import React, { useCallback, useState, useRef, useEffect, useMemo } from 'react';
import { WishInvitesField } from '@/features/wishes/WishInvitesField';
import { wishInvitesError } from '@/features/wishes/wishInvites';
import { RefreshControl, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, Share, Alert } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BottomSheet from '@gorhom/bottom-sheet';
import {
  bookmarkPhotographer,
  getPhotographer,
  getBookedDates,
  type BookedDate,
  listBookmarkedPhotographers,
  rebookPhotographer,
  reportPhotographer,
  unbookmarkPhotographer,
  type RebookInput,
} from '@/features/photographers/api';
import { CoverCarousel } from '@/features/photographers/CoverCarousel';
import { portfolioImages, profileFacts } from '@/features/photographers/profileFacts';
import { Image } from 'expo-image';
import { listPhotographerReviews } from '@/features/reviews/api';
import { useRole } from '@/features/auth/role';
import { useModeration } from '@/features/moderation/useModeration';
import { BookingBottomSheet } from '@/features/booking/BookingBottomSheet';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { isApiError } from '@/store/auth';
import { Stars } from '@/components/ui/Stars';
import { VerifiedAvatar } from '@/components/ui/VerifiedAvatar';
import { useAsync } from '@/hooks/useAsync';
import { spacing, radii, fontSize, fontWeight, makeStyles, useTheme, onFill, onMedia } from '@/theme';
import { PHOTOGRAPHER_COVER_PLACEHOLDER } from "@/utils/placeholders";
import { formatPrice } from '@/utils/format';
import { useCurrency } from '@/store/currency';
import { Sheet } from '@/components/ui/Sheet';
import { glassTile } from '@/components/ui/GlassCard';
import { useSharedT } from '@/i18n/sharedStrings';
import { NEXT } from '@/next/shell/flag';

/** The new look, loaded only behind the switch. */
const next = NEXT ? { One: (require('@/next/people/One') as typeof import('@/next/people/One')).default } : null;


function IconButton({ icon, onPress, style }: { icon: keyof typeof Feather.glyphMap; onPress?: () => void; style?: any }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={[styles.iconButton, style]} onPress={onPress}>
      <Feather name={icon} size={18} color={colors.primary} />
    </Pressable>
  );
}

const REPORT_REASONS = [
  'Inappropriate content',
  'No-show',
  'Poor communication',
  'Quality issues',
  'Misleading profile',
  'Other',
];

export default function PhotographerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isCoordinator } = useRole();
  if (next) return <next.One key={id} id={id} organizer={isCoordinator} />;
  return <OlderProfile />;
}

function OlderProfile() {
  // Re-render when the display currency changes (formatPrice reads the store).
  useCurrency((s) => s.currency);
  const { colors } = useTheme();
  const styles = useStyles();
  const { tr } = useSharedT();
  const { id, tab: initialTab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const router = useRouter();
  const { isCoordinator } = useRole();
  const isBlocked = useModeration((st) => st.blockedIds.has(id));
  const block = useModeration((st) => st.block);
  const unblock = useModeration((st) => st.unblock);
  const loadModeration = useModeration((st) => st.load);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  // Report state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDescription, setReportDescription] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Rebook state
  const [rebookOpen, setRebookOpen] = useState(false);
  const [rebookPackageId, setRebookPackageId] = useState('');
  const [rebookTitle, setRebookTitle] = useState('');
  const [rebookDate, setRebookDate] = useState('');
  const [rebookStart, setRebookStart] = useState('');
  const [rebookEnd, setRebookEnd] = useState('');
  const [rebookLocation, setRebookLocation] = useState('');
  const [rebookNotes, setRebookNotes] = useState('');
  const [rebookInvites, setRebookInvites] = useState<boolean | null>(null);
  const [rebookInvitesErr, setRebookInvitesErr] = useState<string | null>(null);
  const [rebookSubmitting, setRebookSubmitting] = useState(false);

  // Hydrate the block list so the menu shows Block vs Unblock correctly.
  useEffect(() => {
    loadModeration();
  }, [loadModeration]);

  // Hydrate bookmark state on mount. Best-effort: a failure here just
  // leaves the button in the not-bookmarked default; we don't tank the
  // profile view.
  useEffect(() => {
    let cancelled = false;
    listBookmarkedPhotographers()
      .then((rows) => {
        if (!cancelled) setIsBookmarked(rows.some((r) => r.id === id));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: 'Check out this amazing photographer on Connekyt!',
        title: 'Share Photographer',
      });
    } catch (error) {
      console.error(error);
    }
  };

  const toggleBookmark = async () => {
    if (bookmarkBusy) return;
    setBookmarkBusy(true);
    const next = !isBookmarked;
    try {
      if (next) await bookmarkPhotographer(id);
      else await unbookmarkPhotographer(id);
      setIsBookmarked(next);
    } catch (e) {
      Alert.alert('Could not update bookmark', isApiError(e) ? e.message : 'Please try again.');
    } finally {
      setBookmarkBusy(false);
    }
  };

  const submitReport = async () => {
    setReportSubmitting(true);
    try {
      await reportPhotographer(id, reportReason, reportDescription);
      setReportOpen(false);
      setReportDescription('');
      Alert.alert('Report submitted', 'Our team will review the report shortly.');
    } catch (e) {
      Alert.alert('Could not submit report', isApiError(e) ? e.message : 'Please try again.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const submitRebook = async () => {
    if (!rebookPackageId) {
      Alert.alert('Pick a package', 'Choose one of the photographer’s packages first.');
      return;
    }
    if (!rebookTitle.trim() || !rebookDate.trim() || !rebookStart.trim() || !rebookEnd.trim() || !rebookLocation.trim()) {
      Alert.alert('Missing fields', 'Title, date, start/end time, and location are required.');
      return;
    }
    const missingInvites = wishInvitesError(rebookInvites);
    setRebookInvitesErr(missingInvites ?? null);
    if (missingInvites) return;
    setRebookSubmitting(true);
    try {
      const input: RebookInput = {
        photographerId: id,
        packageId: rebookPackageId,
        title: rebookTitle,
        eventDate: rebookDate,
        startTime: rebookStart.length === 5 ? `${rebookStart}:00` : rebookStart,
        endTime: rebookEnd.length === 5 ? `${rebookEnd}:00` : rebookEnd,
        location: rebookLocation,
        notes: rebookNotes,
        allowWishInvites: rebookInvites === true,
      };
      await rebookPhotographer(input, isCoordinator);
      setRebookOpen(false);
      Alert.alert('Rebook submitted', 'Your rebooking request has been sent to the photographer.');
    } catch (e) {
      Alert.alert('Could not rebook', isApiError(e) ? e.message : 'Please try again.');
    } finally {
      setRebookSubmitting(false);
    }
  };

  const onBlock = () => {
    Alert.alert(
      `Block ${data?.name ?? 'this photographer'}?`,
      "They won't be able to message you, and you won't see their content.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await block(id);
            } catch (e) {
              Alert.alert('Could not block', isApiError(e) ? e.message : 'Please try again.');
            }
          },
        },
      ],
    );
  };

  // Long-press → action menu. Report AND block, matching every other
  // user-profile surface (Play requires both for user-to-user content).
  const onLongPressHeader = () => {
    Alert.alert('Photographer actions', undefined, [
      { text: 'Rebook', onPress: () => setRebookOpen(true) },
      { text: 'Report', style: 'destructive', onPress: () => setReportOpen(true) },
      isBlocked
        ? { text: 'Unblock', onPress: () => void unblock(id) }
        : { text: 'Block', style: 'destructive' as const, onPress: onBlock },
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };
  const insets = useSafeAreaInsets();
  
  const { data, loading, error } = useAsync(useCallback(() => getPhotographer(id), [id]));
  const reviews = useAsync(useCallback(() => listPhotographerReviews(id), [id]));
  
  const bottomSheetRef = useRef<BottomSheet>(null);
  const facts = profileFacts(data ?? {});
  const workImages = useMemo(() => portfolioImages(data ?? {}), [data]);
  const [headerWidth, setHeaderWidth] = useState(400);

  const [activeTab, setActiveTab] = useState(['Overview', 'Portfolio', 'Reviews', 'About'].includes(initialTab ?? '') ? (initialTab as string) : 'Overview');
  const tabs = [
    { id: 'Overview', icon: 'grid' as const },
    { id: 'Portfolio', icon: 'images' as const },
    { id: 'Reviews', icon: 'chatbubbles' as const },
    { id: 'About', icon: 'person' as const },
  ];

  // Derive carousel images from photographer profile
  const carouselImages = useMemo(() => {
    if (data?.images && data.images.length > 0) {
      return data.images;
    }
    if (data?.coverImage) {
      return [data.coverImage];
    }
    return [];
  }, [data?.images, data?.coverImage]);

  // Booked dates & availability calendar state
  const [bookedDates, setBookedDates] = useState<BookedDate[]>([]);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | null>(null);

  // Booked dates change when someone books this photographer; reload when
  // the screen comes back into focus and after the booking sheet closes,
  // instead of only on month change.
  const [calendarReload, setCalendarReload] = useState(0);
  useFocusEffect(useCallback(() => setCalendarReload((n) => n + 1), []));

  useEffect(() => {
    if (!id) return;
    const start = new Date(calendarMonth.year, calendarMonth.month, 1);
    const end = new Date(calendarMonth.year, calendarMonth.month + 2, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    const fromStr = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
    const toStr = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;

    let cancelled = false;
    getBookedDates(id, fromStr, toStr, { includePartial: true })
      .then((dates) => {
        if (!cancelled) setBookedDates(dates);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, calendarMonth.year, calendarMonth.month, calendarReload]);

  const now = new Date();
  const isCurrentMonth =
    calendarMonth.year === now.getFullYear() && calendarMonth.month <= now.getMonth();

  const handlePrevMonth = () => {
    if (isCurrentMonth) return;
    setCalendarMonth(({ year, month }) =>
      month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 }
    );
  };

  const handleNextMonth = () => {
    setCalendarMonth(({ year, month }) =>
      month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 }
    );
  };

  const calendarCells = useMemo(() => {
    const { year, month } = calendarMonth;
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(d);
    }
    return cells;
  }, [calendarMonth]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  // The day's booking entry, if any. isFullDay false means partly booked:
  // shown amber and still bookable; anything else is a full (red) day.
  const bookingFor = useCallback(
    (day: number): BookedDate | undefined => {
      const { year, month } = calendarMonth;
      const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
      return bookedDates.find((b) => b && (b.date === dateStr || b.eventDate === dateStr));
    },
    [calendarMonth, bookedDates]
  );

  const handleDatePress = (day: number) => {
    const { year, month } = calendarMonth;
    const targetDate = new Date(year, month, day);
    setSelectedCalendarDate(targetDate);
    bottomSheetRef.current?.snapToIndex(0);
  };

  if (loading && !data) {
    return (
      <View style={styles.centered}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.centered}>
        <Stack.Screen options={{ headerShown: false }} />
        <Ionicons name="cloud-offline-outline" size={40} color={colors.textMuted} />
        <Text style={styles.muted}>{error}</Text>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(app)/photographers' as never))} style={{ marginTop: 20 }}>
          <Text style={{ color: colors.primary }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }


  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      
      <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 104 + insets.bottom }}>
        {/* Cover Carousel & Header Overlay */}
        <View
          style={styles.headerArea}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0) setHeaderWidth(w);
          }}
        >
          <CoverCarousel images={carouselImages} width={headerWidth} auto />
          
          <LinearGradient
            colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.65)', 'rgba(0,0,0,0.95)']}
            locations={[0.1, 0.65, 1]}
            style={styles.gradient}
            pointerEvents="none"
          />

          {/* Floating Top Nav */}
          <View style={[styles.topNav, { top: Math.max(insets.top, 20) }]}>
            <IconButton icon="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(app)/photographers' as never))} />
            <View style={styles.topNavRight}>
              <IconButton
                icon="message-circle"
                style={{ marginRight: 8 }}
                onPress={() =>
                  router.push(
                    `/conversation/${id}?name=${encodeURIComponent(data?.name ?? 'Creator')}` as never
                  )
                }
              />
              <IconButton icon="more-horizontal" style={{ marginRight: 8 }} onPress={onLongPressHeader} />
              <IconButton icon="share-2" style={{ marginRight: 8 }} onPress={handleShare} />
              <IconButton
                icon="bookmark"
                onPress={toggleBookmark}
                style={isBookmarked ? { backgroundColor: colors.primary } : {}}
              />
            </View>
          </View>

          {/* Profile Info Overlay */}
          <View style={styles.profileInfoContainer}>
            <VerifiedAvatar
              uri={data?.avatar}
              name={data?.name}
              size={90}
              verified={data?.isVerified !== false}
              style={styles.avatarWrapper}
            />

            <Text style={styles.name}>{data?.name}</Text>
            
            <View style={styles.roleRow}>
              <Text style={styles.role}>{tr(data?.category || 'Photographer')}</Text>
              {data?.location ? (
                <>
                  <Text style={styles.dot}>•</Text>
                  <Ionicons name="location-outline" size={12} color={colors.textMuted} />
                  <Text style={styles.location}>{data.location}</Text>
                </>
              ) : null}
            </View>

            <View style={styles.statsRow}>
              {facts.rating ? (
                <>
                  <Ionicons name="star" size={12} color={colors.pending} />
                  <Text style={styles.statText}>
                    <Text style={styles.statValue}>{facts.rating}</Text> ({facts.reviews} {tr(facts.reviews === 1 ? 'review' : 'reviews')})
                  </Text>
                </>
              ) : (
                <Text style={styles.statText}>{tr('No reviews yet')}</Text>
              )}
              {facts.shoots ? (
                <>
                  <Ionicons name="camera" size={12} color={colors.textMuted} style={{ marginLeft: 8 }} />
                  <Text style={styles.statText}>
                    <Text style={styles.statValue}>{facts.shoots}</Text> {tr(facts.shoots === 1 ? 'shoot' : 'shoots')}
                  </Text>
                </>
              ) : null}
            </View>

            <View style={[styles.availableBadge, facts.booked && styles.bookedBadge]}>
              <View style={[styles.availableDot, facts.booked && styles.bookedDot]} />
              <Text style={[styles.availableText, facts.booked && styles.bookedText]}>{tr(facts.booked ? 'BOOKED' : 'AVAILABLE')}</Text>
            </View>
          </View>
        </View>

        {/* Lower White Background Section */}
        <View style={styles.contentArea}>
          {/* Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContainer}>
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  style={[styles.tab, isActive && styles.tabActive]}
                  onPress={() => setActiveTab(tab.id)}
                >
                  <Ionicons 
                    name={tab.icon} 
                    size={14} 
                    color={isActive ? 'white' : colors.textMuted} 
                  />
                  <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                    {tr(tab.id)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Active Tab Content */}
          <View style={styles.tabContent}>
            {activeTab === 'Overview' && (
              <>
                {/* Availability Calendar Card */}
                <View style={styles.card}>
                  <View style={styles.calendarHeaderRow}>
                    <Text style={styles.cardHeaderEyebrow}>{tr('AVAILABILITY')}</Text>
                    
                    <View style={styles.monthNav}>
                      <Pressable 
                        onPress={handlePrevMonth} 
                        style={[styles.calendarArrowBtn, isCurrentMonth && styles.calendarArrowBtnDisabled]}
                        disabled={isCurrentMonth}
                        hitSlop={8}
                      >
                        <Ionicons 
                          name="chevron-back" 
                          size={14} 
                          color={isCurrentMonth ? colors.textMuted : colors.text} 
                        />
                      </Pressable>
                      
                      <Text style={styles.monthTitleText}>
                        {new Date(calendarMonth.year, calendarMonth.month).toLocaleDateString('en-US', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </Text>

                      <Pressable 
                        onPress={handleNextMonth} 
                        style={styles.calendarArrowBtn}
                        hitSlop={8}
                      >
                        <Ionicons name="chevron-forward" size={14} color={colors.text} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Weekday labels */}
                  <View style={styles.weekdayRow}>
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, i) => (
                      <View key={i} style={styles.weekdayCell}>
                        <Text style={styles.weekdayText}>{wd}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Days grid */}
                  <View style={styles.calendarGrid}>
                    {calendarCells.map((day, i) => {
                      if (day === null) {
                        return <View key={`blank-${i}`} style={styles.calendarCell} />;
                      }

                      const dateStr = `${calendarMonth.year}-${pad(calendarMonth.month + 1)}-${pad(day)}`;
                      const isPast = dateStr < todayStr;
                      const isToday = dateStr === todayStr;
                      const entry = bookingFor(day);
                      const partial = entry?.isFullDay === false;
                      const booked = !!entry && !partial;
                      const isSelected = selectedCalendarDate &&
                        selectedCalendarDate.getFullYear() === calendarMonth.year &&
                        selectedCalendarDate.getMonth() === calendarMonth.month &&
                        selectedCalendarDate.getDate() === day;

                      const isAvailable = !isPast && !booked;

                      return (
                        <View key={`day-${day}`} style={styles.calendarCell}>
                          <Pressable
                            disabled={!isAvailable}
                            onPress={() => handleDatePress(day)}
                            accessibilityLabel={
                              booked
                                ? `${day}, fully booked`
                                : partial && !isPast
                                  ? `${day}, ${entry?.bookedCount ?? 1} of ${entry?.capacity ?? 2} booked, still available`
                                  : undefined
                            }
                            style={[
                              styles.daySquare,
                              isPast && styles.daySquarePast,
                              isAvailable && styles.daySquareAvailable,
                              isAvailable && partial && styles.daySquarePartial,
                              booked && styles.daySquareBooked,
                              isToday && styles.daySquareToday,
                              isSelected && styles.daySquareSelected,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayText,
                                isPast && styles.dayTextPast,
                                isAvailable && styles.dayTextAvailable,
                                isAvailable && partial && styles.dayTextPartial,
                                booked && styles.dayTextBooked,
                                isToday && styles.dayTextToday,
                                isSelected && styles.dayTextSelected,
                              ]}
                            >
                              {day}
                            </Text>
                            {isAvailable && <View style={partial ? styles.dayDotPartial : styles.dayDotAvailable} />}
                            {booked && <View style={styles.dayDotBooked} />}
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>

                  {/* Legend */}
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                      <Text style={styles.legendText}>{tr('Available (Tap to book)')}</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.pending }]} />
                      <Text style={styles.legendText}>{tr('Partly booked')}</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.error }]} />
                      <Text style={styles.legendText}>{tr('Fully booked')}</Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {activeTab === 'Portfolio' && (
              workImages.length > 0 ? (
                <View style={styles.portfolioGrid}>
                  {workImages.map((uri) => (
                    <Image key={uri} source={{ uri }} style={styles.portfolioTile} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
                  ))}
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="images-outline" size={48} color={colors.textMuted} />
                  <Text style={styles.emptyText}>{tr('No portfolio images available yet.')}</Text>
                </View>
              )
            )}

            {activeTab === 'Reviews' && (
              <View style={styles.reviewsContainer}>
                {reviews.data?.length ? (
                  reviews.data.map((r) => (
                    <View key={r.id} style={styles.reviewCard}>
                      <View style={styles.reviewTop}>
                        <Text style={styles.reviewer}>{r.reviewerName ?? tr('Client')}</Text>
                        <Stars value={r.rating} />
                      </View>
                      {r.comment ? <Text style={styles.reviewComment}>{r.comment}</Text> : null}
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="chatbubbles-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>{tr('No reviews yet.')}</Text>
                  </View>
                )}
              </View>
            )}

            {activeTab === 'About' && (
              data?.bio ? (
                <View style={styles.card}>
                  <Text style={styles.cardHeaderEyebrow}>{tr('ABOUT')}</Text>
                  <Text style={styles.aboutText}>{data.bio}</Text>
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="person-outline" size={48} color={colors.textMuted} />
                  <Text style={styles.emptyText}>{tr('This photographer has not added a bio yet.')}</Text>
                </View>
              )
            )}
          </View>
        </View>
      </ScrollView>

      {/* Sticky booking bar: always reachable, clear of the home indicator. */}
      <View style={[styles.stickyBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <Pressable
          style={({ pressed }) => [styles.stickyBook, pressed && { opacity: 0.88 }]}
          onPress={() => bottomSheetRef.current?.snapToIndex(0)}
          accessibilityRole="button"
          accessibilityLabel={`Book ${data?.name ?? 'this photographer'}`}
        >
          <Ionicons name="calendar" size={18} color={onFill} />
          <Text style={styles.stickyBookText}>{tr('Book now')}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.stickyMessage, pressed && { opacity: 0.88 }]}
          onPress={() => router.push(`/conversation/${id}?name=${encodeURIComponent(data?.name ?? 'Creator')}` as never)}
          accessibilityRole="button"
          accessibilityLabel={`Message ${data?.name ?? 'this photographer'}`}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.link} />
          <Text style={styles.stickyMessageText}>{tr('Message')}</Text>
        </Pressable>
      </View>

      <BookingBottomSheet
        ref={bottomSheetRef}
        photographerId={id as string}
        photographerName={data?.name}
        photographerImage={data?.avatar}
        packages={data?.packages || []}
        initialDate={selectedCalendarDate}
        onClose={() => setCalendarReload((n) => n + 1)}
      />

      {/* Report photographer sheet */}
      <Sheet
        visible={reportOpen}
        title="Report photographer"
        subtitle="Pick a reason and add details so our team can take action."
        onClose={() => setReportOpen(false)}
        busy={reportSubmitting}
      >
            <View style={styles.chipRow}>
              {REPORT_REASONS.map((r) => {
                const active = r === reportReason;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setReportReason(r)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{r}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Input
              placeholder="Describe what happened (optional)"
              value={reportDescription}
              onChangeText={setReportDescription}
              multiline
              style={styles.modalInput}
            />
            <Button title="Submit report" onPress={submitReport} loading={reportSubmitting} />
      </Sheet>

      {/* Rebook sheet — only enabled if there are packages */}
      <Sheet
        visible={rebookOpen}
        title="Rebook photographer"
        subtitle="Book this photographer again for a new event. Backend enforces that you’ve worked with them before."
        onClose={() => setRebookOpen(false)}
        busy={rebookSubmitting}
      >
              <Text style={styles.formLabel}>Package</Text>
              <View style={styles.chipRow}>
                {(data?.packages ?? []).map((p) => {
                  const active = p.id === rebookPackageId;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => setRebookPackageId(p.id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {p.name}
                        {p.price ? ` · ${formatPrice(p.price, p.currency)}` : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Input
                label="Event title"
                value={rebookTitle}
                onChangeText={setRebookTitle}
                placeholder="e.g. Eric & Diana Reception"
                style={styles.modalInput}
              />
              <Input
                label="Event date (YYYY-MM-DD)"
                value={rebookDate}
                onChangeText={setRebookDate}
                placeholder="2026-08-12"
                autoCapitalize="none"
                style={styles.modalInput}
              />
              <Input
                label="Start time (HH:mm)"
                value={rebookStart}
                onChangeText={setRebookStart}
                placeholder="15:00"
                autoCapitalize="none"
                style={styles.modalInput}
              />
              <Input
                label="End time (HH:mm)"
                value={rebookEnd}
                onChangeText={setRebookEnd}
                placeholder="20:00"
                autoCapitalize="none"
                style={styles.modalInput}
              />
              <Input
                label="Location"
                value={rebookLocation}
                onChangeText={setRebookLocation}
                placeholder="Venue + city"
                style={styles.modalInput}
              />
              <Input
                label="Notes (optional)"
                value={rebookNotes}
                onChangeText={setRebookNotes}
                multiline
                style={styles.modalInput}
              />
              <WishInvitesField
                value={rebookInvites}
                error={rebookInvitesErr}
                onChange={(v) => {
                  setRebookInvites(v);
                  setRebookInvitesErr(null);
                }}
              />
              <Button
                title={rebookSubmitting ? 'Sending…' : 'Submit rebook'}
                onPress={submitRebook}
                loading={rebookSubmitting}
              />
      </Sheet>
    </View>
  );
}

const useStyles = makeStyles((c, e) => ({
  container: { flex: 1, backgroundColor: c.background },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: c.surface,
    borderTopWidth: 1,
    borderTopColor: c.borderSoft,
  },
  stickyBook: { flex: 1.4, minHeight: 48, borderRadius: radii.full, backgroundColor: c.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  stickyBookText: { color: c.textOnPrimary, fontSize: 16, fontWeight: '800' },
  stickyMessage: { flex: 1, minHeight: 48, borderRadius: radii.full, borderWidth: 1.5, borderColor: c.link, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  stickyMessageText: { color: c.link, fontSize: 15, fontWeight: '700' },
  portfolioGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  portfolioTile: { width: '31.5%', aspectRatio: 1, borderRadius: radii.md, backgroundColor: c.surfaceMuted },
  aboutText: { color: c.textSoft, fontSize: 15, lineHeight: 22 },
  bookedBadge: { backgroundColor: 'rgba(45, 28, 4, 0.78)', borderColor: 'rgba(251, 191, 36, 0.6)' },
  bookedDot: { backgroundColor: c.pending },
  bookedText: { color: c.pendingBg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background },
  muted: { color: c.textMuted, fontSize: fontSize.sm, marginTop: 10 },

  modalBackdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
  sheetTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: c.text },
  sheetHint: { fontSize: fontSize.sm, color: c.textMuted, lineHeight: 20, marginBottom: spacing.sm },
  formLabel: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: c.textSoft, marginTop: spacing.sm, letterSpacing: 0.4 },
  modalInput: { marginTop: spacing.sm },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 16,
    ...glassTile(c),
    borderWidth: 1,
    borderColor: c.borderSoft,
  },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontSize: fontSize.xs, color: c.textSoft, fontWeight: fontWeight.semibold },
  chipTextActive: { color: c.textOnPrimary },
  
  headerArea: {
    height: 480, // Substantial height for the cover and gradient
    width: '100%',
    position: 'relative',
    backgroundColor: onMedia.black,
  },
  coverImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  gradient: {
    ...StyleSheet.absoluteFill,
  },
  topNav: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  topNavRight: {
    flexDirection: 'row',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...e(3),
  },
  profileInfoContainer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  // Ring, seal and fallback live in VerifiedAvatar, shared with the card.
  avatarWrapper: {
    marginBottom: spacing.md,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: c.textOnPrimary,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 4,
  },
  role: {
    fontSize: 13,
    color: c.border,
    fontWeight: '500',
  },
  dot: {
    color: c.textMuted,
    marginHorizontal: 4,
  },
  location: {
    fontSize: 13,
    color: c.border,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 4,
  },
  statText: {
    fontSize: 11,
    color: c.textSoft,
  },
  statValue: {
    fontWeight: '700',
    color: c.textOnPrimary,
  },
  // Sits on a dark photograph: light text on a dark ground, in both themes (the theme success colour is dark in light mode).
  availableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(4, 30, 22, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.55)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    gap: 6,
  },
  availableDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.success,
  },
  availableText: {
    color: c.success,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  contentArea: {
    paddingTop: spacing.lg,
    paddingBottom: 100,
    backgroundColor: c.background,
  },
  tabsContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.full,
    gap: 6,
    ...e(1),
  },
  tabActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.textMuted,
  },
  tabTextActive: {
    color: c.textOnPrimary,
  },

  card: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: radii.xl,
    padding: spacing.xl,
    ...e(1),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  cardHeaderEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: c.primary,
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  availabilityBody: {
    fontSize: fontSize.sm,
    color: c.textSoft,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  availabilityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: c.borderSoft,
    backgroundColor: c.surface,
  },
  availabilityBtnText: { color: c.primary, fontWeight: fontWeight.semibold, fontSize: fontSize.sm },
  bookingActionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  bookButton: {
    flex: 1.1,
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: radii.lg,
    gap: 8,
    ...e(2),
  },
  messagePhotogButton: {
    flex: 1,
    backgroundColor: c.surface,
    borderWidth: 1.5,
    borderColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: radii.lg,
    gap: 6,
  },
  messagePhotogText: {
    color: c.primary,
    fontWeight: fontWeight.bold,
    fontSize: 13,
    letterSpacing: 0.5,
  },
  bookButtonText: {
    color: c.textOnPrimary,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  disclaimerText: {
    fontSize: 11,
    color: c.textMuted,
  },
  calendarHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calendarArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.borderSoft,
    backgroundColor: c.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarArrowBtnDisabled: {
    opacity: 0.35,
  },
  monthTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
    minWidth: 90,
    textAlign: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: c.borderSoft,
    paddingBottom: 6,
    marginBottom: 6,
  },
  weekdayCell: {
    width: '14.28%',
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 10,
    fontWeight: '700',
    color: c.textMuted,
    textTransform: 'uppercase',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  daySquare: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  daySquarePast: {
    backgroundColor: 'transparent',
    opacity: 0.35,
  },
  daySquareAvailable: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  daySquarePartial: {
    backgroundColor: 'rgba(245, 158, 11, 0.10)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  dayTextPartial: {
    color: c.pending,
  },
  dayDotPartial: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.pending,
    position: 'absolute',
    bottom: 3,
  },
  daySquareBooked: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  daySquareToday: {
    borderWidth: 1.5,
    borderColor: c.primary,
  },
  daySquareSelected: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.text,
  },
  dayTextPast: {
    color: c.textMuted,
  },
  dayTextAvailable: {
    color: c.success,
    fontWeight: '700',
  },
  dayTextBooked: {
    color: c.error,
    textDecorationLine: 'line-through',
  },
  dayTextToday: {
    color: c.primary,
    fontWeight: '800',
  },
  dayTextSelected: {
    color: c.textOnPrimary,
    fontWeight: '800',
  },
  dayDotAvailable: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.success,
    position: 'absolute',
    bottom: 3,
  },
  dayDotBooked: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.error,
    position: 'absolute',
    bottom: 3,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    rowGap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.borderSoft,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: c.textMuted,
    fontWeight: '600',
  },
  tabContent: {
    minHeight: 200,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
    marginHorizontal: spacing.lg,
    borderRadius: radii.xl,
    ...e(1),
  },
  emptyText: {
    fontSize: fontSize.md,
    color: c.textMuted,
  },
  reviewsContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  reviewCard: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderSoft,
    padding: spacing.lg,
    borderRadius: radii.xl,
    ...e(1),
    gap: spacing.xs,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewer: {
    fontWeight: '600',
    color: c.text,
    fontSize: fontSize.md,
  },
  reviewComment: {
    color: c.textSoft,
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginTop: 4,
  },
}));
