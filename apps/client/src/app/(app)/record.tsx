import { useZero } from '@rocicorp/zero/react'
import { type ItemPlace, itemIdOf } from '@steward/zero'
import { Redirect, useLocalSearchParams } from 'expo-router'
import { alike, useEntries } from '../../records/find'
import { LifeForm } from '../../records/LifeForm'
import { RecordForm } from '../../records/RecordForm'
import { workOn } from '../../records/work'

/**
 * `place` is an ItemPlace as JSON. With a type it is about a record of what was done to it, to
 * add or to change; without, about how long it lasts.
 */
type Params = { place: string; type?: string; id?: string }

export default function RecordPage() {
  const { place } = useLocalSearchParams<Params>()
  return place ? <Loaded place={JSON.parse(place)} /> : <Redirect href="/" />
}

function Loaded({ place }: { place: ItemPlace }) {
  const { type, id } = useLocalSearchParams<Params>()
  const zero = useZero()
  const entries = useEntries(place.buildingId)
  const entry = entries.find(({ at }) => itemIdOf(at) === itemIdOf(place))
  const record = entry?.history.find(record => record.id === id)
  if (!entry || (id && !record)) return null // it is still loading, or was just removed

  const same = alike(entries, entry)
  if (!type) return <LifeForm {...{ zero, entry }} alike={same} />
  const work = workOn(place).find(work => work.type === type) ?? { type, title: type, details: [] }
  return <RecordForm {...{ zero, place, work, record }} about={`${entry.name} · ${entry.about}`} alike={same} />
}
