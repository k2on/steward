import { Pressable, StyleSheet, Text, View } from 'react-native'
import { count } from '../lib/count'
import { keepsFocus } from '../ui/keepsFocus'
import { useTheme } from '../ui/theme'
import { type Building, isIn, isSame, type Place, roomsOn, SURFACE, wallsOf } from './buildings'

type Props = {
  building: Building
  /** What is chosen: the list is of what is in it. */
  place: Place
  /** What is pointed at, here or on the map. */
  hovered?: Place
  /** What was typed: all of its words are in the names that are shown. */
  search: string
  onChoose: (place: Place) => void
  onHover: (place?: Place) => void
}

type Row = { place: Place; name: string; about?: string }

/** The floors, the highest first, with their rooms for a search; or the rooms of one, or the parts of a room. */
function rowsOf(building: Building, { floorId, roomId }: Place, searching: boolean): Row[] {
  const floor = building.floors.find(f => f.id === floorId)
  if (floor && roomId) {
    const surface = { place: { floorId, roomId, part: SURFACE }, name: 'Floor' }
    const walls = wallsOf(floor, roomId).map(({ id, x1, y1, x2, y2 }, i) => ({
      place: { floorId, roomId, part: id },
      name: wallName(i),
      about: `${(Math.hypot(x2 - x1, y2 - y1) / 1000).toFixed(1)} m`,
    }))
    return [surface, ...walls]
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

const wallName = (index: number) => `Wall ${index + 1}`

/** What a part of a room is called. */
export function partName(building: Building, { floorId, roomId, part }: Place) {
  if (part === SURFACE) return 'floor'
  const floor = building.floors.find(f => f.id === floorId)
  const index = floor && roomId ? wallsOf(floor, roomId).findIndex(w => w.id === part) : -1
  return index < 0 ? undefined : wallName(index).toLowerCase()
}

/** What there is to choose. */
export function PlaceList({ building, place: chosen, hovered, search, onChoose, onHover }: Props) {
  const { text, faint, border, link, selected } = useTheme()
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const rows = rowsOf(building, chosen, words.length > 0).filter(({ name }) =>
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
            style={{ flexShrink: 1, color: isSame(row.place, chosen) ? link : text, fontSize: 17 }}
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
