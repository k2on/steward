import { Button, HStack, Host, Image, TextField, type TextFieldRef, useNativeState } from '@expo/ui/swift-ui'
import {
  autocorrectionDisabled,
  buttonStyle,
  contentShape,
  foregroundStyle,
  frame,
  glassEffect,
  labelStyle,
  padding,
  shapes,
  submitLabel,
} from '@expo/ui/swift-ui/modifiers'
import { useRef, useState } from 'react'
import { useTheme } from '../ui/theme'

/** Like in Apple Maps: one X empties it, the other ends the search. */
export function SearchField() {
  const { dark, faint } = useTheme()
  const input = useRef<TextFieldRef>(null)
  const value = useNativeState('')
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const clear = () => {
    value.value = ''
    setText('')
  }
  return (
    <Host
      colorScheme={dark ? 'dark' : 'light'}
      ignoreSafeArea="all"
      style={{ width: '100%', height: 44 }}
    >
      <HStack spacing={8}>
        <HStack
          spacing={8}
          modifiers={[
            padding({ horizontal: 14 }),
            frame({ height: 44 }),
            glassEffect({ glass: { variant: 'regular', interactive: true }, shape: 'capsule' }),
          ]}
        >
          <Image systemName="magnifyingglass" size={17} />
          <TextField
            ref={input}
            text={value}
            placeholder="Search"
            onTextChange={setText}
            onFocusChange={setFocused}
            modifiers={[submitLabel('search'), autocorrectionDisabled()]}
          />
          {text !== '' && (
            <Button
              label="Clear"
              systemImage="xmark.circle.fill"
              onPress={() => {
                clear()
                input.current?.focus()
              }}
              modifiers={[labelStyle('iconOnly'), buttonStyle('plain'), foregroundStyle(faint)]}
            />
          )}
        </HStack>
        {(focused || text !== '') && (
          <Button
            label="Cancel"
            systemImage="xmark"
            onPress={() => {
              clear()
              input.current?.blur()
            }}
            modifiers={[
              labelStyle('iconOnly'),
              frame({ width: 44, height: 44 }),
              contentShape(shapes.circle()),
              buttonStyle('plain'),
              glassEffect({ glass: { variant: 'regular', interactive: true }, shape: 'circle' }),
            ]}
          />
        )}
      </HStack>
    </Host>
  )
}
