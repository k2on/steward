import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Keyboard, PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native'
import { FIRST_DETENT, detents } from './layout'
import { SheetContext } from './PaneScroll'
import { useTheme } from '../ui/theme'
import { useInsets } from '../ui/useInsets'

/** More sheet below the screen, for when it is pulled too far up. */
const SPARE = 120

type Props = {
  surface?: ViewStyle
  /** Whether it goes to its tallest, as the sheets of iOS do for the keyboard. */
  full: boolean
  /** When this becomes something else, there is something to see: it comes up from its lowest. */
  subject?: string
  children: ReactNode
}

/**
 * Behaves like the sheets of iOS, for Android and web. (Android has a sheet too, but
 * react-native-screens always lets that one be swiped away.)
 */
export function Sheet(props: Props) {
  const [height, setHeight] = useState(0)
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      onLayout={e => setHeight(e.nativeEvent.layout.height)}
    >
      {height > 0 && <Panel height={height} {...props} />}
    </View>
  )
}

function Panel({ height, surface, full, subject, children }: Props & { height: number }) {
  const { top, bottom } = useInsets()
  const { border } = useTheme()
  const [detent, setDetent] = useState(FIRST_DETENT)
  const tallest = height - Math.max(top, 16)
  const room = tallest - bottom
  /** For each detent, how far the sheet is pushed down from its tallest. */
  const stops = detents(room).map(share => tallest - (share * room + bottom))
  const rest = full ? 0 : stops[detent]!

  const down = useRef(new Animated.Value(rest)).current
  const settle = (to: number) =>
    Animated.spring(down, {
      toValue: to,
      stiffness: 300,
      damping: 32,
      mass: 1,
      useNativeDriver: Platform.OS !== 'web',
    }).start()
  useEffect(() => {
    if (subject) setDetent(detent => Math.max(detent, FIRST_DETENT))
  }, [subject])

  const atTop = useRef(true)
  const latest = useRef({ stops, rest, settle })
  latest.current = { stops, rest, settle }
  useEffect(() => latest.current.settle(rest), [rest])

  const pan = useMemo(() => {
    const release = (dy: number, vy: number) => {
      const { stops, rest, settle } = latest.current
      const goal = rest + dy + vy * 150 // where it would come to a halt
      const distance = (i: number) => Math.abs(stops[i]! - goal)
      const nearest = stops.reduce((best, _, i) => (distance(i) < distance(best) ? i : best), 0)
      Keyboard.dismiss()
      setDetent(nearest)
      settle(stops[nearest]!)
    }
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => {
        const scrolls = latest.current.rest === 0 && (dy < 0 || !atTop.current)
        return !scrolls && Math.abs(dy) > 4 && Math.abs(dy) > Math.abs(dx)
      },
      onPanResponderMove: (_, { dy }) => {
        const to = latest.current.rest + dy
        const lowest = Math.max(...latest.current.stops)
        // Past either end it only gives a little.
        const within = Math.min(lowest, Math.max(0, to))
        down.setValue(within + (to - within) / 5)
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, { dy, vy }) => release(dy, vy),
      onPanResponderTerminate: (_, { dy }) => release(dy, 0),
    })
  }, [down])

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[styles.panel, surface, { height: tallest + SPARE, paddingBottom: SPARE + bottom, transform: [{ translateY: down }] }]}
    >
      <View style={[styles.grabber, { backgroundColor: border }]} />
      <SheetContext value={{ tallest: rest === 0, atTop }}>{children}</SheetContext>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -SPARE,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    userSelect: 'none', // on web, selecting would end the drag
  },
  grabber: { position: 'absolute', top: 6, alignSelf: 'center', width: 36, height: 5, borderRadius: 3 },
})
