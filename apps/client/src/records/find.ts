import type { Filter, ItemPlace } from '@steward/zero'
import { itemIdOf } from '@steward/zero'
import {
  type Building,
  OUTSIDE,
  partName,
  type Place,
  roomsOn,
  SURFACE,
  thingsOf,
  useBuildings,
  wallsOf,
} from '../map/buildings'
import { type HistoryRecord, type Item, itemPlace, showDate, useItems } from './records'
import { type Work, workOn } from './work'

/** Anything with a page of its own, whether or not something is known of it. */
export type Entry = {
  place: Place
  at: ItemPlace
  kind: string
  name: string
  /** Where it is, in words, and the names of what it is in. */
  about: string
  within: string[]
  /** What it is that one wants to know the last time of. */
  work: Work
  history: readonly HistoryRecord[]
  lifeYears?: number
  /** When that was last done, and has to be again: as exact as it is known. */
  last?: string
  due?: string
}

export function entriesOf(building: Building, items: readonly Item[]): Entry[] {
  const known = new Map(items.map(item => [item.id, item]))
  const entry = (place: Place, kind: string, name: string, within: string[]): Entry => {
    const at = itemPlace(building.id, place)!
    const { records: history = [], lifeYears } = known.get(itemIdOf(at)) ?? {}
    const [work] = workOn(at)
    const last = history.find(({ type }) => type === work.type)?.date
    const due = last && lifeYears ? yearsAfter(last, lifeYears) : undefined
    const about = within.join(' · ')
    return { place, at, kind, name, about, within, work, history, lifeYears: lifeYears ?? undefined, last, due }
  }
  return [
    ...thingsOf(building).map(({ id, kind, name }) =>
      entry({ floorId: OUTSIDE, part: id }, kind, name, ['Outside']),
    ),
    ...building.floors.toReversed().flatMap(floor =>
      roomsOn(building, floor).flatMap(room =>
        [SURFACE, ...wallsOf(floor, room.id).map(({ id }) => id)].map(part => {
          const place = { floorId: floor.id, roomId: room.id, part }
          const kind = part === SURFACE ? 'Floor' : 'Wall'
          return entry(place, kind, partName(floor, place)!, [room.name, floor.name])
        }),
      ),
    ),
  ]
}

export function useEntries(buildingId: string) {
  const building = useBuildings().find(({ id }) => id === buildingId)
  const items = useItems(buildingId)
  return building ? entriesOf(building, items) : []
}

/** Those one would treat the same: the walls of a room, or all else of a kind. */
export function alike(entries: Entry[], { at, kind }: Entry) {
  const others = entries.filter(
    other => other.kind === kind && (kind !== 'Wall' || roomOf(other.at) === roomOf(at)),
  )
  const label = kind === 'Wall' ? `all ${others.length} walls of the room` : `all ${others.length}: ${kind}`
  return { places: others.map(({ at }) => at), label }
}
const roomOf = (at: ItemPlace) => ('roomId' in at ? `${at.roomId} ${at.floorId}` : undefined)

/** To the month: a day would promise more than an estimate can. */
function yearsAfter(date: string, years: number) {
  const [year, month] = date.split('-')
  return [Number(year) + years, month].filter(Boolean).join('-')
}

/** Compares as much of two dates as both have. */
function compare(a: string, b: string) {
  const length = Math.min(a.length, b.length)
  return a.slice(0, length).localeCompare(b.slice(0, length))
}
export const isOverdue = ({ due }: Entry, today: string) => !!due && compare(due, today) < 0

/** What a filter is after, and what might be too but isn't known enough of. */
export function find(entries: Entry[], { kinds, places, work, dueBy, lastBefore, lastSince, missing, sort }: Filter) {
  const inScope = entries.filter(
    entry =>
      (!kinds.length || kinds.includes(entry.kind)) &&
      (!places.length || places.some(place => entry.within.includes(place))) &&
      (!work || entry.work.type === work),
  )
  const isKnown = ({ last, due }: Entry) => (!dueBy || due) && (!(lastBefore || lastSince) || last)
  const found = inScope.filter(
    ({ last, lifeYears, due }) =>
      (missing !== 'date' || !last) &&
      (missing !== 'life' || !lifeYears) &&
      (!dueBy || (due && compare(due, dueBy) <= 0)) &&
      (!lastBefore || (last && compare(last, lastBefore) < 0)) &&
      (!lastSince || (last && compare(last, lastSince) >= 0)),
  )
  // The soonest or the oldest first, or the latest when asked for what is recent.
  if (sort !== 'name') {
    const later = sort === 'last' && lastSince ? -1 : 1
    found.sort((a, b) => {
      const [x, y] = [a[sort], b[sort]]
      return x && y ? later * x.localeCompare(y) : x ? -1 : y ? 1 : 0
    })
  }
  return { found, unknown: inScope.filter(entry => !isKnown(entry)) }
}

/** A filter in words, each with what is left without it. */
export function partsOf(filter: Filter): { title: string; without: Filter }[] {
  const { kinds, places, work, dueBy, lastBefore, lastSince, missing } = filter
  const done = work ? (work === 'painted' ? 'Painted' : 'Replaced') : 'Last done'
  const part = (title: string, without: Partial<Filter>) => ({ title, without: { ...filter, ...without } })
  return [
    ...kinds.map(kind => part(kind, { kinds: kinds.filter(other => other !== kind) })),
    ...places.map(place => part(place, { places: places.filter(other => other !== place) })),
    ...(work && !kinds.length && !lastBefore && !lastSince ? [part(done, { work: null })] : []),
    ...(missing === 'date' ? [part('No date known', { missing: null })] : []),
    ...(missing === 'life' ? [part('No expected life', { missing: null })] : []),
    ...(dueBy ? [part(`Due by ${showDate(dueBy)}`, { dueBy: null })] : []),
    ...(lastBefore ? [part(`${done} before ${showDate(lastBefore)}`, { lastBefore: null })] : []),
    ...(lastSince ? [part(`${done} since ${showDate(lastSince)}`, { lastSince: null })] : []),
  ]
}
