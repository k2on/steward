import { FieldGroup, Icon, ListItem } from '@expo/ui'
import { router } from 'expo-router'
import { Platform } from 'react-native'
import { Form } from '../ui/Form'
import { useTheme } from '../ui/theme'
import { SectionIcon } from './SectionIcon'
import { sections } from './sections'

/** The sections as a page of their own, for when there is no room for the sidebar. */
export function SectionList() {
  const { faint } = useTheme()
  return (
    <Form>
      <FieldGroup.Section>
        {sections.map(({ title, icon, href }) => (
          <ListItem
            key={href}
            onPress={() => router.push(href)}
            leading={<SectionIcon name={icon} />}
            trailing={Platform.OS === 'ios' && <Icon name="chevron.right" size={13} color={faint} />}
          >
            {title}
          </ListItem>
        ))}
      </FieldGroup.Section>
    </Form>
  )
}
