import { Button, Column, FieldGroup, Row, Spacer, Text } from '@expo/ui'
import { auth } from '../../../auth/auth'
import { useOrganization } from '../../../auth/organization'
import { confirm, report } from '../../../ui/controls'
import { Faint, Form } from '../../../ui/Form'

export default function MembersPage() {
  const { organization, userId, manager } = useOrganization()
  if (!organization) return null

  const remove = async (id: string, name: string) => {
    if (await confirm(`Remove ${name} from ${organization.name}?`, 'Remove'))
      await report(
        auth.organization.removeMember({ organizationId: organization.id, memberIdOrEmail: id }),
      )
  }

  return (
    <Form>
      <FieldGroup.Section>
        {organization.members.map(member => {
          const name = member.user?.name ?? 'Someone'
          const self = member.userId === userId
          const role = (member.role ?? 'member').replace(/^./, c => c.toUpperCase())
          return (
            <Row key={member.id} alignment="center">
              <Column spacing={2}>
                <Text>{name}</Text>
                <Faint>{self ? `${role} · You` : role}</Faint>
              </Column>
              <Spacer flexible />
              {manager && !self && (
                <Button variant="text" label="Remove" onPress={() => remove(member.id, name)} />
              )}
            </Row>
          )
        })}
      </FieldGroup.Section>
    </Form>
  )
}
