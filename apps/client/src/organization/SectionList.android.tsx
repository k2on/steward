import { Column, Host, ListItem, Text, useMaterialColors } from '@expo/ui/jetpack-compose'
import { clickable, clip, fillMaxWidth, padding, Shapes } from '@expo/ui/jetpack-compose/modifiers'
import { router } from 'expo-router'
import { useTheme } from '../ui/theme'
import { SectionIcon } from './SectionIcon'
import { sections } from './sections'

/**
 * The sections as a page of their own. FieldGroup would look the same, but it puts each row in
 * another, which keeps the edges from being tapped.
 */
export function SectionList() {
  return (
    <Host colorScheme={useTheme().dark ? 'dark' : 'light'} style={{ flex: 1 }}>
      <Rows />
    </Host>
  )
}

function Rows() {
  const { surfaceContainer } = useMaterialColors()
  return (
    <Column verticalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxWidth(), padding(16, 16, 16, 16)]}>
      {sections.map(({ title, icon, href }, i) => {
        const top = i === 0 ? 20 : 4
        const bottom = i === sections.length - 1 ? 20 : 4
        return (
          <ListItem
            key={href}
            colors={{ containerColor: surfaceContainer }}
            modifiers={[
              fillMaxWidth(),
              clip(Shapes.RoundedCorner({ topStart: top, topEnd: top, bottomStart: bottom, bottomEnd: bottom })),
              clickable(() => router.push(href)),
            ]}
          >
            <ListItem.LeadingContent>
              <SectionIcon name={icon} />
            </ListItem.LeadingContent>
            <ListItem.HeadlineContent>
              <Text>{title}</Text>
            </ListItem.HeadlineContent>
          </ListItem>
        )
      })}
    </Column>
  )
}
