import { Column, FieldGroup, Host, Text as FormText } from '@expo/ui'
import { Text, View } from 'react-native'
import { count } from '../../../lib/count'
import { useBuildings } from '../../../map/buildings'
import { SectionIcon } from '../../../organization/SectionIcon'
import { Faint, Form } from '../../../ui/Form'
import { useTheme } from '../../../ui/theme'

/** The buildings of the organization. */
export default function PropertiesPage() {
  const buildings = useBuildings()
  if (!buildings.length) return <None />
  return (
    <Form>
      <FieldGroup.Section>
        {buildings.map(({ id, name, floors, rooms }) => (
          <Column key={id} spacing={2}>
            <FormText>{name}</FormText>
            <Faint>{`${count(floors, 'floor')} · ${count(rooms, 'room')}`}</Faint>
          </Column>
        ))}
      </FieldGroup.Section>
    </Form>
  )
}

function None() {
  const { text, faint } = useTheme()
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32 }}>
      <Host matchContents style={{ alignSelf: 'center' }}>
        <SectionIcon name="apartment" size={44} />
      </Host>
      <Text style={{ color: text, fontSize: 18, fontWeight: '600' }}>No properties yet</Text>
      <Text style={{ color: faint, fontSize: 15, textAlign: 'center' }}>
        The buildings of your organization will be here.
      </Text>
    </View>
  )
}
