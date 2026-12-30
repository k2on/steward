import { Column, FieldGroup, useNativeState } from '@expo/ui'
import type { Zero } from '@rocicorp/zero'
import { type ItemPlace, mutators } from '@steward/zero'
import { randomUUID } from 'expo-crypto'
import { router, Stack } from 'expo-router'
import { useRef, useState } from 'react'
import { type ColorValue, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Window } from '../organization/Window'
import { isWide } from '../pane/layout'
import { Button, confirm, report } from '../ui/controls'
import { Faint, Form, FormInput } from '../ui/Form'
import { useTheme } from '../ui/theme'
import { useInsets } from '../ui/useInsets'
import { type HistoryRecord, readCost, readDate, today } from './records'
import type { Work } from './work'

type Props = {
  zero: Zero
  place: ItemPlace
  /** What it is of, in words. */
  about: string
  work: Work
  /** The one to change, or a new one. */
  record?: HistoryRecord
}

const close = () => router.dismissTo('/')

export function RecordForm({ zero, place, about, work, record }: Props) {
  const wide = isWide(useWindowDimensions().width)
  const { danger } = useTheme()
  const [wrong, setWrong] = useState<string>()
  /** What was typed, under the name of each line. */
  const typed = useRef<Record<string, string>>({
    ...record?.details,
    date: record?.date ?? today(),
    cost: record?.cost == null ? '' : (record.cost / 100).toFixed(2),
    supplier: record?.supplier ?? '',
    note: record?.note ?? '',
  }).current
  const line = (name: string, label: string, placeholder = '') => (
    <Line key={name} label={label} placeholder={placeholder} text={typed[name] ?? ''} onChange={text => (typed[name] = text)} />
  )

  const save = () => {
    const [date, cost] = [readDate(typed.date!), readCost(typed.cost!)]
    if (!date) return setWrong('The date can be 2024, 2024-03 or 2024-03-15')
    if (cost === undefined) return setWrong('The cost has to be an amount, such as 1240.50')
    const details = { ...record?.details }
    for (const { name } of work.details) details[name] = (typed[name] ?? '').trim()
    for (const name in details) if (!details[name]) delete details[name]

    const id = record?.id ?? randomUUID()
    const { supplier, note } = typed as Record<string, string>
    tell(zero.mutate(mutators.record.save({ id, place, type: work.type, date, cost, supplier: supplier!, note: note!, details })))
    close()
  }
  const remove = async () => {
    if (!(await confirm('Delete this record?', 'Delete'))) return
    tell(zero.mutate(mutators.record.remove({ id: record!.id })))
    close()
  }

  return (
    <Window wide={wide} onClose={close}>
      <Header title={work.title} onSave={save} />
      {wrong && (
        <Text role="alert" style={[styles.wrong, { color: danger }]}>
          {wrong}
        </Text>
      )}
      <Form>
        <FieldGroup.Section title={about}>
          {line('date', 'Date', '2024-03-15, or just 2024')}
          {work.details.map(({ name, label }) => line(name, label))}
        </FieldGroup.Section>
        <FieldGroup.Section>
          {line('supplier', 'Bought from or done by')}
          {line('cost', 'Cost', '0.00')}
          {line('note', 'Note')}
        </FieldGroup.Section>
      </Form>
      {record && (
        <View style={styles.remove}>
          <Button title="Delete record" danger onPress={remove} />
        </View>
      )}
    </Window>
  )
}

/** It is on this device at once; this is for if the server then refuses it. */
const tell = ({ server }: { server: Promise<{ type: string; error?: { message?: string } }> }) =>
  void report(server.then(({ type, error }) => ({ error: type === 'error' ? (error ?? {}) : null })))

type LineProps = { label: string; placeholder: string; text: string; onChange: (text: string) => void }

function Line({ label, placeholder, text, onChange }: LineProps) {
  const value = useNativeState(text)
  return (
    // The rows of the phones have room of their own.
    <Column spacing={2} style={Platform.OS === 'web' ? { width: '100%', paddingVertical: 8 } : undefined}>
      <Faint>{label}</Faint>
      <FormInput value={value} placeholder={placeholder} onChangeText={onChange} />
    </Column>
  )
}

/** That of the system on iOS. */
function Header({ title, onSave }: { title: string; onSave: () => void }) {
  const { text, link } = useTheme()
  const { top } = useInsets()
  const wide = isWide(useWindowDimensions().width)
  if (Platform.OS === 'ios')
    return (
      <Stack.Screen
        options={{
          title,
          headerShown: true,
          unstable_headerLeftItems: () => [{ type: 'button', label: 'Cancel', onPress: close }],
          unstable_headerRightItems: () => [{ type: 'button', label: 'Save', variant: 'done', onPress: onSave }],
        }}
      />
    )
  return (
    <View style={[styles.header, { paddingTop: wide ? 8 : top + 8 }]}>
      <Action title="Cancel" color={link} onPress={close} />
      <Text role="heading" style={{ color: text, fontSize: 17, fontWeight: '600' }}>
        {title}
      </Text>
      <Action title="Save" color={link} bold onPress={onSave} />
    </View>
  )
}

type ActionProps = { title: string; color: ColorValue; bold?: boolean; onPress: () => void }

const Action = ({ title, color, bold, onPress }: ActionProps) => (
  <Pressable role="button" onPress={onPress} style={styles.action}>
    <Text style={{ color, fontSize: 17, fontWeight: bold ? '600' : '400' }}>{title}</Text>
  </Pressable>
)

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 },
  action: { minWidth: 80, paddingHorizontal: 16, paddingVertical: 10 },
  wrong: { paddingHorizontal: 20, paddingVertical: 8, fontSize: 15 },
  remove: { alignItems: 'center', padding: 16 },
})
