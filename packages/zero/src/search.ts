import { z } from 'zod'
import { partialDate } from './records'

const names = z.array(z.string().min(1).max(200)).max(500)

/** A search in someone's own words, along with what there is to find. */
export const question = z.object({
  text: z.string().trim().min(1).max(300),
  /** Today, where they are. */
  today: z.iso.date(),
  /** What kinds of things there are, such as walls. */
  kinds: names.min(1),
  /** The rooms and floors they are in. */
  places: names,
})
export type Question = z.infer<typeof question>

/** What a question comes down to. The app does the finding, from what it has synced. */
export type Filter = {
  /** Any of these kinds; none for all. */
  kinds: string[]
  /** In any of these places; none for all. */
  places: string[]
  /** Only what gets painted, or replaced. */
  work: 'painted' | 'replaced' | null
  /** Due again by this day. */
  dueBy: string | null
  /** Last done before, or since, this day. */
  lastBefore: string | null
  lastSince: string | null
  /** Only what this isn't known of: when it was last done, or how long it lasts. */
  missing: 'date' | 'life' | null
  sort: 'due' | 'last' | 'name'
}

/** With only the names there are, for nothing else to come back. */
export function filterFor({ kinds, places }: Question) {
  const some = (names: string[]) => z.array(z.enum(names as [string, ...string[]]))
  return z.object({
    kinds: some([...new Set(kinds)]),
    places: places.length ? some([...new Set(places)]) : z.array(z.string()),
    work: z.enum(['painted', 'replaced']).nullable(),
    dueBy: partialDate.nullable(),
    lastBefore: partialDate.nullable(),
    lastSince: partialDate.nullable(),
    missing: z.enum(['date', 'life']).nullable(),
    sort: z.enum(['due', 'last', 'name']),
  })
}
