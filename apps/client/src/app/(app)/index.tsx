import { type Filter, itemIdOf } from '@steward/zero'
import { Stack } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import { AccountMenu } from '../../auth/AccountMenu'
import {
  isSame,
  lengthOf,
  OUTSIDE,
  type Place,
  showMetres,
  useBuildings,
} from '../../map/buildings'
import { BuildingMap } from '../../map/BuildingMap'
import { PlaceList, rowsFor } from '../../map/PlaceList'
import { PropertyMenu } from '../../map/PropertyMenu'
import { covered, isWide } from '../../pane/layout'
import { MapWithPane } from '../../pane/MapWithPane'
import { ItemPage } from '../../records/ItemPage'
import { Asking } from '../../records/Asking'
import { ask } from '../../records/ask'
import { entriesOf, find, isOverdue } from '../../records/find'
import { showDate, today, useItems } from '../../records/records'
import { Results } from '../../records/Results'

const ios = Platform.OS === 'ios'

export default function Home() {
  const buildings = useBuildings()
  const [buildingId, setBuildingId] = useState<string>()
  const [place, setPlace] = useState<Place>({})
  const [hovered, setHovered] = useState<Place>()
  const [search, setSearch] = useState('')
  const building = buildings.find(b => b.id === buildingId) ?? buildings[0]
  const floor = building?.floors.find(f => f.id === place.floorId)
  const room = floor && building?.rooms.find(r => r.id === place.roomId)
  const { width, height } = useWindowDimensions()

  // On iOS the header has what is at the top, but for what goes beside the pane.
  const inHeader = ios && !isWide(width)
  const propertyMenu = building && (
    <PropertyMenu {...{ buildings, building }} onChange={setBuildingId} plain={inHeader} />
  )
  const choose = (place: Place) => {
    setPlace(place)
    setHovered(undefined) // it may be gone from under the mouse
  }
  const hover = (place?: Place) =>
    setHovered(before => (before && place && isSame(before, place) ? before : place))

  /** Just the last thing that was chosen: without it, there is still what it is in. */
  const token = (id: string, title: string, without: Place) => [
    { id, title, onRemove: () => choose(without) },
  ]
  const outside = place.floorId === OUTSIDE
  const tokens = outside
    ? token(OUTSIDE, 'Outside', {})
    : room
    ? token(room.id, room.name, { floorId: floor.id })
    : floor
      ? token(floor.id, floor.name, {})
      : []

  const items = useItems(building?.id)
  const entries = useMemo(() => (building ? entriesOf(building, items) : []), [building, items])
  const entryAt = (place: Place) => entries.find(entry => isSame(entry.place, place))
  const aboutPart = (part: Place) => {
    const { last, work } = entryAt(part) ?? {}
    return last && `${work!.title} ${showDate(last)}`
  }

  const [filter, setFilter] = useState<Filter>()
  const [asking, setAsking] = useState<'asking' | 'unclear' | 'failed'>()
  const asked = useRef(0)
  const type = (text: string) => {
    asked.current++ // an answer to what was typed before is of no use
    setSearch(text)
    setFilter(undefined)
    setAsking(undefined)
  }
  /** Only for what isn't simply a name. */
  const submit = async (text: string) => {
    if (!building || rowsFor({ building, place, search: text, aboutPart }).length) return
    const number = ++asked.current
    setSearch(text)
    setAsking('asking')
    const kinds = [...new Set(entries.map(({ kind }) => kind))]
    const places = [...building.floors, ...building.rooms].map(({ name }) => name)
    const answer = await ask({ text, today: today(), kinds, places }).catch(() => 'failed' as const)
    if (number !== asked.current) return
    if (answer === 'failed') return setAsking('failed')
    if (!answer) return setAsking('unclear')
    setAsking(undefined)
    setFilter(answer)
    choose({})
  }
  const found = useMemo(
    () => filter && find(entries, filter).found.map(entry => ({ place: entry.place, overdue: isOverdue(entry, today()) })),
    [entries, filter],
  )

  const entry = entryAt(place)
  const wall = floor?.walls.find(({ id }) => id === place.part)
  const page = entry && (
    <ItemPage
      key={itemIdOf(entry.at)}
      entry={entry}
      size={floor && wall && `${showMetres(lengthOf(wall))} × ${showMetres(wall.height ?? floor.height)}`}
      onClose={() => choose(filter ? {} : { floorId: place.floorId, roomId: place.roomId })}
    />
  )
  return (
    <>
      <Stack.Screen options={{ headerLeft: inHeader && propertyMenu ? () => propertyMenu : undefined }} />
      <MapWithPane
        map={<BuildingMap {...{ building, place, hovered }} found={page ? undefined : found} onChoose={choose} onHover={hover} covered={covered(width, height)} />}
        left={!inHeader && propertyMenu}
        right={!ios && <AccountMenu />}
        tokens={tokens}
        search={search}
        onSearch={type}
        onSubmit={submit}
        page={page}
        subject={entry ? itemIdOf(entry.at) : filter && 'found'}
      >
        {filter ? (
          <Results {...{ filter, entries, hovered }} onChange={setFilter} onChoose={choose} onHover={hover} />
        ) : asking ? (
          <Asking state={asking} />
        ) : (
          building && (
            <PlaceList {...{ building, place, hovered, search, aboutPart }} onSubmit={submit} onChoose={choose} onHover={hover} />
          )
        )}
      </MapWithPane>
    </>
  )
}
