import { relations } from 'drizzle-orm'
import { boolean, index, pgTable, text } from 'drizzle-orm/pg-core'
import { organization } from './auth.gen'

// After a change here or to the auth config: bun run db:generate

// Better Auth's own tables, as its generator writes them.
export * from './auth.gen'

export const task = pgTable(
  'task',
  {
    id: text().primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    done: boolean().notNull(),
  },
  t => [index().on(t.organizationId)],
)

export const taskRelations = relations(task, ({ one }) => ({
  organization: one(organization, {
    fields: [task.organizationId],
    references: [organization.id],
  }),
}))
