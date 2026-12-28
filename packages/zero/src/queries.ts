import { defineQueries, defineQuery } from '@rocicorp/zero'
import { type Context, zql } from './schema'

const myOrganizations = (ctx: Context) =>
  zql.organization
    .whereExists('members', member => member.where('userId', ctx.userId))
    .orderBy('createdAt', 'asc')

// Everything here is limited to what ctx's user may see.
export const queries = defineQueries({
  me: defineQuery(({ ctx }) => zql.user.where('id', ctx.userId).one()),

  organizations: defineQuery(({ ctx }) =>
    myOrganizations(ctx).related('members', member =>
      member.related('user').orderBy('createdAt', 'asc'),
    ),
  ),
})

/** The queries behind Better Auth's own reads: see authSyncFetch. */
export const authQueries = [queries.organizations()]
