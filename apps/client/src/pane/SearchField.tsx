import { type TextInputRef, useNativeState } from '@expo/ui'
import { useEffect, useRef, useState } from 'react'
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { keepsFocus } from '../ui/keepsFocus'
import { useTheme } from '../ui/theme'
import { Field } from '../ui/controls'
import { type SearchFieldProps, type SearchToken, useSearchText } from './search'

/** As in SearchField.ios.tsx: one X empties it, the other ends the search. */
export function SearchField(props: SearchFieldProps) {
  const { tokens, onTyping } = props
  const input = useRef<TextInputRef>(null)
  const value = useNativeState('')
  const { text, change, clear } = useSearchText(props, value)
  const [focused, setFocused] = useState(false)
  const [tokensWidth, setTokensWidth] = useState(0)
  useEffect(() => onTyping?.(focused), [onTyping, focused])
  useEffect(() => {
    // Android leaves the field focused when the keyboard is closed.
    const hidden = Keyboard.addListener('keyboardDidHide', () => input.current?.blur())
    return () => hidden.remove()
  }, [])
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
          indent={tokens.length ? tokensWidth : 0}
          onChangeText={change}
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
        {tokens.length > 0 && (
          <View
            onLayout={e => setTokensWidth(e.nativeEvent.layout.width)}
            style={{ position: 'absolute', left: 8, maxWidth: '60%', flexDirection: 'row', gap: 4 }}
          >
            {tokens.map(token => (
              <Token key={token.id} {...token} />
            ))}
          </View>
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

function Token({ title, onRemove }: SearchToken) {
  const { link, onLink } = useTheme()
  return (
    <Pressable
      role="button"
      aria-label={`Remove ${title}`}
      onPress={onRemove}
      {...keepsFocus}
      style={{
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 28,
        borderRadius: 14,
        paddingHorizontal: 10,
        backgroundColor: link,
      }}
    >
      <Text numberOfLines={1} style={{ flexShrink: 1, color: onLink, fontSize: 14, fontWeight: '500' }}>
        {title}
      </Text>
      <Text style={{ color: onLink, fontSize: 11 }}>✕</Text>
    </Pressable>
  )
}

function Cross({ label, size, onPress }: { label: string; size: number; onPress: () => void }) {
  const { text, border } = useTheme()
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      {...keepsFocus}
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
