import { createContext, type ReactNode, type RefObject, useContext, useEffect, useRef } from 'react'
import { Platform, ScrollView } from 'react-native'

/** What our own sheet (Sheet.tsx) and what scrolls in it know of each other. */
export const SheetContext = createContext<{
  /** Until it is at its tallest, dragging moves the sheet instead. */
  tallest: boolean
  /** Whether what scrolls is at its top: dragging down then moves the sheet again. */
  atTop: RefObject<boolean>
} | null>(null)

/** The part of the pane that scrolls. */
export function PaneScroll({ children }: { children: ReactNode }) {
  const own = useRef(true)
  const { tallest, atTop } = useContext(SheetContext) ?? { tallest: true, atTop: own }
  useEffect(() => {
    atTop.current = true
  }, [atTop])
  return (
    <ScrollView
      scrollEnabled={tallest}
      onScroll={e => {
        atTop.current = e.nativeEvent.contentOffset.y <= 0
      }}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      // Glass and rounded corners go on below: there is nothing to cut off there.
      contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? 40 : 16 }}
      style={{ flex: 1 }}
    >
      {children}
    </ScrollView>
  )
}
