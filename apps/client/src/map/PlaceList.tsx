import { Pressable, StyleSheet, Text, View } from 'react-native'
import { count } from '../lib/count'
import { keepsFocus } from '../ui/keepsFocus'
import { useTheme } from '../ui/theme'
import {
  type Building,
  isIn,
  isSame,
  lengthOf,
  partName,
  type Place,
  roomsOn,
  showMetres,
  SURFACE,
  wallsOf,
} from './buildings'

type Props = {
  building: Building
  /** What is chosen: the list is of what is in it. */
  place: Place
  /** What is pointed at, here or on the map. */
  hovered?: Place
  /** What was typed: all of its words are in the names that are shown. */
  search: string
  /** What to say of a part of a room, if there is something. */
  aboutPart: (place: Place) => string | undefined
  onChoose: (place: Place) => void
  onHover: (place?: Place) => void
}

type Row = { place: Place; name: string; about?: string }

/** The floors, the highest first, with their rooms for a search; or the rooms of one, or the parts of a room. */
function rowsOf(
  building: Building,
  { floorId, roomId }: Place,
  searching: boolean,
  aboutPart: Props['aboutPart'],
): Row[] {
  const floor = building.floors.find(f => f.id === floorId)
  if (floor && roomId) {
    return [SURFACE, ...wallsOf(floor, roomId).map(wall => wall.id)].map(part => {
      const place = { floorId, roomId, part }
      const wall = floor.walls.find(({ id }) => id === part)
      return { place, name: partName(floor, place)!, about: aboutPart(place) ?? (wall && showMetres(lengthOf(wall))) }
    })
  }
  const roomsIn = (floor: Building['floors'][number], about?: string) =>
    roomsOn(building, floor).map(({ id, name }) => ({ place: { floorId: floor.id, roomId: id }, name, about }))
  if (floor) return roomsIn(floor)
  const floors = building.floors.toReversed()
  return [
    ...floors.map(({ id, name, outlines }) => ({
      place: { floorId: id },
      name,
      about: count(outlines, 'room'),
    })),
    ...(searching ? floors.flatMap(floor => roomsIn(floor, floor.name)) : []),
  ]
}

/** What there is to choose. */
export function PlaceList({ building, place: chosen, hovered, search, aboutPart, onChoose, onHover }: Props) {
  const { text, faint, border, selected } = useTheme()
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const rows = rowsOf(building, chosen, words.length > 0, aboutPart).filter(({ name }) =>
    words.every(word => name.toLowerCase().includes(word)),
  )
  // What is pointed at on the map may not be here itself, but what it is in.
  const lit =
    hovered &&
    (rows.find(row => isSame(row.place, hovered)) ?? rows.find(row => isIn(hovered, row.place)))

  if (!rows.length) return <Text style={[styles.none, { color: faint }]}>No results</Text>
  return (
    <View role="list" style={styles.list}>
      {rows.map((row, i) => (
        <Pressable
          key={Object.values(row.place).join()}
          role="button"
          onPress={() => onChoose(row.place)}
          onHoverIn={() => onHover(row.place)}
          onHoverOut={() => onHover()}
          {...keepsFocus}
          style={({ pressed }) => [
            styles.row,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: border },
            (pressed || row === lit) && { backgroundColor: selected },
          ]}
        >
          <Text
            numberOfLines={1}
            style={{ flexShrink: 1, color: text, fontSize: 17 }}
          >
            {row.name}
          </Text>
          <Text style={{ color: faint, fontSize: 15 }}>{row.about}</Text>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { marginTop: 8 },
  none: { marginTop: 24, fontSize: 15, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 8,
  },
})
