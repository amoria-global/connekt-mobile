/** The photos of an album in the look somebody chose for it. Photos come in parts of twelve; a part is laid out once the shapes of its photos are known. */
import { memo, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { Pressable, View, type LayoutRectangle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { FallbackImage } from '@/features/gallery/FallbackImage';
import type { Design } from '../words/designs';
import { F, FIXED, T, useLook } from '../kit';
import { pagesOf, pairsOf, rowsOf, tame } from './shapes';

export const PART = 12;
export type Photo = { id: string; url?: string; fullUrl?: string; caption?: string };
/** The shapes of the photos seen so far, so an album opened again stands at once. */
const SHAPES = new Map<string, number>();

/** What a frame needs on each side of the photo. */
const EDGE: Record<Design, number> = { own: 0, oak: 17, black: 17, leather: 6, magazine: 0, instant: 8 };

/** A photo as a thing: in its frame, held by corners, or on an instant print. */
export function Framed({ design, w, h, children, caption, big }: { design: Design; w: number; h: number; children: ReactNode; caption?: string; /** Looked at by itself. */ big?: boolean }) {
  if (design === 'oak' || design === 'black') {
    const wood = big ? 18 : 9, mat = EDGE[design] - 9 + (big ? 12 : 0);
    return (
      <View style={{ boxShadow: big ? '6px 22px 30px -8px rgba(20,12,4,0.7)' : '3px 9px 12px -4px rgba(20,12,4,0.6)' }}>
        <LinearGradient colors={design === 'oak' ? FIXED.oak : FIXED.ebony} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: wood }}>
          <View style={{ padding: mat, backgroundColor: FIXED.mat, boxShadow: 'inset 2px 3px 5px rgba(30,20,8,0.45)' }}><View style={{ width: w, height: h }}>{children}</View></View>
        </LinearGradient>
      </View>
    );
  }
  if (design === 'leather') {
    const s = big ? 30 : 20, corner = (left: boolean, top: boolean) => <View key={`${left}${top}`} pointerEvents="none" style={{ position: 'absolute', width: s, height: s, overflow: 'hidden', [left ? 'left' : 'right']: -3, [top ? 'top' : 'bottom']: -3 }}><View style={{ position: 'absolute', width: s * 1.42, height: s * 1.42, backgroundColor: FIXED.corner, transform: [{ rotate: '45deg' }], [left ? 'left' : 'right']: -s * 0.92, [top ? 'top' : 'bottom']: -s * 0.92, borderWidth: 1, borderColor: FIXED.cornerEdge }} /></View>;
    return <View style={{ padding: EDGE.leather, backgroundColor: FIXED.mat, boxShadow: '0 5px 11px -3px rgba(0,0,0,0.9)' }}><View style={{ width: w, height: h }}>{children}</View>{[corner(true, true), corner(false, true), corner(true, false), corner(false, false)]}</View>;
  }
  if (design === 'instant') return (
    <View style={{ width: w, padding: EDGE.instant, paddingBottom: 0, borderRadius: 2, backgroundColor: FIXED.mat, boxShadow: '0 8px 16px -6px rgba(30,20,8,0.55)' }}>
      <View style={{ width: w - EDGE.instant * 2, height: w - EDGE.instant * 2 }}>{children}</View>
      <View style={{ height: h - w + EDGE.instant, justifyContent: 'center' }}>{!!caption && <T numberOfLines={1} c={FIXED.penInk} style={{ fontFamily: F.pen, fontSize: big ? 32 : 22, lineHeight: big ? 42 : 29, textAlign: 'center' }}>{caption}</T>}</View>
    </View>
  );
  return <View style={{ width: w, height: h }}>{children}</View>;
}

type PartProps = { photos: Photo[]; from: number; width: number; design: Design; wish: number; chosen?: Set<string>; names: (n: number) => string; onOpen: (at: number, box?: LayoutRectangle) => void; onHold?: (at: number) => void };
/** Twelve photos and how they lie. */
export const Part = memo(function Part({ photos, from, width, design, wish, chosen, names, onOpen, onHold }: PartProps) {
  const l = useLook(), known = () => photos.every((p) => SHAPES.has(p.id)), [ready, settle] = useReducer(() => true, undefined, known), refs = useRef<Record<number, View | null>>({});
  // A photo that never comes does not hold the others back.
  useEffect(() => { if (ready) return; const t = setTimeout(settle, 2200); return () => clearTimeout(t); }, [ready]);
  const gap = design === 'own' ? 4 : design === 'magazine' ? 6 : design === 'instant' ? 14 : 18, edge = design === 'own' || design === 'magazine' ? 0 : EDGE[design];
  const rows = useMemo(() => {
    const shapes = photos.map((p) => (ready ? SHAPES.get(p.id) ?? 0.8 : 0.8));
    return design === 'magazine' ? pagesOf(photos.length, width, gap, from ? 0 : 1) : design === 'instant' ? pairsOf(photos.length, width, gap) : rowsOf(shapes, width, design === 'own' ? wish : wish * 0.92, gap, edge, design === 'own' ? 4 : 2);
  }, [photos, ready, design, width, gap, edge, wish, from]);
  const press = (at: number) => { const v = refs.current[at]; if (!v?.measureInWindow) onOpen(from + at); else v.measureInWindow((x, y, w, h) => onOpen(from + at, { x, y, width: w, height: h })); };
  return (
    <View style={{ gap, paddingBottom: gap }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap, justifyContent: design === 'own' || design === 'magazine' ? 'flex-start' : 'center' }}>
          {r.items.map(({ at, w }) => {
            const p = photos[at], on = chosen?.has(p.id), turn = design === 'instant' ? [-2.2, 1.7, -0.8, 1.2, -1.4][(from + at) % 5] : 0;
            return (
              <Pressable key={p.id} ref={(v) => { refs.current[at] = v as unknown as View; }} accessibilityRole={chosen ? 'checkbox' : 'imagebutton'} accessibilityState={chosen ? { checked: !!on } : undefined} accessibilityLabel={names(from + at + 1)} onPress={() => press(at)} onLongPress={onHold ? () => onHold(from + at) : undefined} style={({ pressed }) => ({ transform: [{ rotate: `${turn}deg` }, { scale: pressed ? 0.98 : 1 }] })}>
                <Framed design={design} w={w} h={r.h} caption={p.caption}>
                  <FallbackImage uri={p.url} fallbackUri={p.fullUrl && p.fullUrl !== p.url ? p.fullUrl : undefined} recyclingKey={p.id} cachePolicy="memory-disk" accessibilityIgnoresInvertColors contentFit="cover" contentPosition={{ left: '50%', top: '28%' }} transition={140} style={{ width: '100%', height: '100%', backgroundColor: l.hollow, opacity: ready ? 1 : 0 }}
                    onLoad={(e) => { const s = e.source; if (s?.width && s.height) SHAPES.set(p.id, tame(s.width / s.height)); if (!ready && known()) settle(); }} />
                </Framed>
                {chosen && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: on ? 4 : 0, borderColor: l.pink, backgroundColor: on ? FIXED.veil : 'transparent' }}><View style={{ position: 'absolute', right: 6, top: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: FIXED.white, backgroundColor: on ? l.pink : FIXED.glass }}>{on && <Ionicons name="checkmark" size={18} color={FIXED.white} />}</View></View>}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
});

/** The room a look hangs in: plaster, a table, black pages. */
export const ROOM: Record<Design, string | undefined> = { own: undefined, oak: FIXED.plaster, black: FIXED.plaster, leather: FIXED.leaf, magazine: FIXED.white, instant: FIXED.linen };
