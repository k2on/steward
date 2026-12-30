import { useZero } from '@rocicorp/zero/react'
import { type ItemPlace, itemIdOf } from '@steward/zero'
import { Redirect, useLocalSearchParams } from 'expo-router'
import { RecordForm } from '../../records/RecordForm'
import { useItems } from '../../records/records'
import { workOn } from '../../records/work'

type Params = Record<Exclude<keyof ItemPlace, 'wallId'> | 'wallId' | 'type' | 'about', string> & { id?: string }

/** A record of what was done to an item, to add or to change. */
export default function RecordPage() {
  const { buildingId, floorId, roomId, wallId, type, about, id } = useLocalSearchParams<Params>()
  const zero = useZero()
  const place = { buildingId, floorId, roomId, wallId: wallId || null }
  const item = useItems(buildingId).find(item => item.id === itemIdOf(place))
  const record = item?.records.find(record => record.id === id)
  if (!roomId || !type) return <Redirect href="/" />
  if (id && !record) return null // it is still loading, or was just removed

  const work = workOn(place.wallId).find(work => work.type === type) ?? { type, title: type, details: [] }
  return <RecordForm {...{ zero, place, work, record }} about={about} />
}
