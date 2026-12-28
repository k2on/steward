import { useWindowDimensions } from 'react-native'
import { SectionList } from '../../../organization/SectionList'
import { isWide } from '../../../pane/layout'
import General from './general'

/** The list of sections; beside the sidebar that would be twice, so there it's the first one. */
export default function OrganizationPage() {
  return isWide(useWindowDimensions().width) ? <General /> : <SectionList />
}
