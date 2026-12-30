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
  floorId?: string
  roomId?: string
  /** Of the room: what one walks on, or the id of a wall. */
  part?: typeof SURFACE | (string & {})
}
export const SURFACE = 'surface'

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
