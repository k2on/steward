import {
  Button,
  HStack,
  Host,
  Image,
  Text,
  TextField,
  type TextFieldRef,
  useNativeState,
} from '@expo/ui/swift-ui'
import {
  accessibilityLabel,
  autocorrectionDisabled,
  background,
  buttonStyle,
  contentShape,
  font,
  foregroundStyle,
  frame,
  glassEffect,
  labelStyle,
  layoutPriority,
  lineLimit,
  padding,
  shapes,
  submitLabel,
} from '@expo/ui/swift-ui/modifiers'
import { useRef, useState } from 'react'
import { useTheme } from '../ui/theme'
import { type SearchFieldProps, type SearchToken, useSearchText } from './search'

/** Like in Apple Maps: one X empties it, the other ends the search. */
export function SearchField(props: SearchFieldProps) {
  const { dark, faint } = useTheme()
  const input = useRef<TextFieldRef>(null)
  const value = useNativeState(props.text)
  const { text, change, clear } = useSearchText(props, value)
  const [focused, setFocused] = useState(false)
  return (
    <Host
      colorScheme={dark ? 'dark' : 'light'}
      ignoreSafeArea="all"
      matchContents={{ vertical: true }}
      style={{ width: '100%' }}
    >
      <HStack spacing={8}>
        <HStack
          spacing={8}
          modifiers={[
            padding({ horizontal: 14, vertical: 11 }),
            frame({ minHeight: 44 }),
            glassEffect({
              glass: { variant: 'regular', interactive: true },
              shape: 'roundedRectangle',
              cornerRadius: 22,
            }),
          ]}
        >
          <Image systemName="magnifyingglass" size={17} />
          {props.tokens.map(token => (
            <Token key={token.id} {...token} />
          ))}
          <TextField
            ref={input}
            text={value}
            placeholder="Search"
            axis="vertical"
            onTextChange={change}
            onFocusChange={setFocused}
            modifiers={[lineLimit(8), submitLabel('search'), autocorrectionDisabled()]}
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

/** Looks like a token of iOS's own search field. */
function Token({ title, onRemove }: SearchToken) {
  const { link, onLink } = useTheme()
  return (
    <Button
      onPress={onRemove}
      modifiers={[buttonStyle('plain'), layoutPriority(1), accessibilityLabel(`Remove ${title}`)]}
    >
      <HStack
        spacing={5}
        modifiers={[
          padding({ horizontal: 10, vertical: 5 }),
          foregroundStyle(onLink),
          background(link, shapes.capsule()),
          contentShape(shapes.capsule()),
        ]}
      >
        <Text modifiers={[font({ size: 15, weight: 'medium' }), lineLimit(1)]}>{title}</Text>
        <Image systemName="xmark" size={10} />
      </HStack>
    </Button>
  )
}
