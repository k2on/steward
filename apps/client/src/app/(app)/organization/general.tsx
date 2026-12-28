import { FieldGroup, Text, TextInput, useNativeState } from '@expo/ui'
import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { auth } from '../../../auth/auth'
import { type Organization, useOrganization } from '../../../auth/organization'
import { report } from '../../../ui/controls'
import { Form } from '../../../ui/Form'
import { useTheme } from '../../../ui/theme'

export default function GeneralPage() {
  const { organization, manager } = useOrganization()
  if (!organization) return null
  return (
    <Form>
      <FieldGroup.Section title="Name">
        {manager ? <Name key={organization.id} {...organization} /> : <Text>{organization.name}</Text>}
      </FieldGroup.Section>
    </Form>
  )
}

/** Saves on enter, and when the field or the page is left. */
function Name({ id, name }: Organization) {
  const { text, faint } = useTheme()
  const value = useNativeState(name)
  const typed = useRef(name)
  const saved = useRef(name)
  const mounted = useRef(true)

  const show = (name: string) => {
    typed.current = name
    if (mounted.current) value.value = name
  }
  const save = async () => {
    const before = saved.current
    const next = typed.current.trim()
    if (!next) return show(before)
    if (next === before) return
    saved.current = next
    if (await report(auth.organization.update({ organizationId: id, data: { name: next } }))) return
    saved.current = before
    show(before)
  }

  useEffect(() => {
    // Renamed by someone else, which mustn't undo what is being typed.
    if (typed.current === saved.current) show(name)
    saved.current = name
  }, [name])

  const latest = useRef(save)
  latest.current = save
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      latest.current()
    }
  }, [])

  return (
    <TextInput
      value={value}
      placeholder="Name"
      placeholderTextColor={faint}
      cursorColor={text}
      onChangeText={text => {
        typed.current = text
      }}
      onSubmitEditing={save}
      onBlur={save}
      returnKeyType="done"
      // On web it has a box of its own, inside the one of the form.
      style={Platform.OS === 'web' ? { borderWidth: 0, paddingHorizontal: 0, backgroundColor: 'transparent' } : undefined}
      // iOS colours it by itself; the others have a string here.
      textStyle={{ fontSize: 16, ...(Platform.OS !== 'ios' && { color: text as string }) }}
    />
  )
}
