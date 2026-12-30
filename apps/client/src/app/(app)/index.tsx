import { itemIdOf } from '@steward/zero'
import { Stack } from 'expo-router'
import { useState } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import { AccountMenu } from '../../auth/AccountMenu'
import { isSame, lengthOf, partName, type Place, showMetres, useBuildings } from '../../map/buildings'
import { BuildingMap } from '../../map/BuildingMap'
import { PlaceList } from '../../map/PlaceList'
import { PropertyMenu } from '../../map/PropertyMenu'
import { covered, isWide } from '../../pane/layout'
import { MapWithPane } from '../../pane/MapWithPane'
import { ItemPage } from '../../records/ItemPage'
import { historyOf, itemPlace, showDate, useItems } from '../../records/records'
import { workOn } from '../../records/work'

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
  const tokens = room
    ? token(room.id, room.name, { floorId: floor.id })
    : floor
      ? token(floor.id, floor.name, {})
      : []

  const items = useItems(building?.id)
  const lastWork = (part: Place) => {
    const at = itemPlace(building!.id, part)!
    const [main] = workOn(at.wallId)
    const last = historyOf(items, at).find(({ type }) => type === main.type)
    return last && `${main.title} ${showDate(last.date)}`
  }
  const at = building && room && itemPlace(building.id, place)
  const wall = at && floor.walls.find(({ id }) => id === at.wallId)
  const title = at && partName(floor, place)
  const page = title && (
    <ItemPage
      key={itemIdOf(at)}
      place={at}
      title={title}
      about={`${room.name} · ${floor.name}`}
      size={wall && `${showMetres(lengthOf(wall))} × ${showMetres(wall.height ?? floor.height)}`}
      history={historyOf(items, at)}
      onClose={() => choose({ floorId: floor.id, roomId: room.id })}
    />
  )
  return (
    <>
      <Stack.Screen options={{ headerLeft: inHeader && propertyMenu ? () => propertyMenu : undefined }} />
      <MapWithPane
        map={<BuildingMap {...{ building, place, hovered }} onChoose={choose} onHover={hover} covered={covered(width, height)} />}
        left={!inHeader && propertyMenu}
        right={!ios && <AccountMenu />}
        tokens={tokens}
        onSearch={setSearch}
        page={page || undefined}
        subject={at && itemIdOf(at)}
      >
        {building && (
          <PlaceList
            {...{ building, place, hovered, search }}
            aboutPart={lastWork}
            onChoose={choose}
            onHover={hover}
          />
        )}
      </MapWithPane>
    </>
  )
}
