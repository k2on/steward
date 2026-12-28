import { type ComponentRef, useEffect, useRef } from 'react'
import { type GestureResponderEvent, Platform, StyleSheet, View as Area, type ViewStyle } from 'react-native'
import { drag, orbit, pinch, type Point, type View, zoom } from './view'

type Move = (change: (view: View) => View) => void

/** Lies over the map and turns touches, or a mouse, into changes of its view. */
export function Gestures({ move }: { move: Move }) {
  const area = useRef<ComponentRef<typeof Area>>(null)
  const fingers = useRef<Point[]>([])
  const height = useRef(1)

  useEffect(() => {
    // On web a ref to a View is its element.
    if (Platform.OS === 'web') return listenToMouse(area.current as unknown as HTMLElement, move)
  }, [move])

  const touch = ({ nativeEvent: { touches } }: GestureResponderEvent) => {
    const from = fingers.current
    const to = touches.map(({ pageX: x, pageY: y }) => ({ x, y }))
    fingers.current = to
    // A finger was added or lifted: go on from where they are now.
    if (from.length !== to.length) return
    const [a, b] = from
    const [c, d] = to
    if (a && b && c && d) move(view => pinch(view, [a, b], [c, d], height.current))
    else if (a && c) move(view => drag(view, c.x - a.x, c.y - a.y, height.current))
  }
  const lift = () => {
    fingers.current = []
  }

  return (
    <Area
      ref={area}
      style={[StyleSheet.absoluteFill, Platform.OS === 'web' && browser]}
      onLayout={e => {
        height.current = e.nativeEvent.layout.height || 1
      }}
      onStartShouldSetResponder={() => true}
      onResponderGrant={touch}
      onResponderStart={touch}
      onResponderMove={touch}
      onResponderEnd={touch}
      onResponderRelease={lift}
      onResponderTerminate={lift}
    />
  )
}

/** Keeps the browser from scrolling, zooming or selecting instead. */
const browser = { touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle

/** What a mouse has and fingers don't: the wheel zooms, the right button (or ctrl) turns and tilts. */
function listenToMouse(element: HTMLElement, move: Move) {
  const stop = new AbortController()
  const { signal } = stop
  const turns = (e: PointerEvent) => e.buttons === 2 || (e.buttons === 1 && e.ctrlKey)
  element.addEventListener(
    'wheel',
    e => {
      e.preventDefault() // a pinch on a trackpad would zoom the page
      move(view => zoom(view, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))))
    },
    { signal, passive: false },
  )
  element.addEventListener(
    'pointerdown',
    e => {
      if (turns(e)) element.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  element.addEventListener(
    'pointermove',
    e => {
      if (turns(e)) move(view => orbit(view, -e.movementX * 0.005, -e.movementY * 0.005))
    },
    { signal },
  )
  element.addEventListener('contextmenu', e => e.preventDefault(), { signal })
  return () => stop.abort()
}
