/**
 * Explore: photos and short video clips from Connekyt creators, in a two column masonry.
 *
 * Store builds follow the digital goods rule in features/payments/policy.ts to the letter: no price, no Buy, no cart
 * and no wording about buying elsewhere. A viewer can browse, watch the 15 second previews, save, share, and open what
 * they already bought with the code from their receipt. Buying is on connekyt.com. The rule is expressed once, in
 * layout.capabilities, and everything price- or purchase-shaped in this folder reads it.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { HostInstance } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { FlatList, Platform, Pressable, Share, RefreshControl, ScrollView, Text, TextInput, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ListViewToken as ViewToken } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassScene } from '@/components/ui/GlassCard';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { GhostButton } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { digitalPurchasesEnabled } from '@/features/payments/policy';
import { useAuth } from '@/store/auth';
import { useCurrency } from '@/store/currency';
import { useLanguage } from '@/store/language';
import { alpha, fonts, fontSize, makeStyles, onMedia, radii, spacing, useReducedMotion, useTheme } from '@/theme';
import { formatPrice } from '@/utils/format';
import { fetchFacets, fetchFeed, fetchItem, fetchOwned, type ExploreItem, type Facets, type FeedQuery } from './api';
import { capabilities, chunk, clock, distribute } from './layout';
import { useSaves } from './saves';
import { ItemSheet } from './ItemSheet';
import { cardTitles } from './titles';
import { clockPair, pickPlaying } from './clipPlayback';
import { OwnedSheet } from './OwnedSheet';
import { CartSheet } from './CartSheet';
import { FiltersSheet, matches, NO_FILTERS, type Filters } from './FiltersSheet';
import { useCart, useOwned } from './cart';
import { FloatingCart } from './FloatingCart';

const BLOCK = 8;
const GAP = 12;
const CAPTION = 44;

type Sort = NonNullable<FeedQuery['sort']>;

export default function ExploreScreen() {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const caps = capabilities(digitalPurchasesEnabled);
  const signedIn = !!useAuth(s => s.user);
  const saves = useSaves();
  const cart = useCart();
  const displayCurrency = useCurrency(s => s.currency);

  const [items, setItems] = useState<ExploreItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<'offline' | 'failed' | null>(null);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [creator, setCreator] = useState<string | null>(null);
  const [stuck, setStuck] = useState(false);
  const [stickyH, setStickyH] = useState(0);
  const barBottom = useRef(9999);
  const type = filters.type;
  // One category goes to the server; several are narrowed on the phone (see FiltersSheet.matches).
  const category = filters.cats.length === 1 ? filters.cats[0] : '';
  useEffect(() => { const h = setTimeout(() => setQ(query.trim()), 350); return () => clearTimeout(h); }, [query]);
  const [sort, setSort] = useState<Sort>('newest');
  const [open, setOpen] = useState<ExploreItem | null>(null);
  const [owned, setOwned] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeClip, setActiveClip] = useState<string | null>(null);
  const [menu, setMenu] = useState<ExploreItem | null>(null);
  const ownedIds = useOwned(o => o.ids);
  // The highlights rail: its most visible clip, and whether the screen may play video at all right now.
  const [railActive, setRailActive] = useState<string | null>(null);
  const [railOnScreen, setRailOnScreen] = useState(true);
  const [screenOn, setScreenOn] = useState(true);
  const seq = useRef(0);
  // On web the page is pre-rendered at another width, so draw the grid only after the first client render: no hydration mismatch.
  const [ready, setReady] = useState(Platform.OS !== 'web');
  useEffect(() => { setReady(true); }, []);

  const colWidth = (width - spacing.lg * 2 - GAP) / 2;

  const load = useCallback(async (reset: boolean) => {
    const mine = ++seq.current;
    if (reset) { setLoading(true); setError(null); } else setMore(true);
    try {
      const page = await fetchFeed({ type, category, sort, q, cursor: reset ? null : cursor });
      if (mine !== seq.current) return;
      setItems(prev => (reset ? page.items : [...prev, ...page.items.filter(n => !prev.some(p => p.id === n.id))]));
      setCursor(page.nextCursor);
    } catch (e) {
      if (mine !== seq.current) return;
      const status = (e as { status?: number }).status;
      setError(status ? 'failed' : 'offline');
    } finally {
      if (mine === seq.current) { setLoading(false); setMore(false); setRefreshing(false); }
    }
  }, [type, category, sort, q, cursor]);

  // The Saved view: the items this person hearted, looked up one by one (an item that stopped being public drops out).
  const loadSaved = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true); setError(null); setCursor(null);
    try {
      const found = await Promise.all(saves.ids.map(id => fetchItem(id)));
      if (mine !== seq.current) return;
      setItems(found.filter((x): x is ExploreItem => !!x));
    } catch {
      if (mine !== seq.current) return;
      setError('offline');
    } finally {
      if (mine === seq.current) { setLoading(false); setRefreshing(false); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saves.ids.join(',')]);
  useEffect(() => { void (savedOnly ? loadSaved() : load(true)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [type, category, sort, q, savedOnly]);
  useEffect(() => { fetchFacets().then(setFacets).catch(() => setFacets(null)); }, []);
  useEffect(() => { void saves.load(signedIn); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [signedIn]);
  // Items this account already bought show "Owned" instead of "+", and never reach the cart.
  const checkedOwned = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!signedIn || !caps.canBuy) return;
    const ids = items.map(i => i.id).filter(id => !checkedOwned.current.has(id)).slice(0, 100);
    if (ids.length === 0) return;
    ids.forEach(id => checkedOwned.current.add(id));
    fetchOwned(ids).then(o => { if (o.length) useOwned.getState().merge(o); }).catch(() => { ids.forEach(id => checkedOwned.current.delete(id)); });
  }, [items, signedIn, caps.canBuy]);
  // Nothing moves while the app is in the background or another tab is showing.
  useEffect(() => {
    const sub = AppState.addEventListener('change', st => setScreenOn(st === 'active'));
    return () => sub.remove();
  }, []);
  useFocusEffect(useCallback(() => { setScreenOn(true); return () => setScreenOn(false); }, []));

  const visible = useMemo(
    () => items.filter(i => matches(i, filters, facets) && (!creator || i.creatorId === creator)),
    [items, filters, facets, creator],
  );
  const blocks = useMemo(() => chunk(visible, BLOCK), [visible]);
  const railClips = useMemo(
    () => (type === '' && !savedOnly && !creator && !q ? visible.filter(i => i.mediaType === 'VIDEO' && i.previewVideoUrl).slice(0, 10) : []),
    [visible, type, savedOnly, creator, q],
  );
  // What each card says: its own title, else its album and place in it ("KCC · 3/8"); never the same words twice.
  const titles = useMemo(() => cardTitles(visible, it => (it.mediaType === 'VIDEO' ? t('explore_clip') : t('explore_photo'))), [visible, t]);

  // Saved items that could still go to the cart (not in it, not owned), for the Saved banner.
  const savedFresh = useMemo(() => (savedOnly ? visible.filter(i => !cart.has(i.id) && !ownedIds.includes(i.id)) : []), [savedOnly, visible, cart.items, ownedIds]); // eslint-disable-line react-hooks/exhaustive-deps
  const savedTotal = useMemo(() => {
    const cur = new Set(savedFresh.map(i => i.priceCurrency));
    if (savedFresh.length === 0 || cur.size !== 1) return '';
    return formatPrice(savedFresh.reduce((a, i) => a + (i.priceAmount ?? 0), 0), savedFresh[0].priceCurrency);
  }, [savedFresh]);

  // Featured creators come from what is loaded: the ones with the most items first, three pictures each.
  const creators = useMemo(() => {
    const by = new Map<string, ExploreItem[]>();
    for (const i of items) { const k = i.creatorId || i.creatorName; by.set(k, [...(by.get(k) ?? []), i]); }
    return [...by.entries()].map(([id, list]) => ({ id, name: list[0].creatorName, logo: list[0].creatorLogo, list }))
      .sort((a, b) => b.list.length - a.list.length).slice(0, 8);
  }, [items]);

  // The clip that plays is the first clip in the first block on screen; every other card shows its poster.
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const first = viewableItems.find(v => v.isViewable);
    const block = first?.item as ExploreItem[] | undefined;
    setActiveClip(block?.find(i => i.mediaType === 'VIDEO' && i.previewVideoUrl)?.id ?? null);
  }).current;

  // The rail's playing card: the one showing at least 60% of itself, and only one.
  const onRailViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    setRailActive(pickPlaying(viewableItems.filter(v => v.isViewable).map(v => ({ id: (v.item as ExploreItem).id, visible: 1 }))));
  }).current;
  const resetAll = () => { setFilters(NO_FILTERS); setSavedOnly(false); setCreator(null); };
  const chips = [
    { key: 'all', label: t('explore_all'), on: type === '' && filters.cats.length === 0 && !savedOnly, press: resetAll },
    { key: 'photos', label: t('explore_photos'), on: type === 'PHOTO', press: () => setFilters({ ...filters, type: type === 'PHOTO' ? '' : 'PHOTO' }) },
    { key: 'clips', label: t('explore_clips'), on: type === 'VIDEO', press: () => setFilters({ ...filters, type: type === 'VIDEO' ? '' : 'VIDEO' }) },
    ...(facets?.categories ?? []).map(c => ({ key: c.name, label: c.label, on: filters.cats.includes(c.name), press: () => setFilters({ ...filters, cats: filters.cats.includes(c.name) ? [] : [c.name] }) })),
    { key: 'saved', label: `${t('explore_savedTitle')}${saves.ids.length ? ` ${saves.ids.length}` : ''}`, on: savedOnly, press: () => setSavedOnly(!savedOnly) },
  ];
  const sorts: { v: Sort; label: string }[] = [
    { v: 'newest', label: t('explore_sortNewest') },
    { v: 'popular', label: t('explore_sortPopular') },
    ...(caps.showPrices ? [{ v: 'price_asc' as Sort, label: t('explore_sortPriceAsc') }, { v: 'price_desc' as Sort, label: t('explore_sortPriceDesc') }] : []),
  ];
  const sortLabel = sorts.find(s => s.v === sort)?.label ?? '';
  const activeFilters = (filters.cats.length ? 1 : 0) + (filters.price ? 1 : 0) + (filters.orient !== 'any' ? 1 : 0);

  const renderBlock = ({ item: block }: { item: ExploreItem[] }) => {
    const cols = distribute(block, 2, colWidth, GAP + CAPTION);
    return (
      <View style={styles.block}>
        {cols.map((col, ci) => (
          <View key={ci} style={{ width: colWidth, gap: GAP }}>
            {col.map(it => (
              <Card key={it.id} item={it} title={titles.get(it.id) ?? it.title} width={colWidth} playing={!reduced && screenOn && !(railOnScreen && railActive) && activeClip === it.id} showPrice={caps.showPrices}
                saved={saves.ids.includes(it.id)} onSave={() => void saves.toggle(it.id, signedIn)} onOpen={() => setOpen(it)}
                canBuy={caps.canBuy} inCart={cart.has(it.id)} owned={ownedIds.includes(it.id)} savedMode={savedOnly}
                onAdd={from => cart.toggle(it, from)} onLong={() => setMenu(it)} />
            ))}
          </View>
        ))}
      </View>
    );
  };

  const searchRow = (
    <View style={styles.searchRow}>
      <View style={styles.search}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput value={query} onChangeText={setQuery} placeholder={t('explore_searchShort')} placeholderTextColor={colors.textMuted}
          returnKeyType="search" autoCorrect={false} style={styles.searchInput} accessibilityLabel={t('explore_searchShort')} />
      </View>
      <Pressable onPress={() => setFiltersOpen(true)} accessibilityRole="button" accessibilityLabel={t('explore_filters')} hitSlop={4} style={styles.round}>
        <Ionicons name="options-outline" size={18} color={colors.text} />
        {activeFilters > 0 && <View style={styles.dot} />}
      </Pressable>
    </View>
  );
  const chipRow = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="tablist">
      {chips.map(c => (
        <Pressable key={c.key} onPress={c.press} hitSlop={6} accessibilityRole="tab" accessibilityState={{ selected: c.on }}
          style={[styles.chip, c.on && styles.chipOn]}>
          <Text style={[styles.chipText, c.on && styles.chipTextOn]}>{c.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );

  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text style={styles.title} accessibilityRole="header">{t('explore_title')}</Text>
        {caps.canBuy && (
          <Pressable onPress={() => setCartOpen(true)} accessibilityRole="button" accessibilityLabel={`${t('explore_cart')} ${cart.items.length}`} hitSlop={4} style={styles.round}>
            <Ionicons name="bag-outline" size={18} color={colors.text} />
            {cart.items.length > 0 && <View style={styles.badgeCount}><Text style={styles.badgeCountText}>{cart.items.length}</Text></View>}
          </Pressable>
        )}
      </View>
      <View onLayout={e => { barBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height; }}>
        {searchRow}
        {chipRow}
      </View>

      {railClips.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle} accessibilityRole="header">{t('explore_clipsHighlights')}</Text>
            <Pressable onPress={() => setFilters({ ...filters, type: 'VIDEO' })} hitSlop={10} accessibilityRole="button"><Text style={styles.link}>{t('explore_seeAll')}</Text></Pressable>
          </View>
          <FlatList
            horizontal
            data={railClips}
            keyExtractor={i => i.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.railRow}
            onViewableItemsChanged={onRailViewable}
            viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            renderItem={({ item: it }) => (
              <RailCard item={it} title={titles.get(it.id) ?? it.title} showPrice={caps.showPrices}
                playing={!reduced && screenOn && railOnScreen && railActive === it.id} onOpen={() => setOpen(it)} />
            )}
          />
        </View>
      )}

      {!savedOnly && !q && creators.length > 1 && (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{t('explore_featured')}</Text>
            {creator && <Pressable onPress={() => setCreator(null)} hitSlop={10} accessibilityRole="button"><Text style={styles.link}>{t('explore_seeAll')}</Text></Pressable>}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.creatorRow}>
            {creators.map(c => (
              <Pressable key={c.id} onPress={() => setCreator(creator === c.id ? null : c.id)} accessibilityRole="button" accessibilityState={{ selected: creator === c.id }}
                accessibilityLabel={`${c.name}, ${t('explore_itemsCount').replace('{n}', String(c.list.length))}`} style={styles.creator}>
                <View style={[styles.mosaic, creator === c.id && styles.mosaicOn]}>
                  <View style={styles.mosaicBig}>{c.list[0].thumbnailUrl && <Image source={{ uri: c.list[0].thumbnailUrl }} style={styles.fillAll} contentFit="cover" />}</View>
                  <View style={styles.mosaicSide}>
                    {[1, 2].map(n => (
                      <View key={n} style={styles.mosaicSmall}>{c.list[n]?.thumbnailUrl && <Image source={{ uri: c.list[n].thumbnailUrl as string }} style={styles.fillAll} contentFit="cover" />}</View>
                    ))}
                  </View>
                </View>
                <View style={styles.creatorMeta}>
                  <View style={styles.avatar}>{c.logo ? <Image source={{ uri: c.logo }} style={styles.fillAll} contentFit="cover" /> : <Text style={styles.avatarText}>{c.name.slice(0, 1).toUpperCase()}</Text>}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.creatorName} numberOfLines={1}>{c.name}</Text>
                    <Text style={styles.creatorCount}>{t('explore_itemsCount').replace('{n}', String(c.list.length))}</Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {savedOnly && caps.canBuy && savedFresh.length > 0 && (
        <View style={styles.banner} accessibilityRole="summary">
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>{t('explore_savedNotInCart').replace('{n}', String(savedFresh.length))}</Text>
            <Text style={styles.bannerSub}>{t('explore_savedBannerSub').replace('{total}', savedTotal)}</Text>
          </View>
          <Pressable onPress={() => { cart.addMany(savedFresh); }} accessibilityRole="button" style={styles.bannerBtn}>
            <Text style={styles.bannerBtnText}>{t('explore_addAllToCart')}</Text>
          </Pressable>
        </View>
      )}
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{savedOnly ? t('explore_savedTitle') : t('explore_latest')}</Text>
        <Pressable onPress={() => setSortOpen(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${t('explore_sort')}: ${sortLabel}`} style={styles.sortBtn}>
          <Text style={styles.link}>{sortLabel}</Text>
          <Ionicons name="chevron-down" size={14} color={colors.link} />
        </Pressable>
      </View>
    </View>
  );

  let body;
  if (loading && items.length === 0) {
    body = (
      <View style={styles.block}>
        {[0, 1].map(c => (
          <View key={c} style={{ width: colWidth, gap: GAP }}>
            {[170, 120, 210, 140].map((h, i) => <Skeleton key={i} height={h + (c ? 20 : 0)} radius={radii.lg} />)}
          </View>
        ))}
      </View>
    );
  } else if (error && items.length === 0) {
    body = (
      <View style={styles.state}>
        {error === 'offline'
          ? <EmptyState icon="cloud-offline-outline" title={t('explore_offlineTitle')} message={t('explore_offlineBody')} action={{ label: t('explore_retry'), onPress: () => void load(true) }} />
          : <ErrorState title={t('explore_errorTitle')} message={t('explore_errorBody')} onRetry={() => void load(true)} />}
      </View>
    );
  } else if (!loading && visible.length === 0) {
    body = (
      <View style={styles.state}>
        {savedOnly && !creator
          ? <EmptyState icon="heart-outline" title={t('explore_savedTitle')} message={t('explore_savedEmpty')} action={{ label: t('explore_seeAll'), onPress: () => setSavedOnly(false) }} />
          : <EmptyState icon="images-outline" title={t('explore_emptyTitle')} message={t('explore_emptyBody')}
              action={{ label: t('explore_clearFilters'), onPress: () => { resetAll(); setQuery(''); } }} />}
      </View>
    );
  }

  if (!ready) return <GlassScene />;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = e.nativeEvent.contentOffset.y > barBottom.current;
    if (next !== stuck) setStuck(next);
    const on = e.nativeEvent.contentOffset.y < barBottom.current + 380;
    if (on !== railOnScreen) setRailOnScreen(on);
  };

  return (
    <GlassScene>
      <FlatList
        data={blocks}
        keyExtractor={b => b[0].id}
        renderItem={renderBlock}
        ListHeaderComponent={header}
        ListEmptyComponent={body}
        ListFooterComponent={(
          <View style={styles.footer}>
            {more ? <Skeleton height={60} radius={radii.lg} /> : error && items.length > 0 ? <GhostButton title={t('explore_retry')} onPress={() => void load(false)} /> : null}
            {!more && !cursor && !error && items.length > 0 && !savedOnly ? <Text style={styles.endNote}>{t('explore_endOfList')}</Text> : null}
            <Pressable onPress={() => setOwned(true)} hitSlop={10} accessibilityRole="button" style={styles.ownedChip}>
              <Ionicons name="lock-open-outline" size={14} color={colors.link} />
              <Text style={styles.link}>{t('explore_alreadyBought')}</Text>
            </Pressable>
          </View>
        )}
        onScroll={onScroll}
        scrollEventThrottle={32}
        onEndReached={() => { if (!savedOnly && cursor && !loading && !more && !error) void load(false); }}
        onEndReachedThreshold={0.8}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void (savedOnly ? loadSaved() : load(true)); }} tintColor={colors.link} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + (cart.items.length > 0 && caps.canBuy ? 96 : spacing.lg), paddingHorizontal: spacing.lg }}
        showsVerticalScrollIndicator={false}
        windowSize={7}
        removeClippedSubviews
      />
      {stuck && (
        <>
          <View style={styles.sticky} pointerEvents="box-none" onLayout={e => setStickyH(e.nativeEvent.layout.height)}>
            {searchRow}
            {chipRow}
          </View>
          {stickyH > 0 && (
            <LinearGradient pointerEvents="none" colors={[colors.glassSolid, /^#[0-9a-f]{6}$/i.test(colors.glassSolid) ? alpha(colors.glassSolid, 0) : 'transparent']} style={[styles.fade, { top: stickyH }]} />
          )}
        </>
      )}
      {caps.canBuy && !open && <FloatingCart bottom={insets.bottom + spacing.lg} onOpen={() => setCartOpen(true)} />}
      {menu && (
        <Sheet title={titles.get(menu.id) ?? menu.title} onClose={() => setMenu(null)}>
          <Pressable onPress={() => { void saves.toggle(menu.id, signedIn); setMenu(null); }} accessibilityRole="button" style={styles.sortRow}>
            <Text style={styles.sortRowText}>{saves.ids.includes(menu.id) ? t('explore_saved') : t('explore_save')}</Text>
            <Ionicons name={saves.ids.includes(menu.id) ? 'heart' : 'heart-outline'} size={18} color={colors.text} />
          </Pressable>
          {caps.canBuy && !ownedIds.includes(menu.id) && (
            <Pressable onPress={() => { cart.toggle(menu); setMenu(null); }} accessibilityRole="button" style={styles.sortRow}>
              <Text style={styles.sortRowText}>{cart.has(menu.id) ? t('explore_removeFromCart') : t('explore_addToCart')}</Text>
              <Ionicons name={cart.has(menu.id) ? 'bag-check' : 'bag-add-outline'} size={18} color={colors.text} />
            </Pressable>
          )}
          <Pressable onPress={() => { void Share.share({ message: `${menu.title || 'Connekyt'} https://connekyt.com/explore?item=${menu.id}` }); setMenu(null); }} accessibilityRole="button" style={styles.sortRow}>
            <Text style={styles.sortRowText}>{t('explore_share')}</Text>
            <Ionicons name="share-outline" size={18} color={colors.text} />
          </Pressable>
        </Sheet>
      )}
      {open && <ItemSheet item={open} title={titles.get(open.id)} onClose={() => setOpen(null)} saved={saves.ids.includes(open.id)} onSave={() => void saves.toggle(open.id, signedIn)}
        more={moreLike(items, open)} onOpenOther={setOpen} />}
      {owned && <OwnedSheet onClose={() => setOwned(false)} />}
      {cartOpen && <CartSheet onClose={() => setCartOpen(false)} />}
      {filtersOpen && <FiltersSheet initial={filters} items={items} facets={facets} showPrices={caps.showPrices} currency={displayCurrency} onApply={setFilters} onClose={() => setFiltersOpen(false)} />}
      {sortOpen && (
        <Sheet title={t('explore_sort')} onClose={() => setSortOpen(false)}>
          {sorts.map(s => (
            <Pressable key={s.v} onPress={() => { setSort(s.v); setSortOpen(false); }} accessibilityRole="button" accessibilityState={{ selected: sort === s.v }} style={styles.sortRow}>
              <Text style={[styles.sortRowText, sort === s.v && styles.link]}>{s.label}</Text>
              {sort === s.v && <Ionicons name="checkmark" size={18} color={colors.link} />}
            </Pressable>
          ))}
        </Sheet>
      )}
    </GlassScene>
  );
}

/** Up to six more to look at: the rest of the same album first, in order, then the same creator or category. */
function moreLike(items: ExploreItem[], it: ExploreItem): ExploreItem[] {
  const mates = items.filter(i => i.id !== it.id && it.album && i.album?.id === it.album.id).sort((x, y) => (x.album?.position ?? 0) - (y.album?.position ?? 0));
  const rest = items.filter(i => i.id !== it.id && !mates.includes(i) && (i.creatorId === it.creatorId || i.categoryLabel === it.categoryLabel));
  return [...mates, ...rest].slice(0, 6);
}

