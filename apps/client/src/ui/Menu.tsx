import { type MenuAction, MenuView } from '@expo/ui/community/menu'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

type Item = {
  title: string
  danger?: boolean
  /** Whether it has a check mark, in a list to choose from. */
  chosen?: boolean
  onPress: () => void
}
export type MenuProps = {
  label: string
  /** Apart from each other. */
  sections: Item[][]
  /** What opens it. */
  children: ReactNode
}

/** The menu of the system. Menu.web.tsx is the one for browsers. */
export function Menu({ label, sections, children }: MenuProps) {
  return (
    <MenuView
      actions={sections.flatMap((items, s): MenuAction[] => {
        const actions = items.map(({ title, danger, chosen }, i): MenuAction => ({
          id: `${s} ${i}`,
          title,
          state: chosen === undefined ? undefined : chosen ? 'on' : 'off',
          attributes: { destructive: danger },
        }))
        return s ? [{ id: `${s}`, title: '', displayInline: true, subactions: actions }] : actions
      })}
      onPressAction={({ nativeEvent }) => {
        const [s, i] = nativeEvent.event.split(' ').map(Number)
        sections[s!]?.[i!]?.onPress()
      }}
    >
      <View accessible role="button" aria-label={label} style={styles.trigger}>
        {children}
      </View>
    </MenuView>
  )
}

const styles = StyleSheet.create({ trigger: { alignSelf: 'flex-start' } })
