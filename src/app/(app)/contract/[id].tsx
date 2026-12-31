/**
 * The contract of a booking. `id` is the event; a link from a notification may carry the contract's own id instead (`by=contract`).
 */
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SkeletonList } from '@/components/ui/Skeleton';
import { dealById, dealOfEvent } from '@/features/deal/api';
import { ContractView } from '@/features/deal/ContractView';
import { isDeal, plain, type Deal, type NoDeal } from '@/features/deal/model';
import { useDealWords } from '@/features/deal/words';
import { useAsync } from '@/hooks/useAsync';
import { spacing } from '@/theme';

export default function ContractScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const w = useDealWords();
  const { id = '', by } = useLocalSearchParams<{ id?: string; by?: string }>();
  const asked = useAsync<Deal | NoDeal>(useCallback(() => (by === 'contract' ? dealById(id) : dealOfEvent(id)), [id, by]));
  const [mine, setMine] = useState<Deal | null>(null);
  const got = mine ?? asked.data;
  const eventId = isDeal(got) ? got.eventId : id;
  const toEvent = () => router.navigate(`/event/${eventId}` as never);

  return (
    <Screen padded={false} edges={[]}>
      <Stack.Screen options={{ title: plain(w.title) }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={insets.top + 44}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.md, paddingBottom: insets.bottom + 120 }}>
          {isDeal(got) ? (
            <ContractView deal={got} onChange={setMine} onReload={() => { setMine(null); void asked.refresh(); }} onPay={toEvent} onEvent={toEvent} />
          ) : got ? (
            <EmptyState icon="document-text-outline" title={got.status === 'NONE' ? w.none : w.waiting} message={got.status === 'NONE' ? w.noneLine : w.waitingLine} action={{ label: w.event, onPress: toEvent }} />
          ) : asked.loading ? (
            <View><SkeletonList rows={6} /></View>
          ) : (
            <ErrorState message={`${w.lost} ${w.shut}`} onRetry={() => void asked.refresh()} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
