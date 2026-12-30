import { BoxGeometry, BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three'
import type { Building, Floor, Wall } from './buildings'

export type Outline = Building['parts'][number]['base']

export const metres = (mm: number) => mm / 1000

const at = ([x, y]: Outline[number], up: number) => [metres(x), metres(up), metres(y)]

/** An outline, filled. */
const fill = (outline: Outline, up: number) =>
  ShapeUtils.triangulateShape(outline.map(([x, y]) => new Vector2(x, y)), [])
    .flatMap(([a, b, c]) => [a!, c!, b!]) // to be seen from above
    .map(i => at(outline[i]!, up))

function geometry(points: number[][]) {
  const all = new BufferGeometry()
  all.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  all.computeVertexNormals()
  return all
}

/** From one outline up to another: its sides, and what closes it above. */
export function solidOf(base: Outline, top: Outline, height: number) {
  const sides = base.flatMap((a, i) => {
    const j = (i + 1) % base.length
    const [b, c, d] = [base[j]!, top[j]!, top[i]!]
    return [at(a, 0), at(b, 0), at(c, height), at(a, 0), at(c, height), at(d, height)]
  })
  return geometry([...sides, ...fill(top, height)])
}

/** What one walks on in a room, just above the ground. */
export const surfaceOf = (outline: Outline) => geometry(fill(outline, 50))

/** A wall of a floor, where it stands. */
export function boxOf({ x1, y1, x2, y2, thickness, ...wall }: Wall, floor: Floor) {
  const length = Math.hypot(x2 - x1, y2 - y1) + thickness // for the corners to be filled
  const height = metres(wall.height ?? floor.height)
  return new BoxGeometry(metres(length), height, metres(thickness))
    .rotateY(-Math.atan2(y2 - y1, x2 - x1))
    .translate(metres(x1 + x2) / 2, height / 2, metres(y1 + y2) / 2)
}
