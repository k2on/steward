import type { Zero } from '@rocicorp/zero'
import { ZeroProvider } from '@rocicorp/zero/react'
import { mutators, schema } from '@steward/zero'
import { Stack } from 'expo-router'
import type { ComponentProps } from 'react'
import { Platform } from 'react-native'
import { AccountMenu } from '../../auth/AccountMenu'
import { current } from '../../auth/auth'
import { kvStore } from '../../lib/kv-store'
import { zeroURL } from '../../lib/servers'
import { useSession } from '../../auth/session'

/** Opened directly, a page still has the map to go back to. */
export const unstable_settings = { initialRouteName: 'index' }

// Not inline: ZeroProvider starts over whenever this is another function.
const init = (zero: Zero) => {
  current.zero = zero
}

/** Elsewhere than on iOS, the map stays in sight around it. */
const overMap: ComponentProps<typeof Stack.Screen>['options'] = {
  headerShown: false,
  ...(Platform.OS === 'ios'
    ? { presentation: 'modal' }
    : {
        presentation: 'transparentModal',
        animation: 'slide_from_bottom',
        contentStyle: { backgroundColor: 'transparent' },
      }),
}

/** Everything in this folder is for people who are signed in, and has Zero. */
export default function AppLayout() {
  const { session } = useSession()
  if (!session) return null
  return (
    <ZeroProvider {...session} {...{ cacheURL: zeroURL, schema, mutators, kvStore, init }}>
      <Stack screenOptions={{ headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen
          name="index"
          options={{
            title: 'Steward',
            // Always there on iOS, or it moves by itself when going to another page and back.
            headerShown: Platform.OS === 'ios',
            headerTransparent: true,
            headerTitle: '',
            headerRight: () => <AccountMenu />,
          }}
        />
        <Stack.Screen name="organization" options={overMap} />
        <Stack.Screen name="record" options={overMap} />
      </Stack>
    </ZeroProvider>
  )
}
