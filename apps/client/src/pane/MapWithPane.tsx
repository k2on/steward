import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import { type ReactNode, useState } from 'react'
import { Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native'
import { ScreenStack, ScreenStackItem } from 'react-native-screens'
import { detents, FIRST_DETENT, isWide, PANE_WIDTH } from './layout'
import { PaneScroll } from './PaneScroll'
import type { SearchToken } from './search'
import { SearchField } from './SearchField'
import { Sheet } from './Sheet'
import { type Theme, useTheme } from '../ui/theme'
import { useInsets } from '../ui/useInsets'

type Props = {
  map: ReactNode
  /** Float over the map, at the top left (beside the pane) and right. */
  left: ReactNode
  right: ReactNode
  /** What the search is limited to. */
  tokens: SearchToken[]
  /** What is typed, and on enter. */
  search: string
  onSearch: (text: string) => void
  onSubmit: (text: string) => void
  /** In the pane, under the search. */
  children: ReactNode
  /** In the pane instead of the search and what is under it; `subject` is what it is about. */
  page?: ReactNode
  subject?: string
}

const hidden = { hidden: true }

/** What the pane is made of: Liquid Glass where the system has it, or else the nearest thing. */
const surfaceIn = (theme: Theme): ViewStyle | undefined =>
  isLiquidGlassAvailable()
    ? undefined
    : Platform.OS === 'web'
      ? ({
          backgroundColor: theme.paneOnBlur,
          backdropFilter: 'blur(24px) saturate(180%)',
          boxShadow: '0 4px 24px rgba(0, 0, 0, 0.18)',
        } as ViewStyle)
      : { backgroundColor: theme.pane, elevation: 8 }

/** A map filling the screen; over it a pane: a sheet, or on the left if there is room. */
export function MapWithPane({ map, left, right, tokens, search, onSearch, onSubmit, children, page, subject }: Props) {
  const { width, height } = useWindowDimensions()
  const wide = isWide(width)
  const insets = useInsets()
  const [typing, setTyping] = useState(false)
  const surface = surfaceIn(useTheme())

  const top = Math.max(insets.top + 8, 16)
  const below = (
    <>
      {map}
      <View style={[styles.corner, { top, left: insets.left + 16 + (wide ? PANE_WIDTH + 16 : 0) }]}>
        {left}
      </View>
      <View style={[styles.corner, { top, right: insets.right + 16 }]}>{right}</View>
    </>
  )
  const content = (onTyping?: (typing: boolean) => void) =>
    page ?? (
      <>
        <SearchField text={search} onChangeText={onSearch} {...{ tokens, onSubmit, onTyping }} />
        <PaneScroll>{children}</PaneScroll>
      </>
    )
  return (
    <View style={styles.screen}>
      {Platform.OS === 'ios' ? (
        <ScreenStack style={{ flex: 1 }}>
          <ScreenStackItem
            screenId="map"
            activityState={2}
            headerConfig={hidden}
            style={StyleSheet.absoluteFill}
          >
            {below}
          </ScreenStackItem>
          {!wide && (
            <ScreenStackItem
              screenId="pane"
              activityState={2}
              headerConfig={hidden}
              style={StyleSheet.absoluteFill}
              stackPresentation="formSheet"
              sheetAllowedDetents={detents(height - insets.top - insets.bottom)}
              sheetInitialDetentIndex={FIRST_DETENT}
              sheetGrabberVisible
              sheetLargestUndimmedDetentIndex="last" // the map stays usable
              sheetCornerRadius={surface && 28}
              gestureEnabled={false} // can't be swiped away
              contentStyle={surface && { backgroundColor: surface.backgroundColor }}
            >
              <View style={styles.sheet}>
                {content()}
              </View>
            </ScreenStackItem>
          )}
        </ScreenStack>
      ) : (
        <>
          {below}
          {!wide && (
            <Sheet surface={surface} full={typing} subject={subject}>
              {content(setTyping)}
            </Sheet>
          )}
        </>
      )}
      {wide && (
        <GlassView
          style={[
            styles.side,
            surface,
            { left: insets.left + 16, top: insets.top + 16, bottom: insets.bottom + 16 },
          ]}
        >
          {content()}
        </GlassView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  corner: { position: 'absolute' },
  sheet: { flex: 1, padding: 16, paddingTop: 18, paddingBottom: 0 },
  side: { position: 'absolute', width: PANE_WIDTH, borderRadius: 28, padding: 20, overflow: 'hidden' },
})
