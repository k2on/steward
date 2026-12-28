import {
  Host,
  Text as ExpoText,
  TextInput,
  type TextInputProps,
  useNativeState,
} from '@expo/ui'
import type { ComponentProps } from 'react'
import { Alert, Platform, Text as NativeText } from 'react-native'
import { useTheme } from './theme'

const android = Platform.OS === 'android'

/** Where the controls of the system go: each needs one around it. */
function Control(props: ComponentProps<typeof Host>) {
  return <Host colorScheme={useTheme().dark ? 'dark' : 'light'} ignoreSafeArea="all" {...props} />
}

/** As wide as what it says. */
export function Text({ children }: { children: string }) {
  return (
    <Control matchContents style={{ marginRight: 16 }}>
      <ExpoText textStyle={{ color: useTheme().text, fontSize: 16 }}>{children}</ExpoText>
    </Control>
  )
}

export function Title({ children = '' }: { children?: string }) {
  return (
    <Control matchContents={{ vertical: true }}>
      <ExpoText textStyle={{ color: useTheme().text, fontSize: 24 }}>{children}</ExpoText>
    </Control>
  )
}

export const row = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } as const

export function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <NativeText
      role="button"
      onPress={onPress}
      style={{ paddingVertical: 8, marginRight: 16, fontSize: 16, color: useTheme().link }}
    >
      {title}
    </NativeText>
  )
}

export function Field({ radius = 8, ...props }: TextInputProps & { radius?: number }) {
  const { text, faint, border, background } = useTheme()
  return (
    <Control matchContents={{ vertical: true }} style={{ width: '100%', marginVertical: 8 }}>
      <TextInput
        placeholderTextColor={faint}
        cursorColor={text}
        textStyle={{ color: text, fontSize: 16 }}
        style={{
          paddingHorizontal: 12,
          borderWidth: 1,
          borderColor: border,
          borderRadius: radius,
          // Android puts the text at the top of a set height, and fills it all with the
          // border's colour if there is no other.
          ...(android
            ? { paddingVertical: 12, backgroundColor: background }
            : { height: 44, backgroundColor: 'transparent' }),
        }}
        {...props}
      />
    </Control>
  )
}

/** A field that hands over what was typed on enter, and empties. */
export function Entry({ placeholder, onEnter }: { placeholder: string; onEnter: (text: string) => void }) {
  const value = useNativeState('')
  return (
    <Field
      value={value}
      placeholder={placeholder}
      autoCapitalize="none"
      onSubmitEditing={text => {
        if (!text.trim()) return
        onEnter(text.trim())
        value.value = ''
      }}
    />
  )
}

/** Shows why an auth call was refused, if it was. */
export async function report(call: Promise<{ error: { message?: string } | null }>) {
  const { error } = await call
  if (!error) return true
  const message = error.message ?? 'Something went wrong'
  if (Platform.OS === 'web') window.alert(message)
  else Alert.alert(message)
  return false
}
