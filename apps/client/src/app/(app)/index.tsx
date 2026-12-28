import { Platform } from 'react-native'
import { AccountMenu } from '../../auth/AccountMenu'
import { BuildingMap } from '../../map/BuildingMap'
import { MapWithPane } from '../../pane/MapWithPane'

export default function Home() {
  return (
    <MapWithPane
      map={<BuildingMap />}
      corner={Platform.OS !== 'ios' && <AccountMenu />} // there it is in the header
    />
  )
}
