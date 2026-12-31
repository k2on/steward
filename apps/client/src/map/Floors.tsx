import { memo, useMemo } from 'react'
import { type BufferGeometry, DoubleSide } from 'three'
import type { Theme } from '../ui/theme'
import type { Building, Floor, Wall } from './buildings'
import { boxOf, metres, type Outline, solidOf, surfaceOf } from './shapes'

type Colors = Theme['map']

type Props = {
  building: Building
  /** The floor to look into from above, on those below it: without one, it is all of the building. */
  floorId?: string
  colors: Colors
}

export const Floors = memo(function Floors({ building, floorId, colors }: Props) {
  const top = building.floors.find(f => f.id === floorId)
  return (
    <>
      {building.floors
        .filter(floor => !top || floor.elevation <= top.elevation)
        .map(floor => (
          <FloorInside
            key={floor.id}
            floor={floor}
            colors={colors}
          />
        ))}
      {!top && building.parts.map(part => <Part key={part.id} {...part} colors={colors} />)}
    </>
  )
})

/** The rooms and walls, open from above. */
function FloorInside({ floor, colors }: { floor: Floor; colors: Colors }) {
  return (
    <group position-y={metres(floor.elevation)} userData={{ floorId: floor.id }}>
      {floor.outlines.map(({ roomId, points }) => (
        <RoomFloor key={roomId} points={points} color={colors.room} />
      ))}
      {floor.walls.map(wall => (
        <WallBox key={wall.id} {...{ wall, floor, colors }} />
      ))}
    </group>
  )
}

function RoomFloor({ points, color }: { points: Outline; color: string }) {
  const surface = useMemo(() => surfaceOf(points), [points])
  return (
    <mesh geometry={surface}>
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

function WallBox({ wall, floor, colors }: { wall: Wall; floor: Floor; colors: Colors }) {
  const box = useMemo(() => boxOf(wall, floor), [wall, floor])
  return (
    <group userData={{ wallId: wall.id }}>
      <Solid geometry={box} colors={colors} />
    </group>
  )
}

type PartProps = Building['parts'][number] & { colors: Colors }

function Part({ id, elevation, height, base, top, colors }: PartProps) {
  const solid = useMemo(() => solidOf(base, top ?? base, height), [base, top, height])
  return (
    <group position-y={metres(elevation)} userData={{ partId: id }}>
      <Solid geometry={solid} colors={colors} />
    </group>
  )
}

function Solid({ geometry, colors }: { geometry: BufferGeometry; colors: Colors }) {
  return (
    <>
      <mesh geometry={geometry}>
        {/* Set back a little, for the edges to be drawn in front of it. */}
        <meshStandardMaterial
          color={colors.building}
          side={DoubleSide} // an outline may go either way around
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[geometry]} />
        <lineBasicMaterial color={colors.edge} />
      </lineSegments>
    </>
  )
}
