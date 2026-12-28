import { useZero } from '@rocicorp/zero/react'
import { ScrollView, View } from 'react-native'
import { auth } from '../../auth/auth'
import { type Organization, useOrganizations } from '../../auth/organization'
import { useTheme } from '../../ui/theme'
import { Button, Entry, report, row, Text, Title } from '../../ui/controls'

export default function OrganizationPage() {
  const { organizations, organization } = useOrganizations()
  const { background } = useTheme()
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic" // starts below iOS's see-through header
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: background }}
      contentContainerStyle={{ padding: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}
    >
      <Title>{organization?.name}</Title>
      {organizations.length > 1 && (
        <View style={row}>
          {organizations.map(({ id, name }) => (
            <Button
              key={id}
              title={id === organization?.id ? `• ${name}` : name}
              onPress={() => report(auth.organization.setActive({ organizationId: id }))}
            />
          ))}
        </View>
      )}
      {organization && <Members key={organization.id} organization={organization} />}
    </ScrollView>
  )
}

function Members({ organization: { id: organizationId, members } }: { organization: Organization }) {
  const zero = useZero()
  const role = members.find(m => m.userId === zero.userID)?.role
  const manager = role === 'owner' || role === 'admin'

  return (
    <>
      {members.map(member => (
        <View key={member.id} style={row}>
          <Text>{`${member.user?.name} (${member.role})`}</Text>
          {manager && member.userId !== zero.userID && (
            <Button
              title="Remove"
              onPress={() =>
                report(auth.organization.removeMember({ organizationId, memberIdOrEmail: member.id }))
              }
            />
          )}
        </View>
      ))}
      {manager && (
        <Entry
          placeholder="Rename organization"
          onEnter={name => report(auth.organization.update({ organizationId, data: { name } }))}
        />
      )}
    </>
  )
}
