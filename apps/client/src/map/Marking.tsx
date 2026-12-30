import { useMemo } from 'react'
import { type BufferGeometry, DoubleSide } from 'three'
import type { Theme } from '../ui/theme'
import { type Building, type Floor, type Place, SURFACE, wallsOf } from './buildings'
import { boxOf, metres, solidOf, surfaceOf } from './shapes'

type Props = {
  building: Building
  place: Place
  /** How much of it there is, up to 1. */
  strength?: number
  colors: Theme['map']
}

/**
 * Marks a place, each kind in its own way: a room as the space that it is, which one sees
 * through, a floor as all of its rooms, and a part of a room as just that, filled.
 */
export function Marking({ building, place: { floorId, roomId, part }, strength = 1, colors }: Props) {
  const floor = building.floors.find(f => f.id === floorId)
  const shapes = useMemo(() => (floor ? shapesOf(floor, roomId, part) : []), [floor, roomId, part])
  if (!floor) return null
  const opacity = (part ? 0.9 : 0.4) * strength
  return (
    <group position-y={metres(floor.elevation)}>
      {shapes.map(shape => (
        <Shape key={shape.uuid} {...{ shape, opacity }} outlined={!part} color={colors.chosen} />
      ))}
    </group>
  )
}

function shapesOf(floor: Floor, roomId?: string, part?: string): BufferGeometry[] {
  if (part && part !== SURFACE) return floor.walls.filter(w => w.id === part).map(w => boxOf(w, floor))
  const outlines = floor.outlines.filter(o => !roomId || o.roomId === roomId)
  if (part) return outlines.map(o => surfaceOf(o.points))
  return outlines.map(({ roomId, points }) => {
    const heights = wallsOf(floor, roomId).map(w => w.height ?? floor.height)
    return solidOf(points, points, Math.max(floor.height, ...heights))
  })
}

type ShapeProps = { shape: BufferGeometry; color: string; opacity: number; outlined: boolean }

/** Drawn over everything else, or a roof would hide it. */
function Shape({ shape, color, opacity, outlined }: ShapeProps) {
  const over = { transparent: true, depthTest: false, depthWrite: false }
  return (
    <>
      <mesh geometry={shape} renderOrder={1} raycast={() => null}>
        <meshBasicMaterial {...{ color, opacity, ...over }} side={DoubleSide} />
      </mesh>
      {outlined && (
        <lineSegments renderOrder={2} raycast={() => null}>
          <edgesGeometry args={[shape]} />
          <lineBasicMaterial color={color} {...over} />
        </lineSegments>
      )}
    </>
  )
}
