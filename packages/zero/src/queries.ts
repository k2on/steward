import { defineQueries, defineQuery } from '@rocicorp/zero'
import { z } from 'zod'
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

  // As Better Auth has it: members don't see invitations, and admins don't see
  // those that would make an owner.
  organizationInvitations: defineQuery(({ ctx }) =>
    zql.invitation
      .where(({ or, and, cmp, exists }) => {
        const iAm = (role: string) =>
          exists('organization', org =>
            org.whereExists('members', member =>
              member.where('userId', ctx.userId).where('role', role),
            ),
          )
        return or(iAm('owner'), and(iAm('admin'), cmp('role', '!=', 'owner')))
      })
      .orderBy('createdAt', 'asc'),
  ),

  // An unverified address may not be theirs, so it shows nothing.
  myInvitations: defineQuery(({ ctx }) =>
    zql.invitation
      .where('email', ctx.emailVerified ? ctx.email.toLowerCase() : '')
      .where('status', 'pending')
      .related('organization')
      .orderBy('createdAt', 'asc'),
  ),

  tasks: defineQuery(z.object({ organizationId: z.string() }), ({ args, ctx }) =>
    zql.task
      .where('organizationId', args.organizationId)
      .whereExists('organization', org =>
        org.whereExists('members', member => member.where('userId', ctx.userId)),
      )
      .orderBy('title', 'asc'),
  ),
})

/** The queries behind Better Auth's own reads: see authSyncFetch. */
export const authQueries = [queries.organizations(), queries.organizationInvitations(), queries.myInvitations()]
