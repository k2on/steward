import type { ItemPlace } from '@steward/zero'

// What can be done to each kind of item, and what is worth knowing of it besides the date, the
// cost, who did it and a note. The first of each is what one wants to know the last time of.
// The database takes any type and any details: something new is only added here.

export type Work = {
  type: string
  title: string
  details: { name: string; label: string }[]
}

const color = { name: 'color', label: 'Color' }
const brand = { name: 'brand', label: 'Brand' }

const painted: Work = { type: 'painted', title: 'Painted', details: [color, { name: 'finish', label: 'Finish' }, brand] }
const replaced: Work = {
  type: 'replaced',
  title: 'Replaced',
  details: [{ name: 'material', label: 'Material' }, color, brand],
}
const repaired: Work = { type: 'repaired', title: 'Repaired', details: [] }
const cleaned: Work = { type: 'cleaned', title: 'Cleaned', details: [] }
const other: Work = { type: 'other', title: 'Other', details: [] }

export const work = {
  wall: [
    painted,
    repaired,
    cleaned,
    other,
  ],
  surface: [
    replaced,
    cleaned,
    repaired,
    other,
  ],
  outside: [replaced, { type: 'serviced', title: 'Serviced', details: [] }, repaired, painted, cleaned, other],
} satisfies Record<string, [Work, ...Work[]]>

export const workOn = (place: ItemPlace): [Work, ...Work[]] =>
  'partId' in place ? work.outside : place.wallId ? work.wall : work.surface
