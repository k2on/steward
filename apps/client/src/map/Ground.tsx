import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute } from 'three'

const CELL = 10 // metres
const CELLS = 80

/** A grid on the ground, under everything else. */
export function Ground({ color }: { color: string }) {
  const grid = useMemo(() => {
    // Not three's own: lines from end to end can vanish when seen from close by.
    const points: number[] = []
    const at = (i: number) => (i - CELLS / 2) * CELL
    for (let i = 0; i <= CELLS; i++)
      for (let j = 0; j < CELLS; j++)
        points.push(at(i), 0, at(j), at(i), 0, at(j + 1), at(j), 0, at(i), at(j + 1), 0, at(i))
    return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3))
  }, [])
  return (
    <lineSegments geometry={grid} renderOrder={-1}>
      <lineBasicMaterial color={color} depthWrite={false} />
    </lineSegments>
  )
}
