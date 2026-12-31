import type { Filter } from '@steward/zero'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Place } from '../map/buildings'
import { keepsFocus } from '../ui/keepsFocus'
import { useTheme } from '../ui/theme'
import { type Entry, find, isOverdue, partsOf } from './find'
import { showDate, today } from './records'

type Props = {
  filter: Filter
  entries: Entry[]
  hovered?: Place
  onChange: (filter: Filter) => void
  onChoose: (place: Place) => void
  onHover: (place?: Place) => void
}

/** What a question was understood as, and what that finds. */
export function Results({ filter, entries, hovered, onChange, onChoose, onHover }: Props) {
  const { faint } = useTheme()
  const { found, unknown } = find(entries, filter)
  const row = (entry: Entry) => (
    <Row
      key={Object.values(entry.place).join()}
      entry={entry}
      lit={hovered?.part === entry.place.part && hovered?.roomId === entry.place.roomId}
      onPress={() => onChoose(entry.place)}
      onHover={over => onHover(over ? entry.place : undefined)}
    />
  )
  const heading = (text: string) => <Text style={[styles.heading, { color: faint }]}>{text}</Text>
  return (
    <View>
      <View style={styles.parts}>
        {partsOf(filter).map(({ title, without }) => (
          <Part key={title} title={title} onRemove={() => onChange(without)} />
        ))}
      </View>
      {heading(found.length ? `${found.length} found` : 'Nothing found')}
      <View role="list">{found.map(row)}</View>
      {/* Or it would seem that nothing has to be done. */}
      {unknown.length > 0 &&
        heading(`${unknown.length} ${found.length ? 'more ' : ''}without a date${filter.dueBy ? ' or expected life' : ''}`)}
      {filter.kinds.length > 0 && <View>{unknown.map(row)}</View>}
    </View>
  )
}

type RowProps = { entry: Entry; lit: boolean; onPress: () => void; onHover: (over: boolean) => void }

function Row({ entry, lit, onPress, onHover }: RowProps) {
  const { text, faint, danger, border, selected } = useTheme()
  const { name, about, work, last, due } = entry
  const overdue = isOverdue(entry, today())
  return (
    <Pressable
      role="button"
      onPress={onPress}
      onHoverIn={() => onHover(true)}
      onHoverOut={() => onHover(false)}
      {...keepsFocus}
      style={({ pressed }) => [
        styles.row,
        { borderColor: border },
        (pressed || lit) && { backgroundColor: selected },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: text, fontSize: 17 }}>
          {name}
        </Text>
        <Text numberOfLines={1} style={{ color: faint, fontSize: 14 }}>
          {about}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: due ? (overdue ? danger : text) : faint, fontSize: 15 }}>
          {due ? `${overdue ? 'Overdue' : 'Due'} ${showDate(due)}` : last ? 'No expected life' : ''}
        </Text>
        <Text style={{ color: faint, fontSize: 14 }}>
          {last ? `${work.title} ${showDate(last)}` : `Not known when ${work.title.toLowerCase()}`}
        </Text>
      </View>
    </Pressable>
  )
}

function Part({ title, onRemove }: { title: string; onRemove: () => void }) {
  const { link, onLink } = useTheme()
  return (
    <Pressable
      role="button"
      aria-label={`Remove ${title}`}
      onPress={onRemove}
      style={[styles.part, { backgroundColor: link }]}
    >
      <Text style={{ color: onLink, fontSize: 14, fontWeight: '500' }}>{title}</Text>
      <Text style={{ color: onLink, fontSize: 11 }}>✕</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  parts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  part: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, borderRadius: 14, paddingHorizontal: 10 },
  heading: { fontSize: 13, marginTop: 16, marginBottom: 4, paddingHorizontal: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
})
