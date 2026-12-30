import { FieldGroup, Host, Text, TextInput, type TextInputProps } from '@expo/ui'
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

/** A text field as a line of a form. */
export function FormInput(props: TextInputProps) {
  const { text, faint } = useTheme()
  return (
    <TextInput
      placeholderTextColor={faint}
      cursorColor={text}
      // On web it has a box of its own, inside the one of the form.
      style={Platform.OS === 'web' ? { width: '100%', borderWidth: 0, paddingHorizontal: 0, backgroundColor: 'transparent' } : undefined}
      // iOS colours it by itself; the others have a string here.
      textStyle={{ fontSize: 16, ...(Platform.OS !== 'ios' && { color: text as string }) }}
      {...props}
    />
  )
}
