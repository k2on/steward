import type { QueryResultType } from '@rocicorp/zero'
import { useQuery } from '@rocicorp/zero/react'
import { queries } from '@steward/zero'
import { useOrganization } from '../auth/organization'

export type Building = QueryResultType<typeof queries.buildings>[number]

/** The buildings of the organization that is open. */
export function useBuildings() {
  const { organization } = useOrganization()
  const [buildings] = useQuery(queries.buildings())
  return buildings.filter(b => b.organizationId === organization?.id)
}

export type Floor = Building['floors'][number]
export type Wall = Floor['walls'][number]

/** What is chosen of a building: nothing, a floor, a room on it, or a part of that room. */
export type Place = {
  /** Or the outside, which is like a floor without rooms. */
  floorId?: typeof OUTSIDE | (string & {})
  roomId?: string
  /** Of the room: what one walks on, or the id of a wall. Of the outside: the id of a thing. */
  part?: typeof SURFACE | (string & {})
}
export const SURFACE = 'surface'
export const OUTSIDE = 'outside'

/** Whether a place is another one, or lies in it. */
export const isIn = (place: Place, other: Place) =>
  (!other.floorId || other.floorId === place.floorId) &&
  (!other.roomId || other.roomId === place.roomId) &&
  (!other.part || other.part === place.part)
export const isSame = (a: Place, b: Place) => isIn(a, b) && isIn(b, a)

/** The rooms that are on a floor. */
export const roomsOn = (building: Building, floor: Floor) =>
  building.rooms.filter(room => floor.outlines.some(o => o.roomId === room.id))

/** The walls around a room, in the order in which one passes them: those along its outline. */
export function wallsOf(floor: Floor, roomId: string): Wall[] {
  const points = floor.outlines.find(o => o.roomId === roomId)?.points ?? []
  const along = points.flatMap(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length]!
    const length = Math.hypot(bx - ax, by - ay)
    const [ux, uy] = [(bx - ax) / length, (by - ay) / length]
    const ahead = (x: number, y: number) => (x - ax) * ux + (y - ay) * uy
    const beside = (x: number, y: number) => Math.abs((x - ax) * uy - (y - ay) * ux)
    const start = ({ x1, y1, x2, y2 }: Wall) => Math.min(ahead(x1, y1), ahead(x2, y2))
    return floor.walls
      .filter(wall => {
        const { x1, y1, x2, y2, thickness } = wall
        if (beside(x1, y1) > thickness || beside(x2, y2) > thickness) return false
        const end = Math.max(ahead(x1, y1), ahead(x2, y2))
        return Math.min(end, length) - Math.max(start(wall), 0) > thickness
      })
      .sort((a, b) => start(a) - start(b))
  })
  return [...new Set(along)]
}

export const lengthOf = ({ x1, y1, x2, y2 }: Wall) => Math.hypot(x2 - x1, y2 - y1)
export const showMetres = (mm: number) => `${(mm / 1000).toFixed(1)} m`

/** What a part of a room is called. */
export function partName(floor: Floor, { roomId, part }: Place) {
  if (part === SURFACE) return 'Floor'
  const index = roomId ? wallsOf(floor, roomId).findIndex(({ id }) => id === part) : -1
  return index < 0 ? undefined : `Wall ${index + 1}`
}

type Part = Building['parts'][number]
/** What is one thing on the outside, though it may be drawn as several parts: a roof, or a porch. */
export type Thing = { id: string; name: string; /** Its name without a number. */ kind: string; parts: Part[] }

/** Parts are of one thing if they have the same name and stand in, on or under each other. */
export function thingsOf({ parts }: Building): Thing[] {
  const things: Part[][] = []
  for (const part of parts.toSorted((a, b) => (a.id < b.id ? -1 : 1))) {
    const same = things.filter(thing => thing.some(other => other.name === part.name && overlaps(other, part)))
    for (const thing of same) things.splice(things.indexOf(thing), 1)
    things.push([...same.flat(), part])
  }
  const sorted = things
    .map(parts => ({ id: parts.map(({ id }) => id).sort()[0]!, name: parts[0]!.name, parts, at: extentOf(parts[0]!) }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.at.top - b.at.top || a.at.left - b.at.left)
  // Those with the same name are numbered.
  return sorted.map(({ id, name, parts }) => {
    const alike = sorted.filter(other => other.name === name)
    const number = alike.findIndex(other => other.id === id) + 1
    return { id, kind: name, name: alike.length > 1 ? `${name} ${number}` : name, parts }
  })
}

function extentOf({ base }: Part) {
  const [xs, ys] = [base.map(([x]) => x), base.map(([, y]) => y)]
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

function overlaps(one: Part, other: Part) {
  const [a, b] = [extentOf(one), extentOf(other)]
  return a.left <= b.right && b.left <= a.right && a.top <= b.bottom && b.top <= a.bottom
}
