// Where the map is looked at from, and what fingers do to that.

export const FIELD_OF_VIEW = 40

export type View = {
  /** The point on the ground in the middle. */
  x: number
  z: number
  distance: number
  /** Radians around that point. */
  turn: number
  /** Radians from straight down. */
  tilt: number
}
export type Point = { x: number; y: number }

export const START: View = { x: 0, z: 0, distance: 70, turn: Math.PI / 5, tilt: Math.PI / 3.6 }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const REACH = 60 // how far from the building the middle may get

export const zoom = (view: View, factor: number): View => ({
  ...view,
  distance: clamp(view.distance / factor, 12, 150),
})

export const orbit = (view: View, turn: number, tilt: number): View => ({
  ...view,
  turn: view.turn + turn,
  tilt: clamp(view.tilt + tilt, 0.01, 1.35),
})

/** Moves the ground along with a finger, in a map `height` high. */
export function drag(view: View, dx: number, dy: number, height: number): View {
  const scale = (2 * view.distance * Math.tan((FIELD_OF_VIEW * Math.PI) / 360)) / height
  const right = -dx * scale
  // The further it is tilted, the more ground there is in each step up.
  const forward = (dy * scale) / Math.max(Math.cos(view.tilt), 0.3)
  const [sin, cos] = [Math.sin(view.turn), Math.cos(view.turn)]
  return {
    ...view,
    x: clamp(view.x + right * cos - forward * sin, -REACH, REACH),
    z: clamp(view.z - right * sin - forward * cos, -REACH, REACH),
  }
}

/** Two fingers: apart zooms, around turns, and both up or down tilts. */
export function pinch(view: View, from: [Point, Point], to: [Point, Point], height: number): View {
  const spread = ([a, b]: [Point, Point]) => Math.hypot(b.x - a.x, b.y - a.y) || 1
  const angle = ([a, b]: [Point, Point]) => Math.atan2(b.y - a.y, b.x - a.x)
  const middleY = ([a, b]: [Point, Point]) => (a.y + b.y) / 2
  const twist = angle(to) - angle(from)
  return orbit(
    zoom(view, spread(to) / spread(from)),
    Math.atan2(Math.sin(twist), Math.cos(twist)), // the short way around
    (-(middleY(to) - middleY(from)) / height) * 3,
  )
}
