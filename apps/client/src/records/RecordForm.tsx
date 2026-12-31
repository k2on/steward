import { FieldGroup, Switch } from '@expo/ui'
import type { Zero } from '@rocicorp/zero'
import { type ItemPlace, mutators } from '@steward/zero'
import { randomUUID } from 'expo-crypto'
import { useRef, useState } from 'react'
import { Button, confirm } from '../ui/controls'
import { close, FormWindow, Line, tell } from '../ui/FormWindow'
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
  /** What the same may have been done to, itself among them. */
  alike: { places: ItemPlace[]; label: string }
}

export function RecordForm({ zero, place, about, work, record, alike }: Props) {
  const [wrong, setWrong] = useState<string>()
  const [forAll, setForAll] = useState(false)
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

    const { supplier, note } = typed as { supplier: string; note: string }
    const all = { type: work.type, date, cost, supplier, note, details }
    const places = forAll ? alike.places : [place]
    tell(
      places.map(place =>
        zero.mutate(mutators.record.save({ id: record?.id ?? randomUUID(), place, ...all })),
      ),
    )
    close()
  }
  const remove = async () => {
    if (!(await confirm('Delete this record?', 'Delete'))) return
    tell([zero.mutate(mutators.record.remove({ id: record!.id }))])
    close()
  }

  return (
    <FormWindow
      title={work.title}
      wrong={wrong}
      onSave={save}
      below={record && <Button title="Delete record" danger onPress={remove} />}
    >
      <FieldGroup.Section title={about}>
        {line('date', 'Date', '2024-03-15, or just 2024')}
        {work.details.map(({ name, label }) => line(name, label))}
      </FieldGroup.Section>
      <FieldGroup.Section>
        {line('supplier', 'Bought from or done by')}
        {line('cost', forAll ? 'Cost of each' : 'Cost', '0.00')}
        {line('note', 'Note')}
      </FieldGroup.Section>
      {!record && alike.places.length > 1 && (
        <FieldGroup.Section>
          <Switch label={`Add to ${alike.label}`} value={forAll} onValueChange={setForAll} />
        </FieldGroup.Section>
      )}
    </FormWindow>
  )
}
