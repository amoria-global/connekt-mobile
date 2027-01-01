/**
 * What waits: unread news and letters, and requests to answer. Asked once for the whole app, again when somebody comes back to it, and never
 * more than once in twenty seconds. A question that fails leaves the number as it was: a number is never guessed.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { useRole } from '@/features/auth/role';
import { getOpportunityCounts } from '@/features/hybrid/api';
import { getUnreadCount as unreadLetters } from '@/features/inbox/api';
import { listNotifications } from '@/features/notifications/api';
import { useAuth } from '@/store/auth';
import { useWorkspace } from '@/store/workspace';
import type { Count } from './rooms';

type Counts = Record<Count, number>;
const NONE: Counts = { news: 0, letters: 0, requests: 0 };
const useStore = create<{ counts: Counts; of: string; at: number }>(() => ({ counts: NONE, of: '', at: 0 }));

export function useCounts(): Counts {
  const { role, isPhotographer } = useRole(), me = useAuth((s) => s.user?.customerId), workspace = useWorkspace((s) => s.activeId), of = `${me}|${workspace ?? ''}`, state = useStore();
  useEffect(() => {
    if (!me) return undefined;
    const ask = (again: boolean) => {
      const now = useStore.getState();
      if (now.of === of && Date.now() - now.at < (again ? 20_000 : 60_000)) return;
      useStore.setState({ of, at: Date.now(), ...(now.of === of ? {} : { counts: NONE }) });
      const put = (key: Count) => (n: number) => { if (useStore.getState().of === of && Number.isFinite(n)) useStore.setState((s) => ({ counts: { ...s.counts, [key]: n } })); };
      listNotifications(role).then((all) => put('news')(all.filter((n) => !n.read).length), () => undefined);
      unreadLetters().then(put('letters'), () => undefined);
      if (isPhotographer) getOpportunityCounts().then((c) => put('requests')(c.pending), () => undefined);
    };
    ask(false);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') ask(true); });
    return () => sub.remove();
  }, [me, of, role, isPhotographer]);
  return state.of === of ? state.counts : NONE;
}
