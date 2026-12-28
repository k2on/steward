import { Host } from '@expo/ui'
import { Text, View } from 'react-native'
import { SectionIcon } from '../../../organization/SectionIcon'
import { useTheme } from '../../../ui/theme'

/** The buildings of the organization, which there is no data for yet. */
export default function PropertiesPage() {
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
