import { useEffect, useRef, useState } from 'react'

/** Something a search is limited to, shown in the search field before the text. */
export type SearchToken = { id: string; title: string; onRemove: () => void }

/**
 * All that is known of a search field outside of it. How it draws tokens is its own business:
 * for the real ones of iOS (UISearchToken, which takes native code), change SearchField.ios.tsx.
 */
export type SearchFieldProps = {
  /** A new one takes the place of the text. */
  tokens: SearchToken[]
  onChangeText: (text: string) => void
  onTyping?: (typing: boolean) => void
}

/** The text of a search field, along with the `native` state that its input holds. */
export function useSearchText({ tokens, onChangeText }: SearchFieldProps, native: { value: string }) {
  const [text, setText] = useState('')
  const change = (text: string) => {
    setText(text)
    onChangeText(text)
  }
  const clear = () => {
    native.value = ''
    change('')
  }

  const latest = useRef(clear)
  latest.current = clear
  const newest = tokens.at(-1)?.id
  useEffect(() => {
    if (newest) latest.current()
  }, [newest])

  return { text, change, clear }
}
