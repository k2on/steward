import { FieldGroup, Host, Text } from '@expo/ui'
import type { ReactNode } from 'react'
import { Platform } from 'react-native'
import { useTheme } from './theme'

/** A page of settings, as the system has them; what's in it is of Expo UI. */
export function Form({ children }: { children: ReactNode }) {
  return (
    <Host colorScheme={useTheme().dark ? 'dark' : 'light'} style={{ flex: 1 }}>
      <FieldGroup>{children}</FieldGroup>
    </Host>
  )
}

/** Text that matters less. Expo UI wants its colour as a string, which iOS's own aren't. */
export function Faint({ children }: { children: string }) {
  const { faint } = useTheme()
  const color = Platform.OS === 'ios' ? '#8e8e93' : (faint as string)
  return <Text textStyle={{ fontSize: 14, color }}>{children}</Text>
}
