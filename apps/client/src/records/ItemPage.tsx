import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { PaneScroll } from '../pane/PaneScroll'
import { Cross } from '../ui/Cross'
import { Menu } from '../ui/Menu'
import { useTheme } from '../ui/theme'
import { type Entry, isOverdue } from './find'
import { type HistoryRecord, showCost, showDate, today } from './records'
import { workOn } from './work'

type Props = { entry: Entry; size?: string; onClose: () => void }

/** A wall, a floor or a thing outside: what is known of it, and what was done to it. */
export function ItemPage({ entry, size, onClose }: Props) {
  const { text, faint, border, link, onLink, selected } = useTheme()
  const { at, name, about, work: main, history, lifeYears, due } = entry
  const kinds = workOn(at)
  const latest = history.find(({ type }) => type === main.type)
  const titleOf = (type: string) => kinds.find(kind => kind.type === type)?.title ?? type
  const open = (record: { id?: string; type?: string }) =>
    router.push({ pathname: '/record', params: { place: JSON.stringify(at), ...record } })

  return (
    <>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text role="heading" numberOfLines={1} style={{ color: text, fontSize: 22, fontWeight: '700' }}>
            {name}
          </Text>
          <Text numberOfLines={1} style={{ color: faint, fontSize: 15 }}>
            {about}
          </Text>
        </View>
        <Cross label="Close" size={32} onPress={onClose} />
      </View>
      <PaneScroll>
        <View style={[styles.facts, { backgroundColor: selected }]}>
          <Fact label={`Last ${main.title.toLowerCase()}`}>
            {latest ? [showDate(latest.date), ...detailsOf(latest)].join(' · ') : 'Not known'}
          </Fact>
          <Pressable role="button" aria-label="Expected life" onPress={() => open({})}>
            <Fact label="Due again" more={lifeYears ? `Lasts ${lifeYears} years` : 'Set how long it lasts'}>
              {due ? `${showDate(due)}${isOverdue(entry, today()) ? ' · Overdue' : ''}` : 'Not known'}
            </Fact>
          </Pressable>
          {size && <Fact label="Size">{size}</Fact>}
        </View>

        <Menu
          label="Add record"
          sections={[kinds.map(({ type, title }) => ({ title, onPress: () => open({ type }) }))]}
        >
          <View style={[styles.add, { backgroundColor: link }]}>
            <Text style={{ color: onLink, fontSize: 16, fontWeight: '600' }}>Add record</Text>
          </View>
        </Menu>

        {history.length > 0 && (
          <Text role="heading" style={[styles.heading, { color: text }]}>
            History
          </Text>
        )}
        {history.map((record, i) => {
          const more = [...detailsOf(record), record.supplier, record.note].filter(Boolean).join(' · ')
          return (
            <Pressable
              key={record.id}
              role="button"
              onPress={() => open({ id: record.id, type: record.type })}
              style={({ pressed }) => [
                styles.record,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: border },
                pressed && { backgroundColor: selected },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: text, fontSize: 17 }}>{titleOf(record.type)}</Text>
                {more !== '' && (
                  <Text numberOfLines={2} style={{ color: faint, fontSize: 14 }}>
                    {more}
                  </Text>
                )}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: text, fontSize: 15 }}>{showDate(record.date)}</Text>
                {record.cost !== null && (
                  <Text style={{ color: faint, fontSize: 14 }}>{showCost(record.cost)}</Text>
                )}
              </View>
            </Pressable>
          )
        })}
      </PaneScroll>
    </>
  )
}

/** In the order in which they are asked for; those of old that no longer are come last. */
function detailsOf({ details }: HistoryRecord) {
  const { material, color, finish, brand, ...rest } = details
  return [material, color, finish, brand, ...Object.values(rest)].filter(Boolean)
}

/** With `more`, there is something to change about it. */
function Fact({ label, more, children }: { label: string; more?: string; children: string }) {
  const { text, faint, link } = useTheme()
  return (
    <View>
      <Text style={{ color: faint, fontSize: 13 }}>{label}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Text style={{ flexShrink: 1, color: text, fontSize: 17 }}>{children}</Text>
        {more && <Text style={{ color: link, fontSize: 15 }}>{more}</Text>}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 8, paddingBottom: 12 },
  facts: { borderRadius: 14, padding: 14, gap: 10, marginBottom: 12 },
  // As wide as it is: the menus of the phones don't stretch what opens them.
  add: { height: 44, width: 140, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 18, fontWeight: '600', marginTop: 20, marginBottom: 4 },
  record: { flexDirection: 'row', gap: 12, minHeight: 56, paddingVertical: 8, paddingHorizontal: 4 },
})
