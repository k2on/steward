import { Icon } from '@expo/ui'
import { Platform } from 'react-native'
import { useTheme } from '../ui/theme'
import type { SectionIconProps } from './sections'

// Android's are Material Symbols: Expo's `npx add-material-symbols <name>` gets more.
const icons = {
  settings: Icon.select({ ios: 'gearshape', android: require('../../assets/icons/settings.xml') }),
  apartment: Icon.select({ ios: 'building.2', android: require('../../assets/icons/apartment.xml') }),
  group: Icon.select({ ios: 'person.2', android: require('../../assets/icons/group.xml') }),
}

/** An icon of the system. SectionIcon.web.tsx has the ones for browsers. */
export function SectionIcon({ name, size = Platform.OS === 'ios' ? 18 : 24 }: SectionIconProps) {
  const { link, faint } = useTheme()
  return <Icon name={icons[name]} size={size} color={Platform.OS === 'ios' ? link : faint} />
}
