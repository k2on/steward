import type { RootState } from '@react-three/fiber'
import { type Object3D, Raycaster, Vector2 } from 'three'
import { type Building, type Place, SURFACE, wallsOf } from './buildings'
import type { Point } from './view'

/**
 * The room that is seen at a point on the screen, or the one right under the roof there. Of the
 * room that is chosen already, it is the part.
 */
export function placeAt(
  building: Building,
  chosen: Place,
  { camera, scene, size }: RootState,
  { x, y }: Point,
): Place | undefined {
  const ray = new Raycaster()
  ray.setFromCamera(new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera)
  const hit = ray.intersectObjects(scene.children).find(({ object }) => 'isMesh' in object)
  if (!hit) return undefined
  const floorId = tagOf(hit.object, 'floorId') // a roof is on none
  const wallId = tagOf(hit.object, 'wallId')

  if (wallId && floorId === chosen.floorId && chosen.roomId) {
    const floor = building.floors.find(f => f.id === floorId)!
    if (wallsOf(floor, chosen.roomId).some(w => w.id === wallId)) return { ...chosen, part: wallId }
  }
  const [mx, my] = [hit.point.x * 1000, hit.point.z * 1000]
  for (const floor of building.floors.toReversed()) {
    if (floorId && floor.id !== floorId) continue
    const { roomId } =
      floor.outlines.find(({ points }) => isInside(points, mx, my)) ??
      // The outer side of a wall is in no room.
      floor.outlines.find(o => wallId && wallsOf(floor, o.roomId).some(w => w.id === wallId)) ??
      {}
    if (!roomId) continue
    const again = floor.id === chosen.floorId && roomId === chosen.roomId
    return { floorId: floor.id, roomId, part: again && !wallId ? SURFACE : undefined }
  }
}

/** What something drawn, or what it is in, is tagged with. */
function tagOf(object: Object3D | null, tag: 'floorId' | 'wallId'): string | undefined {
  return object ? (object.userData[tag] ?? tagOf(object.parent, tag)) : undefined
}

/** Whether a line from the point to the right crosses the outline an odd number of times. */
const isInside = (outline: readonly (readonly [number, number])[], x: number, y: number) =>
  outline.reduce((inside, [ax, ay], i) => {
    const [bx, by] = outline.at(i - 1)!
    const crosses = ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)
    return crosses ? !inside : inside
  }, false)
