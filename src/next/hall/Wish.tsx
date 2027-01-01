/** The page behind a shared wish link: the day, and the table where a wish is made. What may be sent is decided in (public)/wish/[id].tsx. */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedT } from '@/i18n/sharedStrings';
import { named } from '../home/parts';
import { Btn, FIXED, Round, T, useLook } from '../kit';
import { useWhen } from '../page';
import { Leaf } from '../things';

export default function Wish({ title, src, date, start, place, back, see, invited, closed, table }: { title: string; src: ImageSource | number | string; date?: string | null; start?: string | null; place?: string | null; back: () => void; see: () => void; invited: string | null; /** Why nothing can be sent any more. */ closed: string | null; table: ReactNode }) {
  const l = useLook(), safe = useSafeAreaInsets(), when = useWhen(), { tr } = useSharedT();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 60 + safe.bottom }}>
        <View style={{ height: 330, justifyContent: 'flex-end' }}>
          <Image source={typeof src === 'string' ? { uri: src } : src} contentFit="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} accessibilityLabel={named(title)} />
          <LinearGradient colors={[FIXED.shade, FIXED.veil, FIXED.deep]} locations={[0, 0.35, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, padding: 20 }}>{!!date && <Leaf date={date} />}<View style={{ flex: 1 }}><T k="h2" c={FIXED.white}>{named(title)}</T>{!!date && <T c={FIXED.onDark}>{[when(date, undefined, true), (start ?? '').slice(0, 5), place ? named(place) : ''].filter(Boolean).join(', ')}</T>}</View></View>
          <View style={{ position: 'absolute', top: safe.top + 10, left: 14 }}><Round dark icon="arrow-back" label={tr('Back')} onPress={back} /></View>
        </View>
        <View style={{ padding: 20, gap: 16 }}>{!!invited && !closed && <T b c={l.pinkInk} style={{ fontSize: 18 }}>{invited}</T>}{closed ? <T k="h3" style={{ paddingVertical: 20 }}>{closed}</T> : table}<Btn tone="text" title={tr('View details')} onPress={see} style={{ alignSelf: 'flex-start' }} /></View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
