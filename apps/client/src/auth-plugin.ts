import { expoClient } from '@better-auth/expo/client'
import * as SecureStore from 'expo-secure-store'

/** Phones have no cookies: this keeps the session in the keychain. */
export const authPlugin = expoClient({
  scheme: 'steward',
  storagePrefix: 'steward',
  storage: SecureStore,
})
