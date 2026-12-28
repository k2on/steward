import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SessionProvider, useSession } from '../auth/session'
import { useTheme } from '../ui/theme'

export default function RootLayout() {
  const { dark, background, text } = useTheme()
  const base = dark ? DarkTheme : DefaultTheme
  return (
    // Also colours what is behind the pages, seen when one is swiped too far.
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background, card: background, text, primary: text } }}>
      <SessionProvider>
        <StatusBar style="auto" />
        <Screens />
      </SessionProvider>
    </ThemeProvider>
  )
}

function Screens() {
  const { session } = useSession()
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  )
}
