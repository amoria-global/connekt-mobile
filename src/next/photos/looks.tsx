/** Choosing how an album or a book looks. The choice is kept with the account, so it follows somebody to the website and to every phone. */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { storage } from '@/services/storage';
import { Btn, feel, FIXED, Sheet, T, useLook } from '../kit';
import { DESIGNS, isDesign, useDesignWords, type Design } from '../words/designs';
import { Framed, ROOM } from './Wall';

const place = (kind: string, id: string) => `ck_design:${kind}:${id}`;

/** @param saved what the account says; undefined until it has answered */
export function useDesign(kind: 'album' | 'book', id: string | undefined, saved: string | null | undefined, save: (d: Design) => Promise<unknown>) {
  const [here, setHere] = useState<Design | null>(null), [picked, setPicked] = useState<Design | null>(null), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => { let on = true; if (id) storage.get(place(kind, id)).then((v) => { if (on && isDesign(v)) setHere(v); }).catch(() => {}); return () => { on = false; }; }, [kind, id]);
  const choose = useCallback(async (d: Design) => {
    if (!id) return;
    setPicked(d); setFailed(false); setBusy(true); void storage.set(place(kind, id), d);
    try { await save(d); } catch { setFailed(true); } finally { setBusy(false); }
  }, [id, kind, save]);
  return { design: picked ?? (isDesign(saved) ? saved : here ?? 'own'), choose, busy, failed };
}

/** A small corner of the room, with photos of this very album. */
function Swatch({ design, photos, w }: { design: Design; photos: string[]; w: number }) {
  const l = useLook(), h = w * 0.78, pic = (i: number, s: object = { flex: 1 }) => <Image key={i} source={photos[i % Math.max(1, photos.length)] ? { uri: photos[i % photos.length] } : undefined} style={[{ backgroundColor: l.hollow }, s]} contentFit="cover" contentPosition="top" />, fill = { width: '100%' as const, height: '100%' as const };
  return (
    <View style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 12, backgroundColor: ROOM[design] ?? l.pale }}>
      {design === 'own' ? <View style={{ width: w * 0.8, height: h * 0.8, gap: 3 }}><View style={{ flex: 1.2, flexDirection: 'row', gap: 3 }}>{pic(0, { flex: 1.5 })}{pic(1)}</View><View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>{pic(2)}{pic(3, { flex: 1.3 })}</View></View>
        : design === 'magazine' ? <View style={{ width: w * 0.62, height: h * 0.86, gap: 3, backgroundColor: FIXED.white, boxShadow: '0 8px 14px -5px rgba(0,0,0,0.5)' }}>{pic(0, { flex: 1.5 })}<View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>{pic(1)}{pic(2)}</View></View>
          : <View style={{ flexDirection: 'row', gap: 12, transform: [{ scale: design === 'leather' ? 0.95 : 0.62 }] }}>{[0, 1].map((i) => <View key={i} style={design === 'instant' ? { transform: [{ rotate: i ? '3deg' : '-4deg' }] } : undefined}><Framed design={design} w={design === 'instant' ? 96 : 56} h={design === 'instant' ? 112 : 74}>{pic(i, fill)}</Framed></View>)}</View>}
    </View>
  );
}

export function LookSheet({ open, onClose, kind, design, photos, onChoose, busy, failed, forAll }: { open: boolean; onClose: () => void; kind: 'album' | 'book'; design: Design; photos: string[]; onChoose: (d: Design) => void; busy?: boolean; failed?: boolean; /** Everybody who opens it sees the choice. */ forAll?: boolean }) {
  const w = useDesignWords(), l = useLook(), [room, setRoom] = useState(0), size = (room - 14) / 2;
  return (
    <Sheet open={open} onClose={onClose} title={w.title} closeLabel={w.close} high={0.88}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 16 }}>
        <T c={l.soft}>{forAll ? w.book : w.mine}</T>
        <View accessibilityRole="radiogroup" onLayout={(e) => setRoom(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 20 }}>
          {room > 0 && DESIGNS.map((d) => {
            const [name, line] = w.names[d === 'own' ? (kind === 'book' ? 'ownBook' : 'ownAlbum') : d], on = d === design;
            return <Pressable key={d} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${name}. ${line}`} onPress={() => { feel(); onChoose(d); }} style={{ width: size, gap: 4 }}><View style={{ borderRadius: 13, borderWidth: 3, borderColor: on ? l.pink : 'transparent' }}><Swatch design={d} photos={photos} w={size - 6} /></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T b style={{ flexShrink: 1 }}>{name}</T>{on && <Ionicons name="checkmark-circle" size={19} color={l.pinkInk} />}</View><T k="fine" c={l.soft}>{line}</T></Pressable>;
          })}
        </View>
        {failed && <T accessibilityRole="alert" c={l.red}>{forAll ? w.failed : w.failedMine}</T>}
        <Btn title={busy ? w.saving : w.done} wide busy={busy} onPress={onClose} />
      </ScrollView>
    </Sheet>
  );
}
