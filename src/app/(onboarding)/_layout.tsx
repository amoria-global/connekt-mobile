import { Stack } from 'expo-router';

import { useLanguage } from '@/hooks/useLanguage';

/** First-launch flow: branded splash → 3 intro slides. The first screen is set here because the navigator no longer takes `initialRouteName`. */
export const unstable_settings = { initialRouteName: 'welcome' };


export default function OnboardingLayout() {
  const { t } = useLanguage();
  return (
    <Stack
      screenOptions={{ headerShown: false, animation: 'fade' }}
    >
      <Stack.Screen name="terms" />
      <Stack.Screen name="splash" />
      <Stack.Screen name="welcome" />
    </Stack>
  );
}
