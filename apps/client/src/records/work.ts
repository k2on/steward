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

const repaired: Work = { type: 'repaired', title: 'Repaired', details: [] }
const cleaned: Work = { type: 'cleaned', title: 'Cleaned', details: [] }
const other: Work = { type: 'other', title: 'Other', details: [] }

export const work = {
  wall: [
    { type: 'painted', title: 'Painted', details: [color, { name: 'finish', label: 'Finish' }, brand] },
    repaired,
    cleaned,
    other,
  ],
  surface: [
    { type: 'replaced', title: 'Replaced', details: [{ name: 'material', label: 'Material' }, color, brand] },
    cleaned,
    repaired,
    other,
  ],
} satisfies Record<string, [Work, ...Work[]]>

export const workOn = (wallId: string | null): [Work, ...Work[]] => (wallId ? work.wall : work.surface)
