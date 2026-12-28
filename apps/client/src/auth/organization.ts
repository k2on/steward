import type { QueryResultType } from '@rocicorp/zero'
import { useQuery } from '@rocicorp/zero/react'
import { queries } from '@steward/zero'
import { useSession } from './session'

export type Organization = QueryResultType<typeof queries.organizations>[number]

/** The organizations one is in, and which of them is open. */
export function useOrganizations() {
  const { organizationId } = useSession()
  const [organizations] = useQuery(queries.organizations())
  const organization = organizations.find(o => o.id === organizationId) ?? organizations[0]
  return { organizations, organization }
}