function Card({ item, title, width, playing, showPrice, saved, onSave, onOpen, canBuy, inCart, owned, savedMode, onAdd, onLong }: {
  item: ExploreItem; title: string; width: number; playing: boolean; showPrice: boolean; saved: boolean; onSave: () => void; onOpen: () => void;
  canBuy: boolean; inCart: boolean; owned: boolean; savedMode: boolean; onAdd: (from?: { x: number; y: number }) => void; onLong: () => void;
}) {
  const styles = useStyles();
  const { t } = useLanguage();
  const video = item.mediaType === 'VIDEO';
  const height = Math.round(width / item.aspectRatio);
  const cardRef = useRef<HostInstance | null>(null);
  const add = () => {
    cardRef.current?.measureInWindow((x, y) => onAdd({ x: x + width - 64, y: y + height - 64 }));
    if (!cardRef.current) onAdd();
  };
  return (
    <View>
      <Pressable ref={cardRef} onPress={onOpen} onLongPress={onLong} delayLongPress={350} accessibilityRole="button" accessibilityLabel={`${title}, ${item.creatorName}`} style={[styles.card, { height }]}>
        {item.thumbnailUrl && <Image source={{ uri: item.thumbnailUrl }} style={styles.fill} contentFit="cover" transition={160} recyclingKey={item.id} />}
        {video && playing && item.previewVideoUrl && <ClipPreview url={item.previewVideoUrl} seconds={item.previewSeconds ?? 10} />}
        {video && (
          <View style={styles.badge}>
            <Ionicons name="play" size={11} color={styles.badgeText.color} />
            <Text style={styles.badgeText}>{clock(item.durationSeconds) || t('explore_clip')}</Text>
          </View>
        )}
        <Pressable onPress={onSave} hitSlop={10} accessibilityRole="button" accessibilityState={{ selected: saved }}
          accessibilityLabel={saved ? t('explore_saved') : t('explore_save')} style={[styles.heart, saved && styles.heartOn]}>
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={16} color={styles.badgeText.color} />
        </Pressable>
        {canBuy && (owned ? (
          <View style={styles.ownedTag} accessibilityLabel={t('explore_owned')}><Ionicons name="download-outline" size={12} color={styles.badgeText.color} /><Text style={styles.badgeText}>{t('explore_owned')}</Text></View>
        ) : (
          <Pressable onPress={add} hitSlop={8} accessibilityRole="button" accessibilityState={{ selected: inCart }}
            accessibilityLabel={`${inCart ? t('explore_removeFromCart') : t('explore_addToCart')}: ${title}`}
            style={[savedMode ? styles.moveBtn : styles.addBtn, inCart && styles.addOn]}>
            <Ionicons name={inCart ? 'checkmark' : 'add'} size={savedMode ? 14 : 20} color={styles.badgeText.color} />
            {savedMode && <Text style={styles.badgeText}>{inCart ? t('explore_inCart') : t('explore_moveToCart')}</Text>}
          </Pressable>
        ))}
      </Pressable>
      <View style={styles.caption}>
        <View style={styles.capRow}>
          <Text style={styles.capTitle} numberOfLines={1}>{title}</Text>
          {showPrice && item.priceAmount != null && <Text style={styles.capPrice}>{formatPrice(item.priceAmount, item.priceCurrency)}</Text>}
        </View>
        <Text style={styles.capCreator} numberOfLines={1}>{item.creatorName}</Text>
      </View>
    </View>
  );
}

