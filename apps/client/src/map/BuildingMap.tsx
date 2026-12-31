import { Canvas, type RootState } from '@react-three/fiber'
import { useCallback, useEffect, useRef } from 'react'
import { StyleSheet, View as Area } from 'react-native'
import { useTheme } from '../ui/theme'
import { type Building, isSame, type Place } from './buildings'
import { Floors } from './Floors'
import { Gestures } from './Gestures'
import { Ground } from './Ground'
import { Marking } from './Marking'
import { placeAt } from './placeAt'
import { type Covered, FIELD_OF_VIEW, type Point, START, type View, viewOf } from './view'

type Props = {
  building?: Building
  place: Place
  /** What is pointed at, here or in a list. */
  hovered?: Place
  /** What was searched for. */
  found?: { place: Place; overdue: boolean }[]
  onChoose: (place: Place) => void
  onHover: (place?: Place) => void
  covered: Covered
}

/** A building in 3D, to be moved around like a map. */
export function BuildingMap({ building, place, hovered, found = [], onChoose, onHover, covered }: Props) {
  const colors = useTheme().map
  const view = useRef(START)
  const state = useRef<RootState>(undefined)
  const move = useCallback((change: (view: View) => View) => {
    view.current = change(view.current)
    if (state.current) show(state.current, view.current)
  }, [])

  const at = (point: Point) =>
    building && state.current && placeAt(building, place, state.current, point)

  const shown = useRef<string>(undefined)
  /** Once for each building, when there is something to show it on. */
  const showAll = () => {
    if (!building || !state.current || shown.current === building.id) return
    shown.current = building.id
    const { size } = state.current
    move(() => viewOf(building, size, covered))
  }
  useEffect(showAll)

  return (
    <Area style={StyleSheet.absoluteFill}>
      <Canvas
        flat // colours as given
        frameloop="demand" // draws only when something moves
        camera={{ fov: FIELD_OF_VIEW, near: 1, far: 2000 }}
        onCreated={created => {
          state.current = created
          show(created, view.current)
          showAll()
        }}
      >
        <color attach="background" args={[colors.ground]} />
        <fog attach="fog" args={[colors.ground, 600, 1500]} />
        <hemisphereLight args={['#ffffff', colors.shade, 2.2]} />
        <directionalLight position={[20, 30, 8]} intensity={1.2} />
        <Ground color={colors.grid} />
        {building && (
          <>
            <Floors building={building} floorId={place.floorId} colors={colors} />
            {found.map(({ place, overdue }) => (
              <Marking
                key={Object.values(place).join()}
                {...{ building, place }}
                color={overdue ? colors.overdue : colors.chosen}
                strength={hovered?.part ? 0.5 : 1}
              />
            ))}
            {(place.roomId || place.part) && (
              // Out of the way of what is pointed at in the room.
              <Marking {...{ building, place }} color={colors.chosen} strength={hovered?.part ? 0.2 : 1} />
            )}
            {hovered && !isSame(hovered, place) && (
              <Marking building={building} color={colors.chosen} place={hovered} strength={0.6} />
            )}
          </>
        )}
      </Canvas>
      <Gestures
        move={move}
        onTap={point => {
          const tapped = at(point)
          if (tapped) onChoose(tapped)
        }}
        onHover={point => onHover(point && at(point))}
      />
    </Area>
  )
}

function show({ camera, invalidate }: RootState, { x, z, distance, tilt }: View) {
  camera.position.set(x, distance * Math.cos(tilt), z + distance * Math.sin(tilt))
  camera.lookAt(x, 0, z)
  invalidate()
}
