import { Canvas, type RootState } from '@react-three/fiber'
import { useCallback, useMemo, useRef } from 'react'
import { StyleSheet, View as Area } from 'react-native'
import { BoxGeometry } from 'three'
import { useTheme } from '../ui/theme'
import { Gestures } from './Gestures'
import { FIELD_OF_VIEW, START, type View } from './view'

/** The building in 3D, to be moved around like a map. */
export function BuildingMap() {
  const colors = useTheme().map
  const box = useMemo(() => new BoxGeometry(12, 5, 12), []) // until there is a real one
  const view = useRef(START)
  const state = useRef<RootState>(undefined)
  const move = useCallback((change: (view: View) => View) => {
    view.current = change(view.current)
    if (state.current) show(state.current, view.current)
  }, [])

  return (
    <Area style={StyleSheet.absoluteFill}>
      <Canvas
        flat // colours as given
        frameloop="demand" // draws only when something moves
        camera={{ fov: FIELD_OF_VIEW, near: 1, far: 500 }}
        onCreated={created => {
          state.current = created
          show(created, view.current)
        }}
      >
        <color attach="background" args={[colors.ground]} />
        <fog attach="fog" args={[colors.ground, 90, 260]} />
        <hemisphereLight args={['#ffffff', colors.shade, 2.2]} />
        <directionalLight position={[20, 30, 8]} intensity={1.2} />
        <gridHelper args={[200, 40, colors.axis, colors.grid]} />
        <group position-y={2.5}>
          <mesh geometry={box}>
            {/* Set back a little, for the edges to be drawn in front of it. */}
            <meshStandardMaterial color={colors.building} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
          </mesh>
          <lineSegments>
            <edgesGeometry args={[box]} />
            <lineBasicMaterial color={colors.edge} />
          </lineSegments>
        </group>
      </Canvas>
      <Gestures move={move} />
    </Area>
  )
}

function show({ camera, invalidate }: RootState, { x, z, distance, turn, tilt }: View) {
  const flat = distance * Math.sin(tilt)
  camera.position.set(x + flat * Math.sin(turn), distance * Math.cos(tilt), z + flat * Math.cos(turn))
  camera.lookAt(x, 0, z)
  invalidate()
}
