import type { QueryResultType } from '@rocicorp/zero'
import { useQuery } from '@rocicorp/zero/react'
import { queries } from '@steward/zero'
import { useSession } from './session'

export type Organization = QueryResultType<typeof queries.organizations>[number]

/** The organization that is open, and whether one may change it. */
export function useOrganization() {
  const { session, organizationId } = useSession()
  const [organizations] = useQuery(queries.organizations())
  const organization = organizations.find(o => o.id === organizationId) ?? organizations[0]
  const userId = session?.userID
  const role = organization?.members.find(m => m.userId === userId)?.role
  return { organization, userId, manager: role === 'owner' || role === 'admin' }
}