/** The muted, looping 10 second preview, with the equalizer pill ("0:06 / 0:10") and a thin progress line. One at a time. */
function ClipPreview({ url, seconds }: { url: string; seconds: number }) {
  const styles = useStyles();
  const [now, setNow] = useState(0);
  const player = useVideoPlayer(url, p => { p.muted = true; p.loop = true; p.timeUpdateEventInterval = 0.5; p.play(); });
  useEffect(() => {
    const sub = player.addListener('timeUpdate', e => setNow(e.currentTime));
    return () => sub.remove();
  }, [player]);
  return (
    <>
      <VideoView player={player} style={styles.fill} contentFit="cover" nativeControls={false} />
      <View style={styles.eq}><Ionicons name="pulse" size={11} color={onMedia.text} /><Text style={styles.eqText}>{clockPair(Math.min(now, seconds), seconds)}</Text></View>
      <View style={[styles.prog, { width: `${Math.min(100, (now / Math.max(1, seconds)) * 100)}%` }]} />
    </>
  );
}

/** A tall 9:16 card of the "Clips & highlights" rail. Idle it shows the poster and the clip's length; playing, the preview. */
function RailCard({ item, title, playing, showPrice, onOpen }: { item: ExploreItem; title: string; playing: boolean; showPrice: boolean; onOpen: () => void }) {
  const styles = useStyles();
  const { t } = useLanguage();
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${title}, ${item.creatorName}`} style={styles.railCard}>
      {item.thumbnailUrl && <Image source={{ uri: item.thumbnailUrl }} style={styles.fill} contentFit="cover" transition={160} recyclingKey={item.id} />}
      {playing && item.previewVideoUrl && <ClipPreview url={item.previewVideoUrl} seconds={item.previewSeconds ?? 10} />}
      {!playing && (
        <View style={styles.badge}>
          <Ionicons name="play" size={11} color={styles.badgeText.color} />
          <Text style={styles.badgeText}>{clock(item.fullDurationSeconds ?? item.durationSeconds) || t('explore_clip')}</Text>
        </View>
      )}
      <View style={styles.railCaption}>
        <Text style={styles.railTitle} numberOfLines={1}>{title}</Text>
        <View style={styles.capRow}>
          <Text style={styles.railCreator} numberOfLines={1}>{item.creatorName}</Text>
          {showPrice && item.priceAmount != null && <Text style={styles.railPrice}>{formatPrice(item.priceAmount, item.priceCurrency)}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  block: { flexDirection: 'row', gap: GAP, marginBottom: GAP },
  state: { paddingTop: spacing.xl },
  footer: { paddingVertical: spacing.md, gap: spacing.md, alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm, paddingBottom: spacing.md },
  title: { color: c.text, fontFamily: fonts.display, fontSize: 32 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingBottom: spacing.md },
  search: { flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 14, borderRadius: radii.full, backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  searchInput: { flex: 1, color: c.text, fontFamily: fonts.regular, fontSize: fontSize.sm, paddingVertical: 0 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  dot: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent },
  badgeCount: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent },
  badgeCountText: { color: onMedia.text, fontFamily: fonts.bold, fontSize: 11 },
  chips: { gap: spacing.sm, paddingBottom: spacing.md, paddingRight: spacing.lg },
  chip: { minHeight: 36, paddingHorizontal: 16, borderRadius: radii.full, justifyContent: 'center', backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  chipOn: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { color: c.text, fontFamily: fonts.medium, fontSize: fontSize.sm },
  chipTextOn: { color: c.textOnPrimary },
  sticky: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, backgroundColor: c.glassSolid, borderBottomWidth: 1, borderBottomColor: c.borderSoft },
  section: { marginTop: spacing.xs },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, marginBottom: spacing.md },
  sectionTitle: { color: c.text, fontFamily: fonts.bold, fontSize: fontSize.md },
  link: { color: c.link, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  sortRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sortRowText: { color: c.text, fontFamily: fonts.medium, fontSize: fontSize.md },
  creatorRow: { gap: GAP, paddingRight: spacing.lg },
  creator: { width: 168 },
  mosaic: { height: 96, flexDirection: 'row', gap: 2, borderRadius: radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.borderSoft },
  mosaicOn: { borderColor: c.primary, borderWidth: 2 },
  mosaicBig: { flex: 3, backgroundColor: c.surfaceMuted },
  mosaicSide: { flex: 2, gap: 2 },
  mosaicSmall: { flex: 1, backgroundColor: c.surfaceMuted },
  creatorMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  avatar: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
  avatarText: { color: c.textOnPrimary, fontFamily: fonts.bold, fontSize: fontSize.xs },
  creatorName: { color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  creatorCount: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.xs },
  fillAll: { flex: 1 },
  ownedChip: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6 },
  endNote: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.sm, textAlign: 'center', paddingVertical: spacing.sm },
  fade: { position: 'absolute', left: 0, right: 0, height: 24 },
  card: { borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surfaceMuted, borderWidth: 1, borderColor: c.borderSoft },
  railRow: { gap: GAP, paddingRight: spacing.lg },
  railCard: { width: 150, aspectRatio: 9 / 16, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surfaceMuted, borderWidth: 1, borderColor: c.borderSoft },
  railCaption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10, paddingTop: 22, paddingBottom: 10, backgroundColor: onMedia.smoke },
  railTitle: { color: onMedia.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  railCreator: { flex: 1, color: onMedia.soft, fontFamily: fonts.regular, fontSize: fontSize.xs },
  railPrice: { color: onMedia.text, fontFamily: fonts.bold, fontSize: fontSize.xs },
  eq: { position: 'absolute', left: 8, top: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.full, backgroundColor: onMedia.smoke },
  eqText: { color: onMedia.text, fontFamily: fonts.semibold, fontSize: fontSize.xs },
  prog: { position: 'absolute', left: 0, bottom: 0, height: 3, backgroundColor: c.accent },
  addBtn: { position: 'absolute', right: 8, bottom: 8, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: onMedia.smoke, borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  moveBtn: { position: 'absolute', right: 8, bottom: 8, minHeight: 32, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radii.full, backgroundColor: onMedia.smoke, borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  addOn: { backgroundColor: c.success, borderColor: c.success },
  ownedTag: { position: 'absolute', right: 8, bottom: 8, minHeight: 28, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radii.full, backgroundColor: onMedia.smoke },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginTop: spacing.md, borderRadius: radii.lg, backgroundColor: c.tint, borderWidth: 1, borderColor: c.borderSoft },
  bannerTitle: { color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  bannerSub: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.xs, marginTop: 2 },
  bannerBtn: { minHeight: 40, paddingHorizontal: 14, borderRadius: radii.full, justifyContent: 'center', backgroundColor: c.primary },
  bannerBtnText: { color: c.textOnPrimary, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  fill: { ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const) },
  badge: { position: 'absolute', left: 8, top: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.full, backgroundColor: onMedia.smoke },
  badgeText: { color: onMedia.text, fontFamily: fonts.semibold, fontSize: fontSize.xs },
  heart: { position: 'absolute', right: 8, top: 8, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: onMedia.smoke, borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  heartOn: { backgroundColor: c.accent, borderColor: c.accent },
  caption: { height: CAPTION, paddingTop: 6, paddingHorizontal: 2 },
  capTitle: { flex: 1, color: c.text, fontFamily: fonts.semibold, fontSize: fontSize.sm },
  capRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  capCreator: { color: c.textMuted, fontFamily: fonts.regular, fontSize: fontSize.xs },
  capPrice: { flexShrink: 0, color: c.link, fontFamily: fonts.bold, fontSize: fontSize.xs },
}));
