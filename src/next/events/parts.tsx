import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';

/** Filters beside each other. They move sideways instead of pushing the page down. */
export function Chips({ label, children }: { label: string; children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={label} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 2 }}>{children}</ScrollView>;
}
