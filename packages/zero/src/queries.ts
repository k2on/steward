import { defineQueries, defineQuery } from '@rocicorp/zero'
import { z } from 'zod'
import { type Context, zql } from './schema'

const myOrganizations = (ctx: Context) =>
  zql.organization
    .whereExists('members', member => member.where('userId', ctx.userId))
    .orderBy('createdAt', 'asc')

export const myBuildings = (ctx: Context) =>
  zql.building.whereExists('organization', organization =>
    organization.whereExists('members', member => member.where('userId', ctx.userId)),
  )

export const myItems = (ctx: Context) =>
  zql.item.whereExists('building', building =>
    building.whereExists('organization', organization =>
      organization.whereExists('members', member => member.where('userId', ctx.userId)),
    ),
  )

// Everything here is limited to what ctx's user may see.
export const queries = defineQueries({
  me: defineQuery(({ ctx }) => zql.user.where('id', ctx.userId).one()),

  organizations: defineQuery(({ ctx }) =>
    myOrganizations(ctx).related('members', member =>
      member.related('user').orderBy('createdAt', 'asc'),
    ),
  ),

  buildings: defineQuery(({ ctx }) =>
    myBuildings(ctx)
      .related('floors', floor =>
        floor.related('walls').related('outlines').orderBy('elevation', 'asc'),
      )
      .related('parts')
      .related('rooms', room => room.orderBy('name', 'asc'))
      .orderBy('name', 'asc'),
  ),

  /** What is looked after in a building, with its history, the latest first. */
  items: defineQuery(z.string(), ({ args: buildingId, ctx }) =>
    myItems(ctx)
      .where('buildingId', buildingId)
      .related('records', record => record.orderBy('date', 'desc').orderBy('createdAt', 'desc')),
  ),
})

/** The queries behind Better Auth's own reads: see authSyncFetch. */
export const authQueries = [queries.organizations()]
