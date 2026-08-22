import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { setApiClient } from '@/src/api/client';
import { MockApiClient } from '@/src/api/mockClient';
import { initNotifications } from '@/src/lib/notifications';
import { useSession } from '@/src/store/sessionStore';
import { theme } from '@/src/theme/theme';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

// The mock backend is seeded from the live idealnutritionnow.com catalog.
// Production swaps this single line for the Shopify-backed client.
setApiClient(new MockApiClient());

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: theme.colors.primary,
    background: theme.colors.background,
    card: theme.colors.surface,
    text: theme.colors.text,
    border: theme.colors.border,
  },
};

export default function RootLayout() {
  const refresh = useSession((s) => s.refresh);

  useEffect(() => {
    refresh().finally(() => SplashScreen.hideAsync());
    initNotifications();
  }, [refresh]);

  return (
    <ThemeProvider value={navTheme}>
      <Stack
        screenOptions={{
          headerTintColor: theme.colors.primary,
          headerTitleStyle: { color: theme.colors.text, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="meal/[handle]" options={{ title: 'Meal' }} />
        <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
        <Stack.Screen name="order/[id]" options={{ title: 'Order' }} />
        <Stack.Screen
          name="notifications"
          options={{ title: 'Notifications', presentation: 'modal' }}
        />
        <Stack.Screen name="locations" options={{ title: 'Locations' }} />
        <Stack.Screen name="subscription" options={{ title: 'My Subscription' }} />
        <Stack.Screen name="faqs" options={{ title: 'FAQs' }} />
      </Stack>
    </ThemeProvider>
  );
}
