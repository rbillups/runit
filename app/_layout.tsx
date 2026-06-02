import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { AuthProvider } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            headerBackTitle: '',
            headerBackButtonDisplayMode: 'minimal',
          }}>
          <Stack.Screen name="(tabs)" options={{ title: 'UP Next' }} />
          <Stack.Screen name="location-permission" />
          <Stack.Screen name="nearby-courts" />
          <Stack.Screen name="manual-location" />
          <Stack.Screen name="create-run" />
          <Stack.Screen name="court/[id]" />
          <Stack.Screen
            name="auth"
            options={{ presentation: 'modal', headerShown: false }}
          />
          <Stack.Screen
            name="setup-username"
            options={{ presentation: 'modal', headerShown: false }}
          />
          <Stack.Screen name="run/[id]" options={{ headerShown: false }} />
          <Stack.Screen
            name="modal"
            options={{ presentation: 'modal', headerShown: false }}
          />
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
    </AuthProvider>
  );
}
