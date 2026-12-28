import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import { useIsFocused } from 'expo-router'
import { type ReactNode, useState } from 'react'
import { Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native'
import { ScreenStack, ScreenStackItem } from 'react-native-screens'
import { detents, FIRST_DETENT, isWide, PANE_WIDTH } from './layout'
import { SearchField } from './SearchField'
import { Sheet } from './Sheet'
import { type Theme, useTheme } from '../ui/theme'
import { useInsets } from '../ui/useInsets'

type Props = {
  map: ReactNode
  /** Floats over the map, at the top right. */
  corner: ReactNode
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
export function MapWithPane({ map, corner }: Props) {
  const { width, height } = useWindowDimensions()
  const wide = isWide(width)
  const insets = useInsets()
  const focused = useIsFocused()
  const [typing, setTyping] = useState(false)
  const surface = surfaceIn(useTheme())

  const below = (
    <>
      {map}
      <View
        style={[styles.corner, { top: Math.max(insets.top + 8, 16), right: insets.right + 16 }]}
      >
        {corner}
      </View>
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
          {/* The system shows a sheet over everything, so also over the next page. */}
          {!wide && focused && (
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
                <SearchField />
              </View>
            </ScreenStackItem>
          )}
        </ScreenStack>
      ) : (
        <>
          {below}
          {!wide && (
            <Sheet surface={surface} full={typing}>
              <SearchField onTyping={setTyping} />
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
          <SearchField />
        </GlassView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  corner: { position: 'absolute' },
  sheet: { padding: 16, paddingTop: 18 },
  side: { position: 'absolute', width: PANE_WIDTH, borderRadius: 28, padding: 20, overflow: 'hidden' },
})
