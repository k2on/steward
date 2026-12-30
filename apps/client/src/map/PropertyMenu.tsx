import { StyleSheet, Text, View } from 'react-native'
import { Menu } from '../ui/Menu'
import { useTheme } from '../ui/theme'
import type { Building } from './buildings'

type Props = {
  buildings: Building[]
  building: Building
  onChange: (buildingId: string) => void
  /** In a header, which has a surface of its own. */
  plain?: boolean
}

/** Which property the map shows. */
export function PropertyMenu({ buildings, building, onChange, plain }: Props) {
  const { menu, text } = useTheme()
  return (
    <Menu
      label="Property"
      sections={[
        buildings.map(({ id, name }) => ({
          title: name,
          chosen: id === building.id,
          onPress: () => id !== building.id && onChange(id),
        })),
      ]}
    >
      <View style={[styles.button, !plain && { backgroundColor: menu }]}>
        <Text numberOfLines={1} style={[styles.name, { color: text }]}>
          {building.name}
        </Text>
      </View>
    </Menu>
  )
}

const styles = StyleSheet.create({
  // Always as wide: the menus of the phones don't grow along with what is in them.
  button: { width: 200, height: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '600' },
})
