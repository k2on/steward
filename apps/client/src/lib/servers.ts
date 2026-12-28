import Constants from 'expo-constants'
import { Platform } from 'react-native'

// The deployed web app shares its address with everything else. In dev all of
// it runs on Metro's machine, so reuse the host that Metro was reached at.
const deployed = Platform.OS === 'web' && !__DEV__ ? window.location.origin : undefined
const host =
  Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0]

export const serverURL =
  process.env.EXPO_PUBLIC_SERVER_URL ?? deployed ?? `http://${host ?? 'localhost'}:3001`
export const zeroURL =
  process.env.EXPO_PUBLIC_ZERO_URL ?? deployed ?? `http://${host ?? 'localhost'}:4848`
