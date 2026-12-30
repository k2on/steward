import type { Building } from './buildings'

// Where the map is looked at from, and what fingers do to that. In metres.
// It never turns: up is always the top of the building's plan.

export const FIELD_OF_VIEW = 40

export type View = {
  /** The point on the ground in the middle. */
  x: number
  z: number
  distance: number
  /** Radians from straight down. */
  tilt: number
}
export type Point = { x: number; y: number }

/** Almost: from right above, there would be no telling which way is up. */
const STRAIGHT_DOWN = 0.001

export const START: View = { x: 0, z: 0, distance: 70, tilt: STRAIGHT_DOWN }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const [NEAREST, FURTHEST] = [12, 800]
const REACH = 200 // how far from the middle of the building one may get

/** What of the map is under something else, in points. */
export type Covered = { left: number; bottom: number }

/** All of a building, in the middle of what is seen of a map this large. */
export function viewOf(building: Building, size: { width: number; height: number }, { left, bottom }: Covered): View {
  const corners = building.floors.flatMap(f => f.walls.flatMap(w => [[w.x1, w.y1], [w.x2, w.y2]] as const))
  const radius = Math.max(5, ...corners.map(([x, y]) => Math.hypot(x, y) / 1000))
  const room = Math.max(100, Math.min(size.width - left, size.height - bottom))
  const distance = (radius * size.height) / room / Math.tan((FIELD_OF_VIEW * Math.PI) / 360)
  const view = { ...START, distance: clamp(distance, NEAREST, FURTHEST) }
  return drag(view, left / 2, -bottom / 2, size.height)
}

export const zoom = (view: View, factor: number): View => ({
  ...view,
  distance: clamp(view.distance / factor, NEAREST, FURTHEST),
})

export const tilt = (view: View, by: number): View => ({
  ...view,
  tilt: clamp(view.tilt + by, STRAIGHT_DOWN, 1.35),
})

/** Moves the ground along with a finger, in a map `height` high. */
export function drag(view: View, dx: number, dy: number, height: number): View {
  const scale = (2 * view.distance * Math.tan((FIELD_OF_VIEW * Math.PI) / 360)) / height
  // The further it is tilted, the more ground there is in each step up.
  const forward = (dy * scale) / Math.max(Math.cos(view.tilt), 0.3)
  return {
    ...view,
    x: clamp(view.x - dx * scale, -REACH, REACH),
    z: clamp(view.z - forward, -REACH, REACH),
  }
}

/** Two fingers: apart zooms, and both up or down tilts. */
export function pinch(view: View, from: [Point, Point], to: [Point, Point], height: number): View {
  const spread = ([a, b]: [Point, Point]) => Math.hypot(b.x - a.x, b.y - a.y) || 1
  const middleY = ([a, b]: [Point, Point]) => (a.y + b.y) / 2
  return tilt(zoom(view, spread(to) / spread(from)), (-(middleY(to) - middleY(from)) / height) * 3)
}
