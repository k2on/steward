import { getRandomValues } from 'expo-crypto'

// Hermes has no crypto.getRandomValues, which Zero uses to generate client IDs.
globalThis.crypto ??= {} as Crypto
globalThis.crypto.getRandomValues ??= getRandomValues as Crypto['getRandomValues']
