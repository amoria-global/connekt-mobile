/**
 * The frame of joining, codes and passwords: the thing that is being made hangs on its wire over a wall, the question stands under it. It takes
 * the same props as AuthGlassLayout, which hands over to it in the new look.
 */
import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PinkMain } from '@/components/ui/Button';
import { HELP_HREF } from '@/components/help/GlobalHelpButton';
import { LanguageSelectorSheet } from '@/components/LanguageSelectorSheet';
import type { AuthGlassLayout } from '@/features/auth/AuthGlassLayout';
import Stage from '@/features/auth/stage/Stage';
import { useLanguage } from '@/store/language';
import { useTheme } from '@/theme';
import { feel, LookProvider, Pen, Round, T, useLook } from '../kit';
import { penned, useDoorWords } from './words';

type Props = ComponentProps<typeof AuthGlassLayout>;
export default function Frame(p: Props) {
  const { isDark } = useTheme();
  return <LookProvider day={!isDark}><StatusBar style={isDark ? 'light' : 'dark'} /><Inside {...p} /></LookProvider>;
}

function Inside({ make, say = '', title, subtitle, children, onBack, eyebrow, centered, footer, scrollRef, bandFooter }: Props) {
  const l = useLook(), w = useDoorWords(), safe = useSafeAreaInsets(), { height: H } = useWindowDimensions(), router = useRouter(), code = useLanguage((s) => s.language), [typing, setTyping] = useState(false), [tongue, setTongue] = useState(false);
  useEffect(() => { const a = Keyboard.addListener('keyboardDidShow', () => setTyping(true)), b = Keyboard.addListener('keyboardDidHide', () => setTyping(false)); return () => { a.remove(); b.remove(); }; }, []);
  // By day the walls are pale and by night they are deep, so the ink on them follows the look.
  const bar = safe.top + 46, wall = make ? Math.round(Math.min(bar + 250, Math.max(bar + 168, H * 0.36))) - (typing ? 66 : 0) : bar, back = onBack ?? (router.canGoBack() ? () => router.back() : undefined);
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false}>
        <View style={{ height: wall, overflow: 'hidden' }}>
          {make ? <Stage {...make} say={typing ? '' : say} top={bar} height={wall} /> : null}
          <View style={{ position: 'absolute', left: 8, right: 8, top: safe.top + 2, flexDirection: 'row', alignItems: 'center' }}>
            {back ? <Round icon="arrow-back" label={w.back} onPress={back} /> : null}<View style={{ flex: 1 }} />
            <Pressable accessibilityRole="button" accessibilityLabel={`${w.language}: ${code.toUpperCase()}`} onPress={() => { feel(); setTongue(true); }} style={{ minWidth: 44, minHeight: 44, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="globe-outline" size={20} color={l.ink} /><T b>{code.toUpperCase()}</T></Pressable>
            <Round icon="help-circle-outline" label={w.help} onPress={() => router.push(HELP_HREF as Href)} />
          </View>
        </View>
        {bandFooter}
        <View style={{ flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 22, paddingTop: make ? 20 : 8, paddingBottom: safe.bottom + 18, gap: 16 }}>
          <View style={{ gap: 5, alignItems: centered ? 'center' : undefined }}>{eyebrow}<Pen text={penned(title)} center={centered} />{typeof subtitle === 'string' ? <T c={l.soft} style={centered ? { textAlign: 'center' } : undefined}>{subtitle}</T> : subtitle}</View>
          <PinkMain.Provider value>{children}{footer ? <View style={{ flexGrow: 1, justifyContent: 'flex-end' }}>{footer}</View> : null}</PinkMain.Provider>
        </View>
      </ScrollView>
      <LanguageSelectorSheet visible={tongue} onClose={() => setTongue(false)} />
    </View>
  );
}
