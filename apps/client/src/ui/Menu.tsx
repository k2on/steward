import { MenuView } from '@expo/ui/community/menu'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

export type MenuProps = {
  label: string
  items: { title: string; danger?: boolean; onPress: () => void }[]
  /** What opens it. */
  children: ReactNode
}

/** The menu of the system. Menu.web.tsx is the one for browsers. */
export function Menu({ label, items, children }: MenuProps) {
  return (
    <MenuView
      actions={items.map(({ title, danger }) => ({
        title,
        attributes: { destructive: danger },
      }))}
      onPressAction={({ nativeEvent }) =>
        items.find(({ title }) => title === nativeEvent.event)?.onPress()
      }
    >
      <View accessible role="button" aria-label={label} style={styles.trigger}>
        {children}
      </View>
    </MenuView>
  )
}

const styles = StyleSheet.create({ trigger: { alignSelf: 'flex-start' } })
