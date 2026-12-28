import { type TextInputRef, useNativeState } from '@expo/ui'
import { useEffect, useRef, useState } from 'react'
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../ui/theme'
import { Field } from '../ui/controls'

/** As in SearchField.ios.tsx: one X empties it, the other ends the search. */
export function SearchField({ onTyping }: { onTyping?: (typing: boolean) => void }) {
  const input = useRef<TextInputRef>(null)
  const value = useNativeState('')
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  useEffect(() => onTyping?.(focused), [onTyping, focused])
  useEffect(() => {
    // Android leaves the field focused when the keyboard is closed.
    const hidden = Keyboard.addListener('keyboardDidHide', () => input.current?.blur())
    return () => hidden.remove()
  }, [])
  const clear = () => {
    value.value = ''
    setText('')
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Field
          ref={input}
          value={value}
          placeholder="Search"
          autoCapitalize="none"
          returnKeyType="search"
          radius={22}
          onChangeText={setText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {/* Android's field keeps every touch to itself: until it is in use, drags reach the sheet here. */}
        {Platform.OS === 'android' && !focused && (
          <Pressable
            accessible={false}
            tabIndex={-1}
            onPress={() => input.current?.focus()}
            style={StyleSheet.absoluteFill}
          />
        )}
        {text !== '' && (
          <View style={{ position: 'absolute', right: 10 }}>
            <Cross
              label="Clear"
              size={24}
              onPress={() => {
                clear()
                input.current?.focus()
              }}
            />
          </View>
        )}
      </View>
      {(focused || text !== '') && (
        <Cross
          label="Cancel"
          size={44}
          onPress={() => {
            clear()
            setFocused(false)
            input.current?.blur()
          }}
        />
      )}
    </View>
  )
}

function Cross({ label, size, onPress }: { label: string; size: number; onPress: () => void }) {
  const { text, border } = useTheme()
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      // Or the field loses focus first, on web, and this is gone before it is clicked.
      {...{ onMouseDown: (e: { preventDefault(): void }) => e.preventDefault() }}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: border,
      }}
    >
      <Text style={{ color: text, fontSize: size * 0.42 }}>✕</Text>
    </Pressable>
  )
}
