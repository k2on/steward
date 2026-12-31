import { Pressable, StyleSheet, Text, View } from 'react-native'
import { count } from '../lib/count'
import { keepsFocus } from '../ui/keepsFocus'
import { useTheme } from '../ui/theme'
import {
  type Building,
  isIn,
  isSame,
  lengthOf,
  OUTSIDE,
  partName,
  type Place,
  roomsOn,
  showMetres,
  SURFACE,
  thingsOf,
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
  /** For a search that isn't of names. */
  onSubmit: (text: string) => void
  onChoose: (place: Place) => void
  onHover: (place?: Place) => void
}

type Row = { place: Place; name: string; about?: string }

/**
 * The outside and the floors, the highest first, with what is in them for a search; or what is in
 * one of them, or the parts of a room.
 */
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
  const things = thingsOf(building).map(({ id, name }) => {
    const place = { floorId: OUTSIDE, part: id }
    return { place, name, about: aboutPart(place) }
  })
  if (floorId === OUTSIDE) return things
  const floors = building.floors.toReversed()
  return [
    ...(things.length ? [{ place: { floorId: OUTSIDE }, name: 'Outside', about: count(things, 'part') }] : []),
    ...floors.map(({ id, name, outlines }) => ({
      place: { floorId: id },
      name,
      about: count(outlines, 'room'),
    })),
    ...(searching ? [...floors.flatMap(floor => roomsIn(floor, floor.name)), ...things.map(thing => ({ ...thing, about: 'Outside' }))] : []),
  ]
}

/** What there is to choose, with all the words that were typed in its name. */
export function rowsFor({ building, place, search, aboutPart }: Pick<Props, 'building' | 'place' | 'search' | 'aboutPart'>) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  return rowsOf(building, place, words.length > 0, aboutPart).filter(({ name }) =>
    words.every(word => name.toLowerCase().includes(word)),
  )
}

export function PlaceList(props: Props) {
  const { place: chosen, hovered, search, onSubmit, onChoose, onHover } = props
  const { text, faint, border, link, selected } = useTheme()
  const rows = rowsFor(props)
  // What is pointed at on the map may not be here itself, but what it is in.
  const lit =
    hovered &&
    (rows.find(row => isSame(row.place, hovered)) ?? rows.find(row => isIn(hovered, row.place)))

  if (!rows.length)
    return (
      <View style={styles.none}>
        <Text style={{ color: faint, fontSize: 15 }}>Nothing has that name.</Text>
        <Text
          role="button"
          onPress={() => onSubmit(search.trim())}
          {...keepsFocus}
          style={{ color: link, fontSize: 16, padding: 8, textAlign: 'center' }}
        >
          Search for “{search.trim()}”
        </Text>
      </View>
    )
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
  none: { marginTop: 24, gap: 4, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 8,
  },
})
