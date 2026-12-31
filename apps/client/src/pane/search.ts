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
  /** What it starts with, for when it was gone for a while. */
  text: string
  onChangeText: (text: string) => void
  /** On enter: the field has as many lines as it needs, but no line breaks. */
  onSubmit: (text: string) => void
  onTyping?: (typing: boolean) => void
}

/** The text of a search field, along with the `native` state that its input holds. */
export function useSearchText({ tokens, text: first, onChangeText, onSubmit }: SearchFieldProps, native: { value: string }) {
  const [text, setText] = useState(first)
  const change = (typed: string) => {
    const entered = typed.includes('\n')
    const next = entered ? typed.replace(/\s*\n\s*/g, ' ').trim() : typed
    if (next !== typed) native.value = next
    if (next !== text) {
      setText(next)
      onChangeText(next)
    }
    if (entered && next) onSubmit(next)
  }
  const clear = () => {
    native.value = ''
    change('')
  }

  const latest = useRef(clear)
  latest.current = clear
  const newest = tokens.at(-1)?.id
  const before = useRef(newest)
  useEffect(() => {
    if (newest && newest !== before.current) latest.current()
    before.current = newest
  }, [newest])

  return { text, change, clear }
}
