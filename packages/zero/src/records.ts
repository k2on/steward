import { defineMutator, type Transaction } from '@rocicorp/zero'
import { z } from 'zod'
import { myBuildings, myItems } from './queries'
import { type Context, zql } from './schema'

const id = z.string().min(1).max(100)
const line = z.string().trim().max(200)

const place = z.union([
  z.strictObject({ buildingId: id, partId: id }),
  z.strictObject({ buildingId: id, floorId: id, roomId: id, wallId: id.nullable() }),
])
export type ItemPlace = z.infer<typeof place>

/** The same for everyone, so that two who write the first record of an item at once make one item. */
export const itemIdOf = (place: ItemPlace) =>
  'partId' in place ? place.partId : `${place.roomId} ${place.wallId ?? place.floorId}`

/** As much of a date as is known: 2024, 2024-03 or 2024-03-15. */
export const partialDate = z
  .string()
  .regex(/^\d{4}(-\d\d(-\d\d)?)?$/)
  .refine(date => {
    const full = date + '-01-01'.slice(date.length - 4)
    const time = Date.parse(full)
    return !Number.isNaN(time) && new Date(time).toISOString().startsWith(full)
  })

const save = z.object({
  id,
  place,
  type: z.string().min(1).max(40),
  date: partialDate,
  cost: z.number().int().min(0).max(2_000_000_000).nullable(),
  supplier: line,
  note: z.string().trim().max(5000),
  details: z.record(z.string().max(40), line).refine(details => Object.keys(details).length <= 20),
})
export type RecordInput = z.infer<typeof save>

/** Whether a place is in a building that one may see. */
async function isThere(tx: Transaction, place: ItemPlace, ctx: Context) {
  const { buildingId } = place
  const found = await Promise.all([
    tx.run(myBuildings(ctx).where('id', buildingId).one()),
    ...('partId' in place
      ? [tx.run(zql.part.where('id', place.partId).where('buildingId', buildingId).one())]
      : [
          tx.run(zql.floor.where('id', place.floorId).where('buildingId', buildingId).one()),
          tx.run(zql.room.where('id', place.roomId).where('buildingId', buildingId).one()),
          place.wallId === null ||
            tx.run(zql.wall.where('id', place.wallId).where('floorId', place.floorId).one()),
        ]),
  ])
  return found.every(Boolean)
}

export const itemMutators = {
  /** How many years an item is expected to last, or null for not known. */
  setLife: defineMutator(
    z.object({ place, lifeYears: z.number().int().min(1).max(200).nullable() }),
    async ({ tx, args: { place, lifeYears }, ctx }) => {
      if (!(await isThere(tx, place, ctx))) throw new Error('This place no longer exists')
      await tx.mutate.item.upsert({ id: itemIdOf(place), ...place, lifeYears })
    },
  ),
}

// Whether one may is checked with what one may read: on the device for a quick answer, and on
// the server for the real one.
export const recordMutators = {
  /** Adds a record, or changes it. */
  save: defineMutator(save, async ({ tx, args: { id, place, ...record }, ctx }) => {
    if (!(await isThere(tx, place, ctx))) throw new Error('This place no longer exists')

    const itemId = itemIdOf(place)
    const before = await tx.run(zql.record.where('id', id).one())
    if (before && before.itemId !== itemId) throw new Error('This record is of something else')

    await tx.mutate.item.upsert({ id: itemId, ...place })
    if (before) await tx.mutate.record.update({ id, ...record })
    else await tx.mutate.record.insert({ id, itemId, ...record, createdAt: Date.now() })
  }),

  remove: defineMutator(z.object({ id }), async ({ tx, args: { id }, ctx }) => {
    const mine = await tx.run(myItems(ctx).whereExists('records', record => record.where('id', id)).one())
    if (mine) await tx.mutate.record.delete({ id })
  }),
}
