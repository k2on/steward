import { useState } from 'react'
import { Alert, Platform, Text, TextInput } from 'react-native'

export function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Text role="button" onPress={onPress} style={{ paddingVertical: 8, marginRight: 16, color: '#06c' }}>
      {title}
    </Text>
  )
}

/** A field that hands over what was typed on enter, and empties. */
export function Entry({ placeholder, onEnter }: { placeholder: string; onEnter: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <TextInput
      value={text}
      placeholder={placeholder}
      autoCapitalize="none"
      onChangeText={setText}
      onSubmitEditing={() => {
        if (!text.trim()) return
        onEnter(text.trim())
        setText('')
      }}
      style={{ borderWidth: 1, padding: 12, marginVertical: 8 }}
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
