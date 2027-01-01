/** The dial under every main room, living on the person who is signed in: their rooms, their one main deed, and what waits behind each word. */
import { useEffect, useMemo, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { usePathname, useRouter, type Href } from 'expo-router';
import { useRole } from '@/features/auth/role';
import { selectIsShared, useWorkspace } from '@/store/workspace';
import { useTheme } from '@/theme';
import Dial from '../Dial';
import { LookProvider, useSheets } from '../kit';
import { useCounts } from './counts';
import { placeOf, roomAt, type Room } from './rooms';
import { useShellWords } from './words';

/** Everything that depends on who this is and where they work. */
export function usePlace() {
  const { role, isCollaboratorWorkspace } = useRole(), shared = useWorkspace(selectIsShared);
  return useMemo(() => placeOf(role, { shared, collaborator: isCollaboratorWorkspace }), [role, shared, isCollaboratorWorkspace]);
}

export default function Shell() {
  const place = usePlace(), w = useShellWords(), { isDark } = useTheme(), router = useRouter(), path = usePathname(), counts = useCounts(), [typing, setTyping] = useState(false), [last, setLast] = useState(place.bar[0].key as string);
  useEffect(() => {
    const ios = Platform.OS === 'ios', a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setTyping(true)), b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setTyping(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  // A room that is not in the dial leaves the brackets where they were, so somebody sees where "back" leads.
  const here = roomAt(place, path);
  useEffect(() => { if (here) setLast(here); }, [here]);
  // What waits behind a word that is not in the dial is told by the word that leads there.
  const behind = (r: Room) => (r.key === 'you' ? counts.news + counts.letters : r.key === 'bookings' ? counts.requests : r.count ? counts[r.count] : 0);
  const covered = useSheets((s) => s.open > 0);
  if (typing || covered) return null;
  return (
    <LookProvider day={!isDark}>
      <Dial rooms={place.bar.map((r) => ({ key: r.key, word: w.rooms[r.key], badge: behind(r) || undefined })) as never} at={here ?? last} label={w.menu}
        onGo={(key) => { const r = place.bar.find((x) => x.key === key); if (r) router.navigate(r.href as Href); }}
        shutter={{ word: w.acts[place.act.key], icon: place.act.icon, red: place.act.red, onPress: () => router.push(place.act.href as Href) }} />
    </LookProvider>
  );
}
