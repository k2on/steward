import { Host } from '@expo/ui'
import { router, usePathname } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../ui/theme'
import { SectionIcon } from './SectionIcon'
import { sections } from './sections'

/** The sections beside the one that is open. */
export function Sidebar() {
  const { text, border, selected } = useTheme()
  const path = usePathname()
  // Without a section in the address it's the first that shows.
  const open = sections.find(({ href }) => href === path) ?? sections[0]
  return (
    <View role="navigation" style={[styles.sidebar, { borderColor: border }]}>
      <Text style={[styles.title, { color: text }]}>Organization</Text>
      {sections.map(section => (
        <Pressable
          key={section.href}
          role="link"
          aria-current={section === open ? 'page' : undefined}
          // Going back leaves the organization, whichever sections were looked at.
          onPress={() => section !== open && router.replace(section.href)}
          style={[styles.item, section === open && { backgroundColor: selected }]}
        >
          <Host matchContents>
            <SectionIcon name={section.icon} />
          </Host>
          <Text style={{ color: text, fontSize: 16 }}>{section.title}</Text>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  sidebar: { width: 240, padding: 12, gap: 2, borderRightWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 20, fontWeight: '600', paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 10,
  },
})
