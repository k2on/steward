import { FieldGroup, Switch } from '@expo/ui'
import type { Zero } from '@rocicorp/zero'
import { mutators } from '@steward/zero'
import { useRef, useState } from 'react'
import { close, FormWindow, Line, tell } from '../ui/FormWindow'
import type { alike, Entry } from './find'

type Props = { zero: Zero; entry: Entry; alike: ReturnType<typeof alike> }

/** How long something lasts, which says when it is due again. */
export function LifeForm({ zero, entry, alike }: Props) {
  const { at, name, about, work, lifeYears } = entry
  const [wrong, setWrong] = useState<string>()
  const [forAll, setForAll] = useState(false)
  const typed = useRef(lifeYears?.toString() ?? '')

  const save = () => {
    const text = typed.current.trim()
    const years = text ? Number(text) : null
    if (years !== null && !(Number.isInteger(years) && years >= 1 && years <= 200))
      return setWrong('The years have to be a whole number, such as 15')
    const places = forAll ? alike.places : [at]
    tell(places.map(place => zero.mutate(mutators.item.setLife({ place, lifeYears: years }))))
    close()
  }

  return (
    <FormWindow title="Expected life" wrong={wrong} onSave={save}>
      <FieldGroup.Section title={`${name} · ${about}`}>
        <Line
          label={`Years until it has to be ${work.title.toLowerCase()} again`}
          placeholder="15"
          text={typed.current}
          onChange={text => (typed.current = text)}
        />
      </FieldGroup.Section>
      {alike.places.length > 1 && (
        <FieldGroup.Section>
          <Switch label={`Set for ${alike.label}`} value={forAll} onValueChange={setForAll} />
        </FieldGroup.Section>
      )}
    </FormWindow>
  )
}
