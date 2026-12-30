import { Host, TextInput, type TextInputProps } from '@expo/ui'
import { Alert, Platform, Text as NativeText } from 'react-native'
import { useTheme } from './theme'

const android = Platform.OS === 'android'

export function Button({ title, danger, onPress }: { title: string; danger?: boolean; onPress: () => void }) {
  const theme = useTheme()
  return (
    <NativeText
      role="button"
      onPress={onPress}
      style={{ paddingVertical: 8, marginRight: 16, fontSize: 16, color: danger ? theme.danger : theme.link }}
    >
      {title}
    </NativeText>
  )
}

type FieldProps = TextInputProps & {
  radius?: number
  /** Room for something before the text. */
  indent?: number
}

export function Field({ radius = 8, indent = 0, ...props }: FieldProps) {
  const { dark, text, faint, border, background } = useTheme()
  return (
    <Host
      colorScheme={dark ? 'dark' : 'light'}
      ignoreSafeArea="all"
      matchContents={{ vertical: true }}
      style={{ width: '100%', marginVertical: 8 }}
    >
      <TextInput
        placeholderTextColor={faint}
        cursorColor={text}
        // iOS colours it by itself; the others have a string here.
        textStyle={{ fontSize: 16, ...(Platform.OS !== 'ios' && { color: text as string }) }}
        style={{
          paddingLeft: 12 + indent,
          paddingRight: 12,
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
    </Host>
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

/** Asks before something that can't be undone. */
export const confirm = (question: string, action: string) =>
  Platform.OS === 'web'
    ? Promise.resolve(window.confirm(question))
    : new Promise<boolean>(resolve =>
        Alert.alert(
          question,
          undefined,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: action, style: 'destructive', onPress: () => resolve(true) },
          ],
          { cancelable: true, onDismiss: () => resolve(false) },
        ),
      )
