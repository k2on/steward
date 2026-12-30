import type { QueryResultType } from '@rocicorp/zero'
import { useQuery } from '@rocicorp/zero/react'
import { type ItemPlace, itemIdOf, partialDate, queries } from '@steward/zero'
import { type Place, SURFACE } from '../map/buildings'

export type Item = QueryResultType<ReturnType<typeof queries.items>>[number]
export type HistoryRecord = Item['records'][number]

/** What is looked after in a building: only what has a history is there. */
export function useItems(buildingId?: string) {
  const [items] = useQuery(buildingId ? queries.items(buildingId) : undefined)
  return items ?? []
}

/** The place of an item, if it is one: a wall, or what one walks on in a room. */
export function itemPlace(buildingId: string, { floorId, roomId, part }: Place): ItemPlace | undefined {
  if (!floorId || !roomId || !part) return undefined
  return { buildingId, floorId, roomId, wallId: part === SURFACE ? null : part }
}

export const historyOf = (items: readonly Item[], place: ItemPlace) =>
  items.find(({ id }) => id === itemIdOf(place))?.records ?? []

/** As exact as the date is: 2024, Mar 2024 or Mar 15, 2024. */
export function showDate(date: string) {
  const [, month, day] = date.split('-')
  if (!month) return date
  return new Date(`${date}${day ? '' : '-01'}T00:00:00Z`).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: day ? 'numeric' : undefined,
  })
}

export const showCost = (cents: number) =>
  (cents / 100).toLocaleString(undefined, { style: 'currency', currency: 'USD' })

/** Cents, null for nothing, or undefined if it is no amount. */
export function readCost(text: string) {
  const amount = text.replace(/[$,\s]/g, '')
  if (!amount) return null
  return /^\d{1,7}(\.\d{1,2})?$/.test(amount) ? Math.round(Number(amount) * 100) : undefined
}

/** Also takes 2024-3-5. */
export function readDate(text: string) {
  const date = text.trim().replace(/-(\d)(?=-|$)/g, '-0$1')
  return partialDate.safeParse(date).success ? date : undefined
}

export function today() {
  const now = new Date()
  const two = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}
