import { Stack } from 'expo-router'
import { useState } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import { AccountMenu } from '../../auth/AccountMenu'
import { isSame, type Place, useBuildings } from '../../map/buildings'
import { BuildingMap } from '../../map/BuildingMap'
import { partName, PlaceList } from '../../map/PlaceList'
import { PropertyMenu } from '../../map/PropertyMenu'
import { covered, isWide } from '../../pane/layout'
import { MapWithPane } from '../../pane/MapWithPane'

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
  const part = room && partName(building, place)
  const tokens = part
    ? token(place.part!, `${room.name} ${part}`, { floorId: floor.id, roomId: room.id })
    : room
      ? token(room.id, room.name, { floorId: floor.id })
      : floor
        ? token(floor.id, floor.name, {})
        : []
  return (
    <>
      <Stack.Screen options={{ headerLeft: inHeader && propertyMenu ? () => propertyMenu : undefined }} />
      <MapWithPane
        map={<BuildingMap {...{ building, place, hovered }} onChoose={choose} onHover={hover} covered={covered(width, height)} />}
        left={!inHeader && propertyMenu}
        right={!ios && <AccountMenu />}
        tokens={tokens}
        onSearch={setSearch}
      >
        {building && (
          <PlaceList {...{ building, place, hovered, search }} onChoose={choose} onHover={hover} />
        )}
      </MapWithPane>
    </>
  )
}
