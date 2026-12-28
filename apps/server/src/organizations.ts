import { getCurrentAdapter } from '@better-auth/core/context'
import type { DBAdapter } from '@better-auth/core/db/adapter'

/**
 * Every account belongs to an organization: gives this one its own if it is in
 * none, besides `leaving`. Returns one it is in.
 */
export async function ensureOrganization(
  fallback: DBAdapter,
  userId: string,
  leaving?: string,
): Promise<string> {
  // The transaction of the endpoint this runs in, if it has one.
  const adapter = await getCurrentAdapter(fallback)
  const memberships = await adapter.findMany<{ organizationId: string }>({
    model: 'member',
    where: [{ field: 'userId', value: userId }],
    sortBy: { field: 'createdAt', direction: 'asc' },
  })
  const membership = memberships.find(m => m.organizationId !== leaving)
  if (membership) return membership.organizationId

  const user = await adapter.findOne<{ name: string }>({
    model: 'user',
    where: [{ field: 'id', value: userId }],
  })
  const createdAt = new Date()
  const organization = await adapter.create<Record<string, unknown>, { id: string }>({
    model: 'organization',
    data: { name: `${user?.name || 'My'}'s organization`, slug: crypto.randomUUID(), createdAt },
  })
  await adapter.create({
    model: 'member',
    data: { organizationId: organization.id, userId, role: 'owner', createdAt },
  })
  return organization.id
}
