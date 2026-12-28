import type { QueryResultType } from '@rocicorp/zero'
import { useQuery, useZero } from '@rocicorp/zero/react'
import { mutators, queries } from '@steward/zero'
import { randomUUID } from 'expo-crypto'
import { FlatList, Text, View } from 'react-native'
import { auth } from './auth'
import { Button, Entry, report } from './ui'

const row = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } as const

export function Home({ activeOrganizationId }: { activeOrganizationId?: string }) {
  const zero = useZero()
  const [me] = useQuery(queries.me())
  const [organizations] = useQuery(queries.organizations())
  const [invitations] = useQuery(queries.myInvitations())
  const organization = organizations.find(o => o.id === activeOrganizationId) ?? organizations[0]

  const signOut = async () => {
    // What synced is this account's: leave none of it on the device.
    if (await report(auth.signOut())) await zero.delete()
  }

  return (
    <>
      <View style={row}>
        <Text style={{ marginRight: 16 }}>{me?.name}</Text>
        <Button title="Sign out" onPress={signOut} />
      </View>
      {invitations.map(({ id, organization }) => (
        <View key={id} style={row}>
          <Text style={{ marginRight: 16 }}>Join {organization?.name ?? 'an organization'}?</Text>
          <Button
            title="Accept"
            onPress={() => report(auth.organization.acceptInvitation({ invitationId: id }))}
          />
          <Button
            title="Decline"
            onPress={() => report(auth.organization.rejectInvitation({ invitationId: id }))}
          />
        </View>
      ))}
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
      {organization && <Organization key={organization.id} organization={organization} />}
    </>
  )
}

type Props = { organization: QueryResultType<typeof queries.organizations>[number] }

function Organization({ organization: { id: organizationId, name, members } }: Props) {
  const zero = useZero()
  const [tasks] = useQuery(queries.tasks({ organizationId }))
  const [invitations] = useQuery(queries.organizationInvitations())
  const pending = invitations.filter(
    i => i.organizationId === organizationId && i.status === 'pending',
  )
  const role = members.find(m => m.userId === zero.userID)?.role
  const manager = role === 'owner' || role === 'admin'

  return (
    <>
      <Text style={{ fontSize: 24 }}>{name}</Text>
      <Entry
        placeholder="New task"
        onEnter={title => zero.mutate(mutators.addTask({ id: randomUUID(), organizationId, title }))}
      />
      <FlatList
        data={tasks}
        keyExtractor={task => task.id}
        renderItem={({ item }) => (
          <Text
            style={{ paddingVertical: 12 }}
            onPress={() => zero.mutate(mutators.setDone({ id: item.id, done: !item.done }))}
          >
            {item.done ? '☑' : '☐'} {item.title}
          </Text>
        )}
      />
      {members.map(member => (
        <View key={member.id} style={row}>
          <Text style={{ marginRight: 16 }}>
            {member.user?.name} ({member.role})
          </Text>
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
      {pending.map(({ id, email }) => (
        <View key={id} style={row}>
          <Text style={{ marginRight: 16 }}>{email} (invited)</Text>
          <Button
            title="Cancel"
            onPress={() => report(auth.organization.cancelInvitation({ invitationId: id }))}
          />
        </View>
      ))}
      {manager && (
        <>
          <Entry
            placeholder="Invite by email"
            onEnter={email =>
              report(auth.organization.inviteMember({ organizationId, email, role: 'member' }))
            }
          />
          <Entry
            placeholder="Rename organization"
            onEnter={name => report(auth.organization.update({ organizationId, data: { name } }))}
          />
        </>
      )}
    </>
  )
}
