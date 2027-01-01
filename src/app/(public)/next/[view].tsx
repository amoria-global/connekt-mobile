/**
 * The six screens of the new direction, before they take the place of the old ones. Only on a developer's computer: in a release this address
 * leads home. ?look=day shows it by day, ?at= opens a state worth a look (lens, sheet, viewer, darkroom).
 */
import { useFonts } from 'expo-font';
import { Redirect, Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Album from '@/next/Album';
import ClientHome from '@/next/ClientHome';
import { LookProvider, Pen, T, useLook } from '@/next/kit';
import Live from '@/next/Live';
import Opening from '@/next/Opening';
import Parts from '@/next/Parts';
import Profile from '@/next/Profile';
import StudioHome from '@/next/StudioHome';

const SCREENS = [['opening', 'Opening and signing in'], ['home', 'Home for a client'], ['live', 'An event that is live'], ['profile', 'A photographer and booking'], ['album', 'An album and its photos'], ['studio', 'The studio of a photographer'], ['parts', 'Every shared piece']] as const;

export default function Next() {
  const { view: screen, look, at } = useLocalSearchParams<{ view: string; look?: string; at?: string }>(), router = useRouter(), day = look === 'day';
  const [ready] = useFonts({ AlexBrush: require('../../../../assets/fonts/AlexBrush-Regular.ttf') });
  if (!__DEV__) return <Redirect href="/" />;
  if (!ready) return null;
  const to = (s: string, more = '') => router.push(`/next/${s}?look=${day ? 'day' : 'night'}${more}` as Href), back = () => (router.canGoBack() ? router.back() : router.replace('/next/all' as Href));
  const dark = !day || ['opening', 'live', 'album', 'studio'].includes(screen);
  return (
    <LookProvider key={`${screen}${at ?? ''}`} day={day}>
      <Stack.Screen options={{ headerShown: false }} /><StatusBar style={dark ? 'light' : 'dark'} />
      {screen === 'opening' ? <Opening onIn={() => to('home')} hold={at === 'lens'} /> : screen === 'home' ? <ClientHome go={(s) => to(s)} /> : screen === 'live' ? <Live back={back} /> : screen === 'profile' ? <Profile back={back} sheet={at === 'sheet'} /> : screen === 'album' ? <Album back={back} viewer={at === 'viewer' ? 3 : undefined} developing={at === 'darkroom'} /> : screen === 'studio' ? <StudioHome go={(s) => to(s)} /> : screen === 'parts' ? <Parts back={back} /> : <All open={to} turn={() => router.replace(`/next/all?look=${day ? 'night' : 'day'}` as Href)} />}
    </LookProvider>
  );
}

function All({ open, turn }: { open: (s: string) => void; turn: () => void }) {
  const l = useLook(), safe = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: l.page }} contentContainerStyle={{ padding: 20, paddingTop: safe.top + 24, gap: 4 }}>
      <Pen text="The new {look}" /><View style={{ height: 12 }} />
      {SCREENS.map(([key, name], i) => <Pressable key={key} accessibilityRole="button" onPress={() => open(key)} style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderColor: l.rule }}><T k="h2" c={l.pinkInk} accessibilityRole="none">{i + 1}</T><T k="h3" accessibilityRole="none">{name}</T></Pressable>)}
      <Pressable accessibilityRole="button" onPress={turn} style={{ minHeight: 58, justifyContent: 'center' }}><T k="h3" c={l.navy} accessibilityRole="none">{l.dark ? 'See them by day' : 'See them by night'}</T></Pressable>
    </ScrollView>
  );
}
