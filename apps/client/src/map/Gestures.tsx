import { type ComponentRef, useEffect, useRef } from 'react'
import { type GestureResponderEvent, Platform, StyleSheet, View as Area, type ViewStyle } from 'react-native'
import { drag, pinch, type Point, tilt, type View, zoom } from './view'

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) > 8

type Move = (change: (view: View) => View) => void

type Props = {
  move: Move
  onTap: (point: Point) => void
  /** Where the mouse is, if there is one and it is over the map. */
  onHover: (point?: Point) => void
}

/** Lies over the map and turns touches, or a mouse, into changes of its view. */
export function Gestures({ move, onTap, onHover }: Props) {
  const hover = useRef(onHover)
  hover.current = onHover
  const area = useRef<ComponentRef<typeof Area>>(null)
  const fingers = useRef<Point[]>([])
  const height = useRef(1)
  /** Where a finger went down, for as long as it may still be a tap. */
  const tap = useRef<Point & { at: number }>(undefined)

  useEffect(() => {
    // On web a ref to a View is its element.
    if (Platform.OS === 'web') return listenToMouse(area.current as unknown as HTMLElement, move, point => hover.current(point))
  }, [move])

  const touch = ({ nativeEvent: { touches } }: GestureResponderEvent) => {
    const from = fingers.current
    const to = touches.map(({ pageX: x, pageY: y }) => ({ x, y }))
    fingers.current = to
    const [first] = to
    if (to.length > 1 || (first && tap.current && far(first, tap.current))) tap.current = undefined
    // A finger was added or lifted: go on from where they are now.
    if (from.length !== to.length) return
    const [a, b] = from
    const [c, d] = to
    if (a && b && c && d) move(view => pinch(view, [a, b], [c, d], height.current))
    else if (a && c) move(view => drag(view, c.x - a.x, c.y - a.y, height.current))
  }
  const lift = () => {
    fingers.current = []
    if (tap.current && Date.now() - tap.current.at < 500) onTap(tap.current)
    tap.current = undefined
  }

  return (
    <Area
      ref={area}
      style={[StyleSheet.absoluteFill, Platform.OS === 'web' && browser]}
      onLayout={e => {
        height.current = e.nativeEvent.layout.height || 1
      }}
      onStartShouldSetResponder={() => true}
      onResponderGrant={e => {
        const { pageX: x, pageY: y } = e.nativeEvent // the map fills the screen
        tap.current = { x, y, at: Date.now() }
        touch(e)
      }}
      onResponderStart={touch}
      onResponderMove={touch}
      onResponderEnd={touch}
      onResponderRelease={lift}
      onResponderTerminate={() => {
        tap.current = undefined
        lift()
      }}
    />
  )
}

/** Keeps the browser from scrolling, zooming or selecting instead. */
const browser = { touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle

/** What a mouse has and fingers don't: the wheel zooms, the right button (or ctrl) tilts. */
function listenToMouse(element: HTMLElement, move: Move, onHover: Props['onHover']) {
  const stop = new AbortController()
  const { signal } = stop
  const tilts = (e: PointerEvent) => e.buttons === 2 || (e.buttons === 1 && e.ctrlKey)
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
      if (tilts(e)) element.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  element.addEventListener(
    'pointermove',
    e => {
      if (e.pointerType === 'mouse' && !e.buttons) onHover({ x: e.clientX, y: e.clientY })
      if (tilts(e)) move(view => tilt(view, -e.movementY * 0.005))
    },
    { signal },
  )
  element.addEventListener('pointerleave', () => onHover(), { signal })
  element.addEventListener('contextmenu', e => e.preventDefault(), { signal })
  return () => stop.abort()
}
